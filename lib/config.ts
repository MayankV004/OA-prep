import { z } from 'zod';
import { logger } from '@/lib/telemetry/logger';

const envSchema = z.object({
  // MongoDB Database Configuration
  MONGODB_URI: z.string().default('mongodb://localhost:27017/placementdeck'),
  MONGODB_DB: z.string().default('placementdeck'),

  // Authentication Secrets & URLs
  BETTER_AUTH_SECRET: z.string().default('development_secret_32_bytes_long_key_required'),
  BETTER_AUTH_URL: z.string().default('http://localhost:3000'),
  NEXT_PUBLIC_APP_URL: z.string().default('http://localhost:3000'),

  // Admin Credentials & Bootstrap
  ADMIN_BOOTSTRAP_EMAIL: z.string().default('mayankcocspecial@gmail.com'),
  ADMIN_BOOTSTRAP_PASSWORD: z.string().optional().default(''),
  INVITE_TOKEN_TTL_HOURS: z.coerce.number().default(168),

  // Email Service (Resend)
  RESEND_API_KEY: z.string().optional().default(''),
  EMAIL_FROM: z.string().default('BigO <no-reply@bigoprep.tech>'),
  EMAIL_REPLY_TO: z.string().default('BigO Support <support@bigoprep.tech>'),

  // Upstash Redis (Rate limiting + Caching)
  UPSTASH_REDIS_REST_URL: z.string().optional().default(''),
  UPSTASH_REDIS_REST_TOKEN: z.string().optional().default(''),

  // Upstash QStash (Async email worker queue)
  QSTASH_TOKEN: z.string().optional().default(''),
  QSTASH_CURRENT_SIGNING_KEY: z.string().optional().default(''),
  QSTASH_NEXT_SIGNING_KEY: z.string().optional().default(''),

  // Cron Security
  CRON_SECRET: z.string().optional().default(''),

  // Social OAuth Providers
  GITHUB_CLIENT_ID: z.string().optional().default(''),
  GITHUB_CLIENT_SECRET: z.string().optional().default(''),
  GOOGLE_CLIENT_ID: z.string().optional().default(''),
  GOOGLE_CLIENT_SECRET: z.string().optional().default(''),

  // Payment Configuration (Cashfree)
  CASHFREE_CLIENT_ID: z.string().optional().default(''),
  CASHFREE_CLIENT_SECRET: z.string().optional().default(''),
  CASHFREE_ENVIRONMENT: z.enum(['sandbox', 'production']).default('sandbox'),
  CASHFREE_API_VERSION: z.string().default('2026-01-01'),
  CASHFREE_DEFAULT_CUSTOMER_PHONE: z.string().optional().default(''),
  NEXT_PUBLIC_CASHFREE_ENVIRONMENT: z.enum(['sandbox', 'production']).default('sandbox'),
  PAYMENT_PROVIDER: z.enum(['cashfree', 'mock']).default('cashfree'),

  // Code Execution Engine (Docker Runner or Judge0)
  CODE_RUNNER_URL: z.string().optional().default('http://localhost:2000'),
  JUDGE0_RAPIDAPI_KEY: z.string().optional().default(''),
  JUDGE0_RAPIDAPI_HOST: z.string().default('judge0-ce.p.rapidapi.com'),
  JUDGE0_API_URL: z.string().optional().default(''),

  // Assessment Environment Flags
  NEXT_PUBLIC_ALLOW_COPY_PASTE: z.string().optional().default('false'),
});

export function parseEnv(
  rawEnv: Record<string, string | undefined> = process.env
): EnvConfig {
  const result = envSchema.safeParse(rawEnv);

  if (result.success) {
    return result.data;
  }

  const invalidFields = Array.from(
    new Set(
      result.error.issues
        .map((issue) => issue.path.join('.'))
        .filter(Boolean)
    )
  );
  const nodeEnv = rawEnv.NODE_ENV ?? process.env.NODE_ENV;

  if (nodeEnv === 'production') {
    throw new Error(
      `Invalid environment configuration for fields: ${invalidFields.join(', ') || 'unknown'}`
    );
  }

  logger.warn(
    `Invalid environment variables (${invalidFields.join(', ')}), falling back per-field to defaults in non-production`,
    { invalidFields, details: result.error.format() }
  );

  // Per-field fallback in dev/test: preserve all valid env values and only default invalid keys
  const recovered: Record<string, unknown> = {};
  const shape = envSchema.shape;

  for (const key of Object.keys(shape) as Array<keyof typeof shape>) {
    const fieldSchema = shape[key];
    const parsedField = fieldSchema.safeParse(rawEnv[key]);
    if (parsedField.success) {
      recovered[key] = parsedField.data;
    } else {
      recovered[key] = fieldSchema.parse(undefined);
    }
  }

  return recovered as EnvConfig;
}

export const env = parseEnv();
export type EnvConfig = z.infer<typeof envSchema>;
