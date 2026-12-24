'use client';

import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { FeedbackForm } from './FeedbackForm';
import type { FeedbackType } from '@/types/feedback';

interface FeedbackModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultType?: FeedbackType;
}

export function FeedbackModal({
  open,
  onOpenChange,
  defaultType = 'feedback',
}: FeedbackModalProps) {
  const [activeType, setActiveType] = useState<FeedbackType>(defaultType);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg p-0 gap-0 overflow-hidden">
        <DialogHeader className="px-6 py-4 border-b border-border space-y-1 text-left">
          <DialogTitle className="text-base font-display font-bold tracking-tight text-foreground">
            {activeType === 'bug' ? 'Report an Issue' : 'Share Feedback'}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Send a feature suggestion or report a bug with automatic page context.
          </DialogDescription>
        </DialogHeader>

        <FeedbackForm
          key={open ? `open-${defaultType}` : 'closed'}
          defaultType={defaultType}
          layoutId="feedback-modal-active-rule"
          onTypeChange={setActiveType}
          onCancel={() => onOpenChange(false)}
          onDone={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
