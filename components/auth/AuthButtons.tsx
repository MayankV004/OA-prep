'use client';

import { Loader2 } from 'lucide-react';
import { ChevronRight } from '@/components/animate-ui/icons/chevron-right';
import { authClient } from '@/lib/auth-client';
import { cn } from '@/lib/utils';

interface GoogleAuthButtonProps {
  errorCallbackURL: string;
  disabled?: boolean;
  loading?: boolean;
  onLoadingChange: (loading: boolean) => void;
  onError: (message: string) => void;
}

/** Social OAuth trigger with built-in loading, double-click prevention, and error handling. */
export function GoogleAuthButton({
  errorCallbackURL,
  disabled = false,
  loading = false,
  onLoadingChange,
  onError,
}: GoogleAuthButtonProps) {
  const handleClick = async () => {
    if (disabled || loading) return;
    onError('');
    onLoadingChange(true);

    try {
      const res = await authClient.signIn.social({
        provider: 'google',
        errorCallbackURL,
      });

      if (res?.error) {
        onError(res.error.message || 'Could not continue with Google');
        onLoadingChange(false);
      }
    } catch {
      onError('Could not connect to Google. Please try again.');
      onLoadingChange(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      data-loading={loading ? '' : undefined}
      className={cn(
        'w-full flex items-center justify-center gap-3 py-3.5 px-5 rounded-full border border-zinc-200 bg-white text-zinc-800 font-medium shadow-xs dark:border-white/10 dark:bg-[#141414] dark:text-white text-sm transition-all',
        loading
          ? 'cursor-wait opacity-80'
          : 'hover:bg-zinc-50 hover:border-zinc-300 dark:hover:bg-[#1f1f1f] dark:hover:border-white/20 cursor-pointer active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100'
      )}
    >
      {loading ? (
        <>
          <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden="true" />
          <span>Connecting to Google...</span>
        </>
      ) : (
        <>
          {/* Multi-Color Google G Logo */}
          <svg className="size-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.26v3.15C3.25 21.36 7.34 24 12 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.26C.46 8.16 0 9.97 0 12s.46 3.84 1.26 5.42l4.02-3.15z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.25 2.64 1.26 6.58l4.02 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
            />
          </svg>
          <span>Continue with Google</span>
        </>
      )}
    </button>
  );
}

interface AuthSubmitButtonProps {
  loading: boolean;
  disabled?: boolean;
  label: string;
  loadingLabel: string;
}

/** Primary auth form CTA preserving brand color and label clarity while loading. */
export function AuthSubmitButton({
  loading,
  disabled = false,
  label,
  loadingLabel,
}: AuthSubmitButtonProps) {
  return (
    <button
      type="submit"
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      data-loading={loading ? '' : undefined}
      className={cn(
        'w-full rounded-full font-bold py-3.5 px-6 h-12 flex items-center justify-center gap-2 text-sm sm:text-base transition-all',
        loading
          ? 'bg-emerald-500/90 text-white dark:bg-emerald-400/90 dark:text-black shadow-lg shadow-emerald-500/20 cursor-wait'
          : 'bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 text-white dark:bg-emerald-400 dark:hover:bg-emerald-300 dark:active:bg-emerald-500 dark:text-black shadow-lg shadow-emerald-500/20 cursor-pointer active:scale-[0.99] disabled:bg-zinc-100 disabled:text-zinc-400 disabled:border disabled:border-zinc-200 disabled:shadow-none disabled:cursor-not-allowed disabled:active:scale-100 dark:disabled:bg-zinc-800/80 dark:disabled:text-zinc-500 dark:disabled:border-white/5'
      )}
    >
      {loading ? (
        <>
          <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden="true" />
          <span>{loadingLabel}</span>
        </>
      ) : (
        <>
          <span>{label}</span>
          <ChevronRight size={16} animateOnHover className="stroke-[2.5]" />
        </>
      )}
    </button>
  );
}
