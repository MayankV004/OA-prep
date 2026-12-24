'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { apiFetch } from '@/lib/api/client';
import { cn } from '@/lib/utils';

interface PublicSettings {
  announcementEnabled?: boolean;
  announcementTone?: 'info' | 'warning' | 'success';
  announcementMessage?: string;
}

export function AnnouncementBanner() {
  const [dismissed, setDismissed] = useState(false);

  const { data } = useQuery({
    queryKey: ['settings', 'public'],
    queryFn: () => apiFetch<PublicSettings>('/api/settings/public'),
    staleTime: 60 * 1000,
  });

  if (!data?.announcementEnabled || !data.announcementMessage?.trim() || dismissed) {
    return null;
  }

  return (
    <div
      role="status"
      className={cn(
        'flex items-center justify-between gap-3 px-4 py-2 text-xs border-b',
        data.announcementTone === 'warning'
          ? 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
          : data.announcementTone === 'success'
            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
            : 'border-border bg-surface-sunken/70 text-foreground'
      )}
    >
      <span className="truncate font-medium">{data.announcementMessage}</span>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Dismiss announcement"
        className="shrink-0 opacity-70 hover:opacity-100 cursor-pointer"
      >
        <X className="size-3.5" />
      </button>
    </div>
  );
}
