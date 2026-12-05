import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LegalDocumentViewer } from '@/components/legal/LegalDocumentViewer';

vi.mock('@/components/ui/navbar', () => ({
  Navbar: () => <nav data-testid="navbar" />,
}));

vi.mock('@/components/shell/Footer', () => ({
  Footer: () => <footer data-testid="footer" />,
}));

describe('LegalDocumentViewer characterization', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.scrollTo = vi.fn();
    window.history.pushState = vi.fn();
  });

  it('renders Privacy Policy by default and switches to Terms of Service with history push', async () => {
    render(<LegalDocumentViewer initialDoc="privacy" />);

    expect(screen.getByRole('heading', { name: 'Privacy Policy' })).toBeInTheDocument();
    expect(screen.getByText('Privacy Sections')).toBeInTheDocument();
    expect(screen.getByText('Privacy at a Glance (TL;DR)')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Terms of Service/i }));

    await waitFor(
      () => {
        expect(screen.getByRole('heading', { name: 'Terms and Conditions' })).toBeInTheDocument();
      },
      { timeout: 4000 }
    );
    expect(screen.getByText('Terms Sections')).toBeInTheDocument();
    expect(window.history.pushState).toHaveBeenCalledWith(null, '', '/terms');
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
  });

  it('updates active document on browser popstate event', async () => {
    render(<LegalDocumentViewer initialDoc="terms" />);
    expect(screen.getByRole('heading', { name: 'Terms and Conditions' })).toBeInTheDocument();

    act(() => {
      Object.defineProperty(window, 'location', {
        configurable: true,
        value: { pathname: '/privacy' },
      });
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

    await waitFor(
      () => {
        expect(screen.getByRole('heading', { name: 'Privacy Policy' })).toBeInTheDocument();
      },
      { timeout: 4000 }
    );
  });
});
