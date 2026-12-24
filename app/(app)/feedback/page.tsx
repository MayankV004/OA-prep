'use client';

import React, { useState, useEffect, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import { AlertTriangle, ArrowUpRight, Check, Loader2 } from 'lucide-react';
import { authClient } from '@/lib/auth-client';
import { useToast } from '@/components/ui/toast';
import { cn } from '@/lib/utils';
import { FeedbackType, FeedbackSeverity } from '@/types/feedback';
import { feedbackApi } from '@/lib/api/feedback';

const emptySubscribe = () => () => {};

const fieldClassName =
  'w-full h-10 px-3 rounded-md bg-surface-sunken/40 border border-border text-xs sm:text-sm text-foreground placeholder:text-muted-foreground/65 outline-none focus:border-emerald-500/70 transition-colors';

const labelClassName =
  'text-[11px] font-mono uppercase tracking-wider text-muted-foreground block';

export default function FeedbackPage() {
  const toast = useToast();
  const { data: session } = authClient.useSession();

  const [type, setType] = useState<FeedbackType>('feedback');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('dsa');
  const [severity, setSeverity] = useState<FeedbackSeverity>('medium');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [pageUrlOverride, setPageUrlOverride] = useState<string | null>(null);

  const defaultPageUrl = useSyncExternalStore(
    emptySubscribe,
    () => window.location.href,
    () => ''
  );
  const pageUrl = pageUrlOverride ?? defaultPageUrl;

  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [remainingToday, setRemainingToday] = useState<number | null>(null);

  useEffect(() => {
    feedbackApi
      .getStatus()
      .then((data) => {
        if (data && typeof data.remainingToday === 'number') {
          setRemainingToday(data.remainingToday);
        }
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage('');

    try {
      const data = await feedbackApi.submit({
        type,
        title,
        description,
        category,
        severity: type === 'bug' ? severity : undefined,
        email: email || session?.user?.email,
        name: name || session?.user?.name,
        pageUrl: pageUrl || (typeof window !== 'undefined' ? window.location.href : ''),
      });

      setSubmitted(true);
      if (typeof data.remainingToday === 'number') {
        setRemainingToday(data.remainingToday);
      }

      toast.add(
        type === 'bug' ? 'Bug report received!' : 'Feedback submitted!',
        {
          description: 'Thank you for helping us elevate BigO Prep.',
          type: 'success',
        }
      );

      setTitle('');
      setDescription('');
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Something went wrong. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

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
            <span
              className={cn(
                'text-xs font-mono tabular-nums',
                remainingToday === 0 ? 'text-destructive' : 'text-muted-foreground'
              )}
            >
              {remainingToday}/5 submissions remaining today
            </span>
          )}
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Form (8 cols) */}
        <section className="lg:col-span-8 border border-border rounded-lg bg-card overflow-hidden">
          <div className="flex items-center gap-6 px-6 border-b border-border">
            {(
              [
                { id: 'feedback', label: 'Product Feedback' },
                { id: 'bug', label: 'Technical Bug Report' },
              ] as const
            ).map((tab) => {
              const isActive = type === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setType(tab.id);
                    setSubmitted(false);
                  }}
                  className={cn(
                    'relative py-3.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer',
                    isActive
                      ? 'text-foreground font-semibold'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  <span>{tab.label}</span>
                  {isActive && (
                    <motion.span
                      layoutId="feedback-page-active-rule"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className={cn(
                        'absolute inset-x-0 -bottom-px h-[2px]',
                        tab.id === 'bug' ? 'bg-rose-500' : 'bg-emerald-500'
                      )}
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="p-6">
            {submitted ? (
              <div className="py-10 text-center space-y-4">
                <div className="mx-auto size-11 rounded-full border border-emerald-500/40 bg-emerald-500/10 text-emerald-500 grid place-items-center">
                  <Check className="size-5 stroke-[2.5]" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-display text-lg font-bold tracking-tight text-foreground">
                    Submission Logged
                  </h3>
                  <p className="text-xs text-muted-foreground max-w-md mx-auto leading-relaxed">
                    {type === 'bug'
                      ? 'Your bug report and system parameters have been routed to our core engineers.'
                      : 'Thank you for your feedback. We iterate on platform features continuously.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="h-9 px-5 rounded-md border border-border bg-card hover:bg-surface-sunken/60 text-xs font-semibold text-foreground transition-colors cursor-pointer"
                >
                  Submit another report
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                {errorMessage && (
                  <div className="p-3 rounded-md bg-destructive/10 text-xs font-mono text-destructive border border-destructive/30 flex items-center gap-2">
                    <AlertTriangle className="size-3.5 shrink-0" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                {!session?.user && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label htmlFor="p-name" className={labelClassName}>
                        Your Name
                      </label>
                      <input
                        id="p-name"
                        placeholder="Mayank Verma"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className={fieldClassName}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="p-email" className={labelClassName}>
                        Email Address *
                      </label>
                      <input
                        id="p-email"
                        type="email"
                        required
                        placeholder="you@college.edu"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className={fieldClassName}
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label htmlFor="p-title" className={labelClassName}>
                    {type === 'bug' ? 'Issue Summary *' : 'Subject *'}
                  </label>
                  <input
                    id="p-title"
                    required
                    placeholder={
                      type === 'bug'
                        ? 'e.g. Judge0 code runner timed out on custom graph input'
                        : 'e.g. Suggestion for company OA question tagging by frequency'
                    }
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className={fieldClassName}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label htmlFor="p-category" className={labelClassName}>
                      Platform Category
                    </label>
                    <select
                      id="p-category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className={cn(fieldClassName, 'cursor-pointer')}
                    >
                      <option value="dsa">DSA Patterns &amp; Practice</option>
                      <option value="oa">Company OA Mock Simulator</option>
                      <option value="cs_core">CS Core Subjects &amp; Interview Q&amp;A</option>
                      <option value="cp">Competitive Programming Radar</option>
                      <option value="profile">Profile &amp; Progress</option>
                      <option value="auth">Billing &amp; Pro Subscription</option>
                      <option value="ui">UI, Dark Mode &amp; Reader View</option>
                      <option value="other">Other / General</option>
                    </select>
                  </div>

                  {type === 'bug' ? (
                    <div className="space-y-1.5">
                      <label htmlFor="p-severity" className={labelClassName}>
                        Severity Level
                      </label>
                      <select
                        id="p-severity"
                        value={severity}
                        onChange={(e) =>
                          setSeverity(e.target.value as 'low' | 'medium' | 'high' | 'critical')
                        }
                        className={cn(fieldClassName, 'cursor-pointer')}
                      >
                        <option value="low">Low — Minor cosmetic / typo</option>
                        <option value="medium">Medium — Functional glitch</option>
                        <option value="high">High — Key feature broken</option>
                        <option value="critical">Critical — Crash / Proctor lock</option>
                      </select>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <label htmlFor="p-url" className={labelClassName}>
                        Related Page / URL
                      </label>
                      <input
                        id="p-url"
                        placeholder="e.g. /oa/amazon-sde-oa"
                        value={pageUrl}
                        onChange={(e) => setPageUrlOverride(e.target.value)}
                        className={cn(fieldClassName, 'font-mono text-xs')}
                      />
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="p-desc" className={labelClassName}>
                      Detailed Explanation *
                    </label>
                    <span className="text-[10px] font-mono tabular-nums text-muted-foreground">
                      {description.length}/1000
                    </span>
                  </div>
                  <textarea
                    id="p-desc"
                    required
                    rows={5}
                    maxLength={1000}
                    placeholder={
                      type === 'bug'
                        ? '1. What were you doing?\n2. What was expected?\n3. What actually happened? (Paste error code or submission ID)'
                        : 'Describe your idea, what problem it solves, or what you want to see in BigO...'
                    }
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full p-3 rounded-md bg-surface-sunken/40 border border-border text-xs sm:text-sm text-foreground placeholder:text-muted-foreground/65 outline-none focus:border-emerald-500/70 transition-colors resize-none"
                  />
                </div>

                <div className="pt-3 border-t border-border flex justify-end">
                  <button
                    type="submit"
                    disabled={loading || remainingToday === 0}
                    className={cn(
                      'h-9 px-5 rounded-md text-xs font-semibold text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer inline-flex items-center gap-1.5',
                      type === 'bug'
                        ? 'bg-rose-600 hover:bg-rose-500'
                        : 'bg-emerald-600 hover:bg-emerald-500'
                    )}
                  >
                    {loading ? (
                      <>
                        <Loader2 className="size-3.5 animate-spin" />
                        <span>Submitting...</span>
                      </>
                    ) : (
                      <>
                        <span>Submit {type === 'bug' ? 'Bug Report' : 'Feedback'}</span>
                        <ArrowUpRight className="size-3.5" />
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </section>

        {/* Right Editorial Rail (4 cols) */}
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
