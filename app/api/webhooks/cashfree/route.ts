import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { verifyCashfreeWebhookSignature } from '@/lib/payments/cashfree';
import { activateSubscription } from '@/lib/payments/fulfillment';
import { PLANS, type CheckoutPlanKey, type PaymentCurrency } from '@/lib/payments';
import { ProcessedWebhookEvent, Subscription } from '@/models';
import { recordActivity } from '@/lib/activity';
import dbConnect from '@/lib/db';
import { withPublic } from '@/lib/auth';
import { logger } from '@/lib/telemetry/logger';

export const dynamic = 'force-dynamic';

function isDuplicateError(error: unknown) {
  return Boolean(error && typeof error === 'object' && 'code' in error && (error as { code?: number }).code === 11000);
}

interface OrderTagsPayload {
  order_id?: string;
  order_amount?: number;
  order_currency?: string;
  order_tags?: {
    userId?: string;
    plan?: CheckoutPlanKey;
    promoCode?: string;
    amount?: number | string;
    currency?: string;
  };
}
interface PaymentPayload {
  payment_status?: string;
  payment_amount?: number;
  payment_currency?: string;
}
interface SubscriptionEntityPayload {
  subscription_id?: string;
  cf_subscription_id?: string;
  customer_details?: { customer_id?: string };
  plan_details?: {
    plan_amount?: number;
    plan_recurring_amount?: number;
    plan_currency?: string;
  };
  subscription_tags?: Record<string, string>;
  subscription_status?: string;
}
interface WebhookDataPayload {
  order?: OrderTagsPayload;
  payment?: PaymentPayload;
  authorization?: { auth_status?: string };
  subscription_tags?: Record<string, string>;
  subscription_details?: SubscriptionEntityPayload;
  subscription?: SubscriptionEntityPayload;
  subscription_id?: string;
  cf_subscription_id?: string;
  cf_payment_id?: string;
  payment_id?: string;
  customer_details?: { customer_id?: string };
  plan_details?: {
    plan_amount?: number;
    plan_recurring_amount?: number;
    plan_currency?: string;
  };
  subscription_status?: string;
}

function subscriptionTags(data: WebhookDataPayload): Record<string, string> {
  return data.subscription_tags || data.subscription_details?.subscription_tags || data.subscription?.subscription_tags || {};
}

async function activateFromTags(params: {
  userId: string;
  plan: CheckoutPlanKey;
  subscriptionId: string;
  customerId: string;
  amount: number;
  currency: PaymentCurrency;
  promoCode?: string;
}) {
  const subscription = await activateSubscription({ provider: 'cashfree', ...params });
  recordActivity({
    actorId: params.userId,
    targetUserId: params.userId,
    kind: 'subscription_upgraded',
    entity: { type: 'subscription', id: params.userId, title: PLANS[params.plan].name },
    metadata: {
      plan: params.plan,
      provider: 'cashfree',
      subscriptionId: params.subscriptionId,
      amount: params.amount,
      currency: params.currency,
    },
  });
  return subscription;
}

export async function POST(req: NextRequest) {
  return withPublic(req, 'webhook:cashfree-hmac', async () => {
    const signature = req.headers.get('x-webhook-signature');
  const timestamp = req.headers.get('x-webhook-timestamp');
  const rawBody = await req.text();

  if (!signature || !timestamp || !verifyCashfreeWebhookSignature(rawBody, timestamp, signature)) {
    return NextResponse.json({ error: 'Invalid Cashfree webhook signature' }, { status: 400 });
  }

  // Prevent replay attacks: Reject webhooks with invalid or expired timestamps (>10 minutes)
  const rawTs = Number(timestamp);
  const tsMs = rawTs < 1e11 ? rawTs * 1000 : rawTs;
  if (!Number.isFinite(tsMs) || Math.abs(Date.now() - tsMs) > 10 * 60 * 1000) {
    return NextResponse.json({ error: 'Webhook timestamp expired' }, { status: 400 });
  }

  let event: { type?: string; event_time?: string; data?: WebhookDataPayload };
  try {
    event = JSON.parse(rawBody) as { type?: string; event_time?: string; data?: WebhookDataPayload };
  } catch {
    return NextResponse.json({ error: 'Invalid webhook JSON' }, { status: 400 });
  }

  await dbConnect();
  const eventId = crypto.createHash('sha256').update(rawBody).digest('hex');
  try {
    await ProcessedWebhookEvent.create({
      eventId,
      provider: 'cashfree',
      eventType: String(event.type || 'unknown'),
    });
  } catch (error) {
    if (isDuplicateError(error)) return NextResponse.json({ received: true, duplicate: true });
    logger.error('Cashfree webhook idempotency record failed', {
      error: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 });
  }

  try {
    const type = String(event.type || '');
    const data: WebhookDataPayload = event.data || {};

    if (type === 'PAYMENT_SUCCESS_WEBHOOK') {
      const order = data.order || {};
      const payment = data.payment || {};
      const tags = order.order_tags || {};
      if (payment.payment_status === 'SUCCESS' && tags.userId && tags.plan) {
        await activateFromTags({
          userId: tags.userId,
          plan: tags.plan as CheckoutPlanKey,
          subscriptionId: String(order.order_id),
          customerId: String(tags.userId),
          amount: Number(tags.amount || order.order_amount || payment.payment_amount || 0),
          currency: (tags.currency || order.order_currency || 'INR') as PaymentCurrency,
          promoCode: tags.promoCode || undefined,
        });
      }
    } else if (type === 'SUBSCRIPTION_AUTH_STATUS' || type === 'SUBSCRIPTION_STATUS_CHANGED') {
      const tags = subscriptionTags(data);
      const status = String(
        data.subscription_status ||
        data.subscription?.subscription_status ||
        data.subscription_details?.subscription_status ||
        data.authorization?.auth_status ||
        ''
      ).toUpperCase();
      const merchantSubscriptionId = String(
        data.subscription_id ||
        data.subscription?.subscription_id ||
        data.subscription_details?.subscription_id ||
        ''
      );
      if (status === 'ACTIVE' && tags.userId && tags.plan) {
        await activateFromTags({
          userId: tags.userId,
          plan: tags.plan as CheckoutPlanKey,
          subscriptionId: merchantSubscriptionId,
          customerId: String(data.cf_subscription_id || data.subscription_details?.cf_subscription_id || ''),
          amount: Number(tags.amount || data.plan_details?.plan_recurring_amount || 0),
          currency: (tags.currency || data.plan_details?.plan_currency || 'INR') as PaymentCurrency,
          promoCode: tags.promoCode || undefined,
        });
      } else if (merchantSubscriptionId && ['CANCELLED', 'CUSTOMER_CANCELLED', 'EXPIRED', 'COMPLETED', 'ON_HOLD'].includes(status)) {
        await Subscription.findOneAndUpdate(
          { subscriptionId: merchantSubscriptionId },
          { $set: { status: status === 'ON_HOLD' ? 'past_due' : 'canceled', cancelAtPeriodEnd: true } }
        );
      }
    } else if (type === 'SUBSCRIPTION_PAYMENT_SUCCESS') {
      const merchantSubscriptionId = String(data.subscription_id || '');
      if (merchantSubscriptionId) {
        await Subscription.findOneAndUpdate(
          { subscriptionId: merchantSubscriptionId },
          {
            $set: {
              status: 'active',
              'metadata.lastPaymentId': data.cf_payment_id || data.payment_id,
              'metadata.lastPaymentAt': event.event_time,
            },
          }
        );
      }
    } else if (type === 'SUBSCRIPTION_PAYMENT_FAILED') {
      const merchantSubscriptionId = String(data.subscription_id || '');
      if (merchantSubscriptionId) {
        await Subscription.findOneAndUpdate(
          { subscriptionId: merchantSubscriptionId },
          { $set: { status: 'past_due' } }
        );
      }
    } else if (type === 'SUBSCRIPTION_PAYMENT_CANCELLED') {
      const merchantSubscriptionId = String(data.subscription_id || '');
      if (merchantSubscriptionId) {
        await Subscription.findOneAndUpdate(
          { subscriptionId: merchantSubscriptionId },
          { $set: { status: 'canceled', cancelAtPeriodEnd: true } }
        );
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    logger.error('Error processing Cashfree webhook', {
      error: error instanceof Error ? error.message : String(error),
    });
    // Allow Cashfree to retry after a transient processing failure. The event
    // is only permanently deduplicated once its side effects complete.
    await ProcessedWebhookEvent.deleteOne({ eventId }).catch(() => undefined);
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 });
  }
  });
}
