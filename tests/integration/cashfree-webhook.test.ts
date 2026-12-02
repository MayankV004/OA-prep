import crypto from 'node:crypto';
import { NextRequest } from 'next/server';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { env } from '@/lib/config';

const mockDbConnect = vi.fn().mockResolvedValue({});
const mockProcessedCreate = vi.fn();
const mockProcessedDeleteOne = vi.fn().mockResolvedValue({});
const mockSubFindOneAndUpdate = vi.fn();
const mockActivateSubscription = vi.fn();
const mockRecordActivity = vi.fn();

vi.mock('@/lib/db', () => ({
  default: (...args: any[]) => mockDbConnect(...args),
  dbConnect: (...args: any[]) => mockDbConnect(...args),
}));

vi.mock('@/models', () => ({
  ProcessedWebhookEvent: {
    create: (...args: any[]) => mockProcessedCreate(...args),
    deleteOne: (...args: any[]) => mockProcessedDeleteOne(...args),
  },
  Subscription: {
    findOneAndUpdate: (...args: any[]) => mockSubFindOneAndUpdate(...args),
  },
}));

vi.mock('@/lib/payments/fulfillment', () => ({
  activateSubscription: (...args: any[]) => mockActivateSubscription(...args),
}));

vi.mock('@/lib/activity', () => ({
  recordActivity: (...args: any[]) => mockRecordActivity(...args),
}));

// lib/auth is imported by the route for withPublic
vi.mock('better-auth', () => ({
  betterAuth: vi.fn(() => ({ api: { getSession: vi.fn() } })),
}));
vi.mock('better-auth/adapters/mongodb', () => ({ mongodbAdapter: vi.fn() }));
vi.mock('mongodb', () => ({
  MongoClient: class {
    db() {
      return {};
    }
  },
}));

import { POST } from '@/app/api/webhooks/cashfree/route';

function signPayload(rawBody: string, timestamp: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(timestamp + rawBody).digest('base64');
}

function makeWebhookRequest(rawBody: string, timestamp: string, signature: string) {
  return new NextRequest('http://localhost:3000/api/webhooks/cashfree', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-webhook-timestamp': timestamp,
      'x-webhook-signature': signature,
    },
    body: rawBody,
  });
}

describe('POST /api/webhooks/cashfree', () => {
  const originalSecret = env.CASHFREE_CLIENT_SECRET;

  beforeEach(() => {
    vi.clearAllMocks();
    env.CASHFREE_CLIENT_SECRET = 'wh_test_secret_123';
    mockProcessedCreate.mockResolvedValue({ _id: 'evt_1' });
    mockActivateSubscription.mockResolvedValue({ _id: 'sub_1', plan: 'oa_pass' });
  });

  afterEach(() => {
    env.CASHFREE_CLIENT_SECRET = originalSecret;
  });

  it('activates subscription and records activity on valid signature and PAYMENT_SUCCESS_WEBHOOK', async () => {
    const timestamp = String(Date.now());
    const rawBody = JSON.stringify({
      type: 'PAYMENT_SUCCESS_WEBHOOK',
      data: {
        order: {
          order_id: 'bigo_order_99',
          order_amount: 3299,
          order_currency: 'INR',
          order_tags: {
            userId: 'user_abc',
            plan: 'oa_pass',
            amount: '3299',
            currency: 'INR',
          },
        },
        payment: { payment_status: 'SUCCESS', payment_amount: 3299 },
      },
    });
    const sig = signPayload(rawBody, timestamp, env.CASHFREE_CLIENT_SECRET);

    const res = await POST(makeWebhookRequest(rawBody, timestamp, sig));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ received: true });

    expect(mockProcessedCreate).toHaveBeenCalledTimes(1);
    expect(mockActivateSubscription).toHaveBeenCalledWith({
      provider: 'cashfree',
      userId: 'user_abc',
      plan: 'oa_pass',
      subscriptionId: 'bigo_order_99',
      customerId: 'user_abc',
      amount: 3299,
      currency: 'INR',
      promoCode: undefined,
    });
    expect(mockRecordActivity).toHaveBeenCalledTimes(1);
  });

  it('rejects invalid signature with 400 without touching DB', async () => {
    const timestamp = String(Date.now());
    const rawBody = JSON.stringify({ type: 'PAYMENT_SUCCESS_WEBHOOK', data: {} });

    const res = await POST(makeWebhookRequest(rawBody, timestamp, 'invalid_sig=='));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'Invalid Cashfree webhook signature' });
    expect(mockDbConnect).not.toHaveBeenCalled();
    expect(mockActivateSubscription).not.toHaveBeenCalled();
  });

  it('rejects expired webhook timestamp (>10 minutes old) with 400', async () => {
    const staleTimestamp = String(Date.now() - 15 * 60 * 1000);
    const rawBody = JSON.stringify({ type: 'PAYMENT_SUCCESS_WEBHOOK', data: {} });
    const sig = signPayload(rawBody, staleTimestamp, env.CASHFREE_CLIENT_SECRET);

    const res = await POST(makeWebhookRequest(rawBody, staleTimestamp, sig));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'Webhook timestamp expired' });
    expect(mockProcessedCreate).not.toHaveBeenCalled();
  });

  it('returns 200 { received: true, duplicate: true } on replayed event (E11000)', async () => {
    const timestamp = String(Date.now());
    const rawBody = JSON.stringify({
      type: 'PAYMENT_SUCCESS_WEBHOOK',
      data: { order: { order_id: 'ord_dup', order_tags: { userId: 'u1', plan: 'oa_pass' } }, payment: { payment_status: 'SUCCESS' } },
    });
    const sig = signPayload(rawBody, timestamp, env.CASHFREE_CLIENT_SECRET);

    mockProcessedCreate.mockRejectedValueOnce(Object.assign(new Error('dup'), { code: 11000 }));

    const res = await POST(makeWebhookRequest(rawBody, timestamp, sig));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ received: true, duplicate: true });
    expect(mockActivateSubscription).not.toHaveBeenCalled();
  });

  it('rejects malformed JSON payload with 400 even when signature is valid', async () => {
    const timestamp = String(Date.now());
    const rawBody = '{"type": "PAYMENT_SUCCESS_WEBHOOK", broken_json';
    const sig = signPayload(rawBody, timestamp, env.CASHFREE_CLIENT_SECRET);

    const res = await POST(makeWebhookRequest(rawBody, timestamp, sig));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'Invalid webhook JSON' });
    expect(mockProcessedCreate).not.toHaveBeenCalled();
  });

  it('deletes idempotency record and returns 500 when fulfillment fails so gateway can retry', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const timestamp = String(Date.now());
    const rawBody = JSON.stringify({
      type: 'PAYMENT_SUCCESS_WEBHOOK',
      data: {
        order: {
          order_id: 'ord_retry',
          order_amount: 1199,
          order_tags: { userId: 'user_retry', plan: 'pro_monthly' },
        },
        payment: { payment_status: 'SUCCESS' },
      },
    });
    const sig = signPayload(rawBody, timestamp, env.CASHFREE_CLIENT_SECRET);
    mockActivateSubscription.mockRejectedValueOnce(new Error('Mongo write timeout'));

    const res = await POST(makeWebhookRequest(rawBody, timestamp, sig));
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: 'Webhook processing failed' });
    expect(mockProcessedDeleteOne).toHaveBeenCalledTimes(1);

    errSpy.mockRestore();
  });
});
