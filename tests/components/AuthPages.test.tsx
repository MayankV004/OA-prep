import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import SignUpPage from '@/app/(auth)/sign-up/page';
import SignInPage from '@/app/(auth)/sign-in/page';
import VerifyEmailPage from '@/app/(auth)/verify-email/page';

if (typeof globalThis.IntersectionObserver === 'undefined') {
  globalThis.IntersectionObserver = class IntersectionObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
    root = null;
    rootMargin = '';
    thresholds = [];
  } as unknown as typeof IntersectionObserver;
}

const mockPush = vi.fn();
const mockSignUpEmail = vi.fn();
const mockSignInEmail = vi.fn();
const mockSignInSocial = vi.fn();
const mockToastAdd = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
  usePathname: () => '/sign-up',
  useSearchParams: () => new URLSearchParams('email=ada@example.com'),
}));

vi.mock('@/lib/auth-client', () => ({
  authClient: {
    signUp: {
      email: (...args: unknown[]) => mockSignUpEmail(...args),
    },
    signIn: {
      email: (...args: unknown[]) => mockSignInEmail(...args),
      social: (...args: unknown[]) => mockSignInSocial(...args),
    },
  },
}));

vi.mock('@/components/ui/toast', () => ({
  useToast: () => ({ add: mockToastAdd }),
}));

describe('Auth Pages Button Loading States', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows loading state on Sign Up submit button and disables Google button while submitting', async () => {
    let resolveSignUp!: (value: { error: { message: string } }) => void;
    mockSignUpEmail.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveSignUp = resolve;
        })
    );

    render(<SignUpPage />);

    fireEvent.change(screen.getByPlaceholderText('Full Name'), {
      target: { value: 'Ada Lovelace' },
    });
    fireEvent.change(screen.getByPlaceholderText('Email'), {
      target: { value: 'ada@example.com' },
    });
    fireEvent.change(screen.getByPlaceholderText('Password'), {
      target: { value: 'supersecret123' },
    });

    const submitBtn = screen.getByRole('button', { name: /create account/i });
    const googleBtn = screen.getByRole('button', { name: /continue with google/i });
    fireEvent.click(submitBtn);

    expect(screen.getByRole('button', { name: /creating account/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /creating account/i })).toHaveAttribute(
      'aria-busy',
      'true'
    );
    expect(googleBtn).toBeDisabled();

    resolveSignUp({ error: { message: 'Email already exists' } });

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Email already exists');
      expect(screen.getByRole('button', { name: /create account/i })).toBeEnabled();
      expect(googleBtn).toBeEnabled();
    });
  });

  it('shows loading state on Google social button on Sign Up and recovers on error', async () => {
    let resolveSocial!: (value: { error: { message: string } }) => void;
    mockSignInSocial.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveSocial = resolve;
        })
    );

    render(<SignUpPage />);

    const googleBtn = screen.getByRole('button', { name: /continue with google/i });
    fireEvent.click(googleBtn);

    const loadingGoogleBtn = screen.getByRole('button', { name: /connecting to google/i });
    expect(loadingGoogleBtn).toBeDisabled();
    expect(loadingGoogleBtn).toHaveAttribute('aria-busy', 'true');

    resolveSocial({ error: { message: 'OAuth provider unavailable' } });

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('OAuth provider unavailable');
      expect(screen.getByRole('button', { name: /continue with google/i })).toBeEnabled();
    });
  });

  it('shows loading state on Sign In submit and Google buttons and recovers on error', async () => {
    let resolveSignIn!: (value: { error: { message: string } }) => void;
    mockSignInEmail.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveSignIn = resolve;
        })
    );

    render(<SignInPage />);

    fireEvent.change(screen.getByPlaceholderText('Email'), {
      target: { value: 'ada@example.com' },
    });
    fireEvent.change(screen.getByPlaceholderText('Password'), {
      target: { value: 'supersecret123' },
    });

    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    const loadingSignInBtn = screen.getByRole('button', { name: /signing in/i });
    expect(loadingSignInBtn).toBeDisabled();
    expect(loadingSignInBtn).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('button', { name: /continue with google/i })).toBeDisabled();

    resolveSignIn({ error: { message: 'Invalid credentials' } });

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Invalid credentials');
      expect(screen.getByRole('button', { name: /sign in/i })).toBeEnabled();
      expect(screen.getByRole('button', { name: /continue with google/i })).toBeEnabled();
    });
  });

  it('shows loading text on Verify Email button while verifying OTP', async () => {
    let resolveVerify!: (value: Response) => void;
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveVerify = resolve;
        })
    );

    render(<VerifyEmailPage />);

    const inputs = screen.getAllByRole('textbox');
    expect(inputs).toHaveLength(6);
    inputs.forEach((input, idx) => {
      fireEvent.change(input, { target: { value: String(idx + 1) } });
    });

    const verifyingBtn = screen.getByRole('button', { name: /verifying/i });
    expect(verifyingBtn).toBeDisabled();
    expect(verifyingBtn).toHaveAttribute('aria-busy', 'true');

    resolveVerify(
      new Response(JSON.stringify({ error: { message: 'Invalid code' } }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Invalid code');
      expect(screen.getByRole('button', { name: /verify & enter cockpit/i })).toBeEnabled();
    });

    fetchSpy.mockRestore();
  });
});
