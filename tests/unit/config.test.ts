import { describe, it, expect, vi } from 'vitest';
import { parseEnv } from '@/lib/config';

describe('Environment Configuration Parser (lib/config.ts)', () => {
  it('parses valid environment variables and preserves provided values', () => {
    const env = parseEnv({
      NODE_ENV: 'production',
      MONGODB_URI: 'mongodb+srv://prod-user:secret@cluster.example.net/bigo',
      MONGODB_DB: 'bigo_prod',
      BETTER_AUTH_SECRET: 'super_secret_production_auth_key_32_chars',
      BETTER_AUTH_URL: 'https://bigoprep.tech',
      NEXT_PUBLIC_APP_URL: 'https://bigoprep.tech',
      CASHFREE_ENVIRONMENT: 'production',
      PAYMENT_PROVIDER: 'cashfree',
      INVITE_TOKEN_TTL_HOURS: '72',
    });

    expect(env.MONGODB_URI).toBe('mongodb+srv://prod-user:secret@cluster.example.net/bigo');
    expect(env.MONGODB_DB).toBe('bigo_prod');
    expect(env.BETTER_AUTH_SECRET).toBe('super_secret_production_auth_key_32_chars');
    expect(env.CASHFREE_ENVIRONMENT).toBe('production');
    expect(env.PAYMENT_PROVIDER).toBe('cashfree');
    expect(env.INVITE_TOKEN_TTL_HOURS).toBe(72);
  });

  it('fails fast in production with clear error naming invalid fields', () => {
    expect(() =>
      parseEnv({
        NODE_ENV: 'production',
        MONGODB_URI: 'mongodb+srv://prod/bigo',
        CASHFREE_ENVIRONMENT: 'invalid_env',
        PAYMENT_PROVIDER: 'stripe',
      })
    ).toThrow(/CASHFREE_ENVIRONMENT.*PAYMENT_PROVIDER|PAYMENT_PROVIDER.*CASHFREE_ENVIRONMENT/);
  });

  it('falls back per-field in non-production without discarding valid values', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const env = parseEnv({
      NODE_ENV: 'development',
      MONGODB_URI: 'mongodb://custom-dev-host:27017/customdb',
      BETTER_AUTH_SECRET: 'custom_dev_secret_preserved_1234567890',
      CASHFREE_ENVIRONMENT: 'invalid_env',
    });

    expect(env.MONGODB_URI).toBe('mongodb://custom-dev-host:27017/customdb');
    expect(env.BETTER_AUTH_SECRET).toBe('custom_dev_secret_preserved_1234567890');
    expect(env.CASHFREE_ENVIRONMENT).toBe('sandbox');
    expect(warnSpy).toHaveBeenCalledTimes(1);

    warnSpy.mockRestore();
  });
});
