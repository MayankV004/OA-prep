'use client';

import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';
import { motion } from 'motion/react';
import { AlertTriangle, ArrowUpRight, Check, Loader2 } from 'lucide-react';
import { authClient } from '@/lib/auth-client';
import { useToast } from '@/components/ui/toast';
import { fieldClassName, labelClassName } from '@/components/ui/form-styles';
import { cn } from '@/lib/utils';
import { feedbackApi } from '@/lib/api/feedback';
import type { FeedbackSeverity, FeedbackType } from '@/types/feedback';

const emptySubscribe = () => () => {};

interface FeedbackFormProps {
  defaultType?: FeedbackType;
  layoutId?: string;
  showUrlField?: boolean;
  onCancel?: () => void;
  onDone?: () => void;
  onRemainingChange?: (remaining: number) => void;
  onTypeChange?: (type: FeedbackType) => void;
}

export function FeedbackForm({
  defaultType = 'feedback',
  layoutId = 'feedback-active-rule',
  showUrlField = false,
  onCancel,
  onDone,
  onRemainingChange,
  onTypeChange,
}: FeedbackFormProps) {
  const pathname = usePathname();
  const toast = useToast();
  const { data: session } = authClient.useSession();

  const [type, setType] = useState<FeedbackType>(defaultType);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(showUrlField ? 'dsa' : 'other');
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
          onRemainingChange?.(data.remainingToday);
        }
      })
      .catch(() => {});
  }, [onRemainingChange]);

  const handleTypeSelect = (next: FeedbackType) => {
    setType(next);
    setSubmitted(false);
    onTypeChange?.(next);
  };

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
        pageUrl: pageUrl || pathname,
      });

      setSubmitted(true);
      if (typeof data.remainingToday === 'number') {
        setRemainingToday(data.remainingToday);
        onRemainingChange?.(data.remainingToday);
      }

      toast.add(type === 'bug' ? 'Bug report submitted!' : 'Feedback submitted!', {
        description: 'Thank you for helping us make BigO better.',
        type: 'success',
      });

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
    <div>
      {/* Hairline Underline Mode Switcher */}
      <div className="flex items-center justify-between gap-4 px-6 border-b border-border">
        <div className="flex items-center gap-6">
          {(
            [
              { id: 'feedback', label: showUrlField ? 'Product Feedback' : 'Feedback' },
              { id: 'bug', label: showUrlField ? 'Technical Bug Report' : 'Bug Report' },
            ] as const
          ).map((tab) => {
            const isActive = type === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTypeSelect(tab.id)}
                className={cn(
                  'relative py-3 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer',
                  isActive
                    ? 'text-foreground font-semibold'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <span>{tab.label}</span>
                {isActive && (
                  <motion.span
                    layoutId={layoutId}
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

        {remainingToday !== null && (
          <span
            className={cn(
              'hidden sm:inline text-[10px] font-mono tabular-nums',
              remainingToday === 0 ? 'text-destructive' : 'text-muted-foreground'
            )}
          >
            {remainingToday}/5 today
          </span>
        )}
      </div>

      {submitted ? (
        <div className="p-8 text-center space-y-4">
          <div className="mx-auto size-11 rounded-full border border-emerald-500/40 bg-emerald-500/10 text-emerald-500 grid place-items-center">
            <Check className="size-5 stroke-[2.5]" />
          </div>
          <div className="space-y-1">
            <h3 className="text-lg font-display font-bold tracking-tight text-foreground">
              {type === 'bug' ? 'Report logged' : 'Feedback received'}
            </h3>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto leading-relaxed">
              {type === 'bug'
                ? 'Our engineering team has been notified with the debug telemetry.'
                : 'Your suggestion has been logged directly into our product review board.'}
            </p>
          </div>
          {remainingToday !== null && (
            <p className="text-[11px] font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
              {remainingToday} of 5 submissions remaining today
            </p>
          )}
          <div className="pt-2">
            <button
              type="button"
              onClick={onDone ?? (() => setSubmitted(false))}
              className="h-9 px-6 rounded-md text-xs font-semibold border border-border bg-card hover:bg-surface-sunken/60 text-foreground transition-colors cursor-pointer"
            >
              {onDone ? 'Done' : 'Submit another report'}
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {errorMessage && (
            <div className="p-3 text-xs font-mono rounded-md bg-destructive/10 text-destructive border border-destructive/30 flex items-center gap-2">
              <AlertTriangle className="size-3.5 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {!session?.user && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <label htmlFor={`${layoutId}-name`} className={labelClassName}>
                  Your Name
                </label>
                <input
                  id={`${layoutId}-name`}
                  placeholder="Mayank Verma"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={fieldClassName}
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor={`${layoutId}-email`} className={labelClassName}>
                  Email Address *
                </label>
                <input
                  id={`${layoutId}-email`}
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
            <label htmlFor={`${layoutId}-title`} className={labelClassName}>
              {type === 'bug' ? 'Issue Summary *' : 'Title *'}
            </label>
            <input
              id={`${layoutId}-title`}
              required
              placeholder={
                type === 'bug'
                  ? 'e.g. Code runner timed out on custom graph input'
                  : 'e.g. Add keyboard shortcut to toggle notes drawer'
              }
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={fieldClassName}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <label htmlFor={`${layoutId}-category`} className={labelClassName}>
                Category
              </label>
              <select
                id={`${layoutId}-category`}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className={cn(fieldClassName, 'cursor-pointer')}
              >
                <option value="dsa">DSA Patterns &amp; Practice</option>
                <option value="oa">Company OA Mock Simulator</option>
                <option value="cs_core">CS Core Subjects &amp; Interview</option>
                <option value="cp">Competitive Programming</option>
                <option value="profile">Profile &amp; Progress</option>
                <option value="auth">Account &amp; Billing</option>
                <option value="ui">UI &amp; Visual Polish</option>
                <option value="other">Other / General</option>
              </select>
            </div>

            {type === 'bug' ? (
              <div className="space-y-1.5">
                <label htmlFor={`${layoutId}-severity`} className={labelClassName}>
                  Severity
                </label>
                <select
                  id={`${layoutId}-severity`}
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value as FeedbackSeverity)}
                  className={cn(fieldClassName, 'cursor-pointer')}
                >
                  <option value="low">Low — Minor cosmetic / typo</option>
                  <option value="medium">Medium — Functional glitch</option>
                  <option value="high">High — Feature blocked</option>
                  <option value="critical">Critical — Crash / Data issue</option>
                </select>
              </div>
            ) : showUrlField ? (
              <div className="space-y-1.5">
                <label htmlFor={`${layoutId}-url`} className={labelClassName}>
                  Related Page / URL
                </label>
                <input
                  id={`${layoutId}-url`}
                  placeholder="e.g. /oa/amazon-sde-oa"
                  value={pageUrl}
                  onChange={(e) => setPageUrlOverride(e.target.value)}
                  className={cn(fieldClassName, 'font-mono text-xs')}
                />
              </div>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor={`${layoutId}-desc`} className={labelClassName}>
                Detailed Description *
              </label>
              <span className="text-[10px] font-mono tabular-nums text-muted-foreground">
                {description.length}/1000
              </span>
            </div>
            <textarea
              id={`${layoutId}-desc`}
              required
              rows={showUrlField ? 5 : 4}
              maxLength={1000}
              placeholder={
                type === 'bug'
                  ? 'Steps to reproduce, browser version, or expected outcome...'
                  : 'Share your thoughts, suggestions, or features you want to see...'
              }
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-3 rounded-md bg-surface-sunken/40 border border-border text-xs text-foreground placeholder:text-muted-foreground/65 outline-none focus:border-emerald-500/70 transition-colors resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                disabled={loading}
                className="h-9 px-4 rounded-md border border-border text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-surface-sunken/50 transition-colors cursor-pointer"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={loading || remainingToday === 0}
              className={cn(
                'h-9 px-4 rounded-md text-xs font-semibold text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer inline-flex items-center gap-1.5',
                type === 'bug' ? 'bg-rose-600 hover:bg-rose-500' : 'bg-emerald-600 hover:bg-emerald-500'
              )}
            >
              {loading ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Submitting...</span>
                </>
              ) : (
                <>
                  <span>Submit {type === 'bug' ? 'Report' : 'Feedback'}</span>
                  <ArrowUpRight className="size-3.5" />
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
