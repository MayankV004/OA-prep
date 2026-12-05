'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'motion/react';
import { Mail, Eye, EyeOff } from 'lucide-react';
import { Lock } from '@/components/animate-ui/icons/lock';

import { authClient } from '@/lib/auth-client';
import { logger } from '@/lib/telemetry/logger';
import { authApi } from '@/lib/api/auth';
import { AuthSubmitButton, GoogleAuthButton } from '@/components/auth/AuthButtons';
import { FormBanner } from '@/components/auth/AuthField';
import { AuthSegmentedTabs } from '@/components/auth/AuthSegmentedTabs';
import { authContainerVariants, authItemVariants } from '@/lib/motion-theme';
import { useToast } from '@/components/ui/toast';

export default function SignInPage() {
  const router = useRouter();
  const toast = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [notice] = useState(() => {
    if (typeof window !== 'undefined') {
      return new URLSearchParams(window.location.search).get('success') || '';
    }
    return '';
  });
  const [loading, setLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState(false);
  const [touched, setTouched] = useState<{ email?: boolean }>({});
  const isBusy = loading || socialLoading;

  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    const authError = searchParams.get('error');

    if (authError === 'account_not_linked') {
      toast.add('Email already used', {
        description: 'Please sign in with the original provider or link your account.',
        type: 'error',
      });
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, [toast]);

  const emailError =
    touched.email && email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
      ? 'Enter a valid email address'
      : null;

  function getSafeRedirectUrl(): string {
    if (typeof window === 'undefined') return '/dashboard';
    const searchParams = new URLSearchParams(window.location.search);
    const redirectTo = searchParams.get('redirectTo');
    if (redirectTo && redirectTo.startsWith('/') && !redirectTo.startsWith('//')) {
      return redirectTo;
    }
    return '/dashboard';
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isBusy) return;
    setLoading(true);
    setError('');

    try {
      const { data: signInData, error: signInError } = await authClient.signIn.email({
        email,
        password,
      });

      if (signInError) {
        setError(signInError.message || 'Invalid email or password');
        setLoading(false);
        return;
      }

      const user = signInData?.user as { emailVerified?: boolean } | undefined;
      if (user && !user.emailVerified) {
        try {
          await authApi.sendOtp({ email });
        } catch (e) {
          logger.error('Failed to trigger OTP on sign in', {
            error: e instanceof Error ? e.message : String(e),
          });
        }
        router.push(`/verify-email?email=${encodeURIComponent(email)}&unverified=true`);
        return;
      }

      const targetUrl = getSafeRedirectUrl();
      window.location.href = targetUrl;
    } catch {
      setError('An unexpected error occurred. Please try again.');
      setLoading(false);
    }
  };

  return (
    <motion.div
      variants={authContainerVariants}
      initial="hidden"
      animate="show"
      className="w-full space-y-6"
    >
      {/* ── Segmented Pill Toggle at the Top ── */}
      <motion.div variants={authItemVariants}>
        <AuthSegmentedTabs />
      </motion.div>

      {/* ── Header Eyebrow, Title, and Subtitle ── */}
      <motion.div variants={authItemVariants} className="space-y-1.5 text-left">
        <span className="text-xs sm:text-sm font-semibold text-emerald-600 dark:text-emerald-400 tracking-wide uppercase">
          Welcome back
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
          Sign in
        </h1>
        <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed pt-1">
          Continue where you left off with your latest coursework and quiz progress.
        </p>
      </motion.div>

      {/* ── Google Social Button (Full Pill) ── */}
      <motion.div variants={authItemVariants} className="pt-2">
        <GoogleAuthButton
          errorCallbackURL="/sign-in"
          disabled={loading}
          loading={socialLoading}
          onLoadingChange={setSocialLoading}
          onError={setError}
        />
      </motion.div>

      {/* ── Divider ── */}
      <motion.div variants={authItemVariants} className="relative my-6 text-center">
        <div className="absolute inset-0 flex items-center" aria-hidden="true">
          <div className="w-full border-t border-zinc-200 dark:border-white/10" />
        </div>
        <span className="relative bg-white dark:bg-[#0B0C0E] px-4 text-xs text-zinc-500 dark:text-zinc-400">
          or continue with email
        </span>
      </motion.div>

      {/* ── Borderless Form ── */}
      <form onSubmit={handleSubmit} className="space-y-5">
        {notice ? (
          <motion.div variants={authItemVariants}>
            <FormBanner tone="success">{notice}</FormBanner>
          </motion.div>
        ) : null}
        {error ? (
          <motion.div variants={authItemVariants}>
            <FormBanner tone="error">{error}</FormBanner>
          </motion.div>
        ) : null}

        {/* Borderless Email Input */}
        <motion.div variants={authItemVariants} className="space-y-1">
          <div className="group relative flex items-center border-b border-zinc-200 dark:border-white/15 focus-within:border-emerald-500 dark:focus-within:border-emerald-500 transition-colors py-2">
            <Mail className="size-4 text-zinc-400 group-focus-within:text-emerald-500 transition-colors shrink-0 mr-3.5" />
            <input
              type="email"
              id="email"
              name="email"
              autoComplete="email"
              placeholder="Email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, email: true }))}
              disabled={isBusy}
              className="w-full bg-transparent border-none outline-none focus:outline-none focus:ring-0 text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 text-base md:text-sm py-1"
            />
          </div>
          {emailError && (
            <p className="text-xs text-red-400 pt-1">{emailError}</p>
          )}
        </motion.div>

        {/* Borderless Password Input */}
        <motion.div variants={authItemVariants} className="space-y-1">
          <div className="group relative flex items-center border-b border-zinc-200 dark:border-white/15 focus-within:border-emerald-500 dark:focus-within:border-emerald-500 transition-colors py-2">
            <Lock size={16} animateOnHover className="text-zinc-400 group-focus-within:text-emerald-500 transition-colors shrink-0 mr-3.5" />
            <input
              type={showPassword ? 'text' : 'password'}
              id="password"
              name="password"
              autoComplete="current-password"
              placeholder="Password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isBusy}
              className="w-full bg-transparent border-none outline-none focus:outline-none focus:ring-0 text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 text-base md:text-sm py-1 pr-9"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              disabled={isBusy}
              aria-pressed={showPassword}
              className="absolute right-0 text-zinc-400 hover:text-zinc-700 dark:hover:text-white transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>

          {/* Forgot Password Right-Aligned */}
          <div className="flex justify-end pt-2">
            <Link
              href="/sign-in"
              className="text-xs sm:text-sm font-medium text-emerald-600 hover:text-emerald-500 dark:text-emerald-400 dark:hover:text-emerald-300 transition-colors"
            >
              Forgot password?
            </Link>
          </div>
        </motion.div>

        {/* Large Rounded Emerald CTA Button */}
        <motion.div variants={authItemVariants} className="pt-4">
          <AuthSubmitButton
            loading={loading}
            disabled={socialLoading || !email || !password}
            label="Sign In"
            loadingLabel="Signing in..."
          />
        </motion.div>
      </form>

      {/* ── Footer Disclaimer ── */}
      <motion.p
        variants={authItemVariants}
        className="text-center text-xs text-zinc-500 dark:text-zinc-400/80 pt-4 leading-relaxed"
      >
        By continuing, you agree to our{' '}
        <Link href="/terms" className="text-emerald-600 dark:text-emerald-400 hover:underline underline-offset-2">
          Terms of Service
        </Link>{' '}
        and{' '}
        <Link href="/privacy" className="text-emerald-600 dark:text-emerald-400 hover:underline underline-offset-2">
          Privacy Policy
        </Link>
      </motion.p>
    </motion.div>
  );
}
