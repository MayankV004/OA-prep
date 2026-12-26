import { NextRequest } from 'next/server';
import { withRole } from '@/lib/auth';
import { dbConnect } from '@/lib/db';
import { PricingPlan } from '@/models/pricingPlan';
import { seedDefaultPricingPlans } from '@/lib/payments';
import { z } from 'zod';

const updatePlanSchema = z.object({
  planKey: z.enum(['pro_monthly', 'pro_annual', 'oa_pass']),
  name: z.string().min(1).optional(),
  badge: z.string().optional(),
  priceInr: z.number().min(0),
  priceUsd: z.number().min(0),
  description: z.string().optional(),
  features: z.array(z.string()).optional(),
  aiCredits: z.number().min(0).optional(),
  isActive: z.boolean().optional(),
});

export async function GET(req: NextRequest) {
  return withRole(req, 'admin', async () => {
    await dbConnect();
    await seedDefaultPricingPlans();

    const plans = await PricingPlan.find().sort({ createdAt: 1 }).lean();
    return { data: plans };
  });
}

export async function PUT(req: NextRequest) {
  return withRole(req, 'admin', async () => {
    await dbConnect();

    const body = await req.json();
    const validated = updatePlanSchema.parse(body);

    const updated = await PricingPlan.findOneAndUpdate(
      { planKey: validated.planKey },
      { $set: validated },
      { upsert: true, returnDocument: 'after', runValidators: true }
    );

    return { success: true, plan: updated };
  });
}
