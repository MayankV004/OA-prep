'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowUp, ArrowUpRight } from 'lucide-react';
import { FeedbackModal } from '@/components/feedback/FeedbackModal';
import { BigOLogo } from '@/components/ui/big-o-logo';
import { cn } from '@/lib/utils';

interface FooterProps {
  className?: string;
  variant?: 'app' | 'public';
  showCallout?: boolean;
}

const FOOTER_COLUMNS = [
  {
    heading: 'Patterns',
    links: [
      { label: 'Core patterns', href: '/dsa' },
      { label: 'Non-standard sets', href: '/non-standard' },
      { label: 'Advanced DSA', href: '/advanced' },
      { label: 'Competitive programming', href: '/cp' },
    ],
  },
  {
    heading: 'Assessments',
    links: [
      { label: 'Company OA catalog', href: '/oa' },
      { label: 'Diagnostic OA', href: '/oa/free-universal-diagnostic-oa' },
      { label: 'Dashboard', href: '/dashboard' },
      { label: 'Pricing', href: '/pricing' },
    ],
  },
] as const;

export function Footer({ className, variant: _variant = 'app', showCallout = true }: FooterProps) {
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackType, setFeedbackType] = useState<'bug' | 'feedback'>('feedback');

  const openFeedback = (type: 'bug' | 'feedback') => {
    setFeedbackType(type);
    setFeedbackOpen(true);
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <footer
        className={cn(
          'relative border-t border-border bg-background text-foreground mt-auto overflow-hidden',
          className
        )}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Optional hairline callout for standalone legal/contact pages */}
          {showCallout && (
            <div className="py-10 sm:py-12 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="space-y-1">
                <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                  Ready to practice by pattern?
                </h3>
                <p className="text-sm text-muted-foreground">
                  Free core roadmaps, no credit card required.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Link
                  href="/dsa"
                  className="inline-flex items-center whitespace-nowrap h-10 px-5 rounded-full text-sm font-semibold bg-emerald-500 hover:bg-emerald-400 text-black transition-colors active:scale-[0.98]"
                >
                  Start free
                </Link>
                <Link
                  href="/oa"
                  className="group inline-flex items-center gap-1 whitespace-nowrap h-10 px-4 rounded-full text-sm font-semibold text-foreground border border-border hover:border-emerald-500/40 transition-colors"
                >
                  <span>Try mock OA</span>
                  <ArrowUpRight className="size-3.5 text-muted-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors" />
                </Link>
              </div>
            </div>
          )}

          {/* Main 12-col architectural directory */}
          <div className="py-14 sm:py-16 grid grid-cols-1 md:grid-cols-12 gap-10 lg:gap-12">
            <div className="md:col-span-5 lg:col-span-5 space-y-4">
              <Link href="/" className="inline-flex items-center">
                <BigOLogo size="md" showBadge={false} />
              </Link>
              <p className="text-sm text-muted-foreground leading-relaxed max-w-[34ch]">
                Pattern roadmaps, timed company OAs, and CS core notes in one calm workspace.
              </p>
            </div>

            <div className="md:col-span-7 lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8">
              {FOOTER_COLUMNS.map((col) => (
                <div key={col.heading} className="space-y-4">
                  <h4 className="pb-2.5 border-b border-border/70 text-xs font-semibold text-foreground">
                    {col.heading}
                  </h4>
                  <ul className="space-y-2.5 text-sm">
                    {col.links.map((link) => (
                      <li key={link.href}>
                        <Link
                          href={link.href}
                          className="text-muted-foreground hover:text-foreground transition-colors"
                        >
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}

              <div className="space-y-4">
                <h4 className="pb-2.5 border-b border-border/70 text-xs font-semibold text-foreground">
                  Core &amp; Help
                </h4>
                <ul className="space-y-2.5 text-sm">
                  <li>
                    <Link
                      href="/subjects"
                      className="text-muted-foreground hover:text-foreground transition-colors"
                    >
                      CS fundamentals
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/interview"
                      className="text-muted-foreground hover:text-foreground transition-colors"
                    >
                      Interview Q&amp;A
                    </Link>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => openFeedback('feedback')}
                      className="text-muted-foreground hover:text-foreground transition-colors text-left cursor-pointer"
                    >
                      Share feedback
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => openFeedback('bug')}
                      className="text-muted-foreground hover:text-foreground transition-colors text-left cursor-pointer"
                    >
                      Report a bug
                    </button>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Faint architectural wordmark echoing Four Pillars numerals */}
          <div
            aria-hidden="true"
            className="pointer-events-none select-none overflow-hidden -mb-3 sm:-mb-6 pt-2"
          >
            <div className="font-display font-bold tracking-[-0.06em] leading-[0.82] text-[clamp(4.5rem,18vw,13rem)] text-foreground/[0.04] dark:text-foreground/[0.045]">
              BigO
            </div>
          </div>

          {/* Clean bottom bar */}
          <div className="py-5 border-t border-border/70 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
            <p className="font-mono">© {new Date().getFullYear()} BigO</p>

            <div className="flex items-center gap-5">
              <Link href="/privacy" className="hover:text-foreground transition-colors">
                Privacy
              </Link>
              <Link href="/terms" className="hover:text-foreground transition-colors">
                Terms
              </Link>
              <Link href="/contact" className="hover:text-foreground transition-colors">
                Contact
              </Link>
              <button
                type="button"
                onClick={scrollToTop}
                aria-label="Back to top"
                className="inline-flex items-center gap-1.5 pl-4 border-l border-border text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                <span className="hidden sm:inline font-mono">Top</span>
                <ArrowUp className="size-3.5" />
              </button>
            </div>
          </div>
        </div>
      </footer>

      <FeedbackModal
        open={feedbackOpen}
        onOpenChange={setFeedbackOpen}
        defaultType={feedbackType}
      />
    </>
  );
}
