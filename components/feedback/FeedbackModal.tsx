'use client';

import React, { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { motion } from 'motion/react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { useToast } from '@/components/ui/toast';
import { authClient } from '@/lib/auth-client';
import { cn } from '@/lib/utils';
import { FeedbackType, FeedbackSeverity } from '@/types/feedback';
import { feedbackApi } from '@/lib/api/feedback';
import { AlertTriangle, ArrowUpRight, Check, Loader2 } from 'lucide-react';

interface FeedbackModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultType?: FeedbackType;
}

const fieldClassName =
  'w-full h-9 px-3 rounded-md bg-surface-sunken/40 border border-border text-xs text-foreground placeholder:text-muted-foreground/65 outline-none focus:border-emerald-500/70 transition-colors';

const labelClassName =
  'text-[11px] font-mono uppercase tracking-wider text-muted-foreground block';

export function FeedbackModal({
  open,
  onOpenChange,
  defaultType = 'feedback',
}: FeedbackModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg p-0 gap-0 overflow-hidden">
        <FeedbackModalBody
          key={open ? `open-${defaultType}` : 'closed'}
          open={open}
          onOpenChange={onOpenChange}
          defaultType={defaultType}
        />
      </DialogContent>
    </Dialog>
  );
}

function FeedbackModalBody({
  open,
  onOpenChange,
  defaultType = 'feedback',
}: FeedbackModalProps) {
  const pathname = usePathname();
  const toast = useToast();
  const { data: session } = authClient.useSession();

  const [type, setType] = useState<FeedbackType>(defaultType);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('other');
  const [severity, setSeverity] = useState<FeedbackSeverity>('medium');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');

  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [remainingToday, setRemainingToday] = useState<number | null>(null);

  useEffect(() => {
    if (!open) return;

    feedbackApi
      .getStatus()
      .then((data) => {
        if (data && typeof data.remainingToday === 'number') {
          setRemainingToday(data.remainingToday);
        }
      })
      .catch(() => {});
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage('');

    try {
      const pageUrl = typeof window !== 'undefined' ? window.location.href : pathname;
      const data = await feedbackApi.submit({
        type,
        title,
        description,
        category,
        severity: type === 'bug' ? severity : undefined,
        email: email || session?.user?.email,
        name: name || session?.user?.name,
        pageUrl,
      });

      setSubmitted(true);
      if (typeof data.remainingToday === 'number') {
        setRemainingToday(data.remainingToday);
      }

      toast.add(
        type === 'bug' ? 'Bug report submitted!' : 'Feedback submitted!',
        {
          description: 'Thank you for helping us make BigO better.',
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

  if (submitted) {
    return (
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
            onClick={() => onOpenChange(false)}
            className="h-9 px-6 rounded-md text-xs font-semibold border border-border bg-card hover:bg-surface-sunken/60 text-foreground transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      <DialogHeader className="px-6 py-4 border-b border-border space-y-1 text-left">
        <div className="flex items-center gap-3 pr-2">
          <DialogTitle className="text-base font-display font-bold tracking-tight text-foreground">
            {type === 'bug' ? 'Report an Issue' : 'Share Feedback'}
          </DialogTitle>
          {remainingToday !== null && (
            <span
              className={cn(
                'text-[10px] font-mono tabular-nums',
                remainingToday === 0 ? 'text-destructive' : 'text-muted-foreground'
              )}
            >
              {remainingToday}/5 today
            </span>
          )}
        </div>
        <DialogDescription className="text-xs text-muted-foreground">
          Send a feature suggestion or report a bug with automatic page context.
        </DialogDescription>
      </DialogHeader>

      {/* Hairline Underline Mode Switcher */}
      <div className="flex items-center gap-6 px-6 border-b border-border">
        {(
          [
            { id: 'feedback', label: 'Feedback' },
            { id: 'bug', label: 'Bug Report' },
          ] as const
        ).map((tab) => {
          const isActive = type === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setType(tab.id)}
              className={cn(
                'relative py-3 text-xs font-medium transition-colors cursor-pointer',
                isActive ? 'text-foreground font-semibold' : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <span>{tab.label}</span>
              {isActive && (
                <motion.span
                  layoutId="feedback-modal-active-rule"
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
              <label htmlFor="fb-name" className={labelClassName}>
                Your Name
              </label>
              <input
                id="fb-name"
                placeholder="Mayank Verma"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={fieldClassName}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="fb-email" className={labelClassName}>
                Email Address *
              </label>
              <input
                id="fb-email"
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
          <label htmlFor="fb-title" className={labelClassName}>
            {type === 'bug' ? 'Issue Summary *' : 'Title *'}
          </label>
          <input
            id="fb-title"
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
            <label htmlFor="fb-category" className={labelClassName}>
              Category
            </label>
            <select
              id="fb-category"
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

          {type === 'bug' && (
            <div className="space-y-1.5">
              <label htmlFor="fb-severity" className={labelClassName}>
                Severity
              </label>
              <select
                id="fb-severity"
                value={severity}
                onChange={(e) =>
                  setSeverity(e.target.value as 'low' | 'medium' | 'high' | 'critical')
                }
                className={cn(fieldClassName, 'cursor-pointer')}
              >
                <option value="low">Low — Minor cosmetic / typo</option>
                <option value="medium">Medium — Functional glitch</option>
                <option value="high">High — Feature blocked</option>
                <option value="critical">Critical — Crash / Data issue</option>
              </select>
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="fb-desc" className={labelClassName}>
              Detailed Description *
            </label>
            <span className="text-[10px] font-mono tabular-nums text-muted-foreground">
              {description.length}/1000
            </span>
          </div>
          <textarea
            id="fb-desc"
            required
            rows={4}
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
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            disabled={loading}
            className="h-9 px-4 rounded-md border border-border text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-surface-sunken/50 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading || remainingToday === 0}
            className={cn(
              'h-9 px-4 rounded-md text-xs font-semibold text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer inline-flex items-center gap-1.5',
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
                <span>Submit {type === 'bug' ? 'Report' : 'Feedback'}</span>
                <ArrowUpRight className="size-3.5" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
