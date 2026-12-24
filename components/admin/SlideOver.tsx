'use client';

import * as React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';

import { cn } from '@/lib/utils';

/**
 * Hairline right-hand drawer for create/edit forms across admin views.
 */
function SlideOver({
  open,
  onOpenChange,
  title,
  description,
  footer,
  children,
  width = 'md',
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
  width?: 'md' | 'lg' | 'xl';
}) {
  React.useEffect(() => {
    if (!open) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onOpenChange(false);
    };
    window.addEventListener('keydown', onKeyDown);

    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previous;
    };
  }, [onOpenChange, open]);

  const widthClass = {
    md: 'sm:max-w-md',
    lg: 'sm:max-w-lg',
    xl: 'sm:max-w-2xl',
  }[width];

  return (
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-50">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => onOpenChange(false)}
            className="absolute inset-0 bg-black/65 backdrop-blur-xs"
            aria-hidden
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 420, damping: 40 }}
            className={cn(
              'absolute inset-y-0 right-0 flex w-full flex-col bg-card border-l border-border shadow-e4',
              widthClass
            )}
          >
            <div className="flex items-start justify-between gap-3 px-6 py-4 border-b border-border">
              <div className="min-w-0 flex-1 space-y-0.5">
                <h2 className="font-display text-base font-bold tracking-tight text-foreground">
                  {title}
                </h2>
                {description ? (
                  <p className="text-xs text-muted-foreground leading-relaxed">{description}</p>
                ) : null}
              </div>

              <button
                type="button"
                onClick={() => onOpenChange(false)}
                aria-label="Close panel"
                className="size-8 shrink-0 rounded-md border border-border hover:bg-surface-sunken text-muted-foreground hover:text-foreground inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">{children}</div>

            {footer ? (
              <div className="flex items-center justify-end gap-2 border-t border-border bg-surface-sunken/25 px-6 py-4">
                {footer}
              </div>
            ) : null}
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}

export { SlideOver };
