'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { FeedbackForm } from '@/components/feedback/FeedbackForm';

export default function FeedbackPage() {
  const [remainingToday, setRemainingToday] = useState<number | null>(null);

  return (
    <div className="w-full pb-20 space-y-8">
      <header className="pt-2 pb-8 border-b border-border grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
        <div className="lg:col-span-8 space-y-2.5">
          <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.03em] leading-[1.05] text-foreground">
            Report an Issue or{' '}
            <span className="text-emerald-600 dark:text-emerald-400">Share Feedback</span>
          </h1>
          <p className="text-sm text-muted-foreground max-w-[60ch] leading-relaxed">
            Every entry goes straight to our engineering board—edge-case testcase bugs, assessment requests, or UI improvements.
          </p>
        </div>

        <div className="lg:col-span-4 lg:flex lg:justify-end">
          {remainingToday !== null && (
            <span className="text-xs font-mono tabular-nums text-muted-foreground">
              {remainingToday}/5 submissions remaining today
            </span>
          )}
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <section className="lg:col-span-8 border border-border rounded-lg bg-card overflow-hidden">
          <FeedbackForm
            layoutId="feedback-page-active-rule"
            showUrlField
            onRemainingChange={setRemainingToday}
          />
        </section>

        <aside className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-border pt-6 lg:pt-0 lg:pl-8 space-y-8">
          <div className="space-y-3">
            <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground block">
              Reporting Guide
            </span>
            <ul className="divide-y divide-border/70 border-y border-border/70 text-xs text-muted-foreground">
              <li className="py-3 leading-relaxed">
                <strong className="text-foreground block mb-0.5">Include URLs &amp; IDs</strong>
                Share the assessment slug or problem title when reporting an issue.
              </li>
              <li className="py-3 leading-relaxed">
                <strong className="text-foreground block mb-0.5">Browser &amp; OS</strong>
                Proctoring and editor behavior can differ across Chrome, Brave, Safari, and Firefox.
              </li>
              <li className="py-3 leading-relaxed">
                <strong className="text-foreground block mb-0.5">Minimal Repro</strong>
                Paste the failing input or error message if code evaluation behaved unexpectedly.
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground">
                Response SLA
              </span>
              <span className="text-xs font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                &lt; 12h avg
              </span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              High-impact issues are triaged directly into staging within hours.
            </p>
          </div>

          <div className="pt-5 border-t border-border space-y-2">
            <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground block">
              Direct Support
            </span>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Need billing assistance or an urgent proctoring unblock?
            </p>
            <Link
              href="/contact"
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
            >
              <span>Candidate Support Desk</span>
              <ArrowUpRight className="size-3.5" />
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
