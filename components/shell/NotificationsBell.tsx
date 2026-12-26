'use client';

import * as React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Bell, Calendar, Check, CheckCheck, MessageSquare, RotateCcw, Target } from 'lucide-react';
import { apiFetch } from '@/lib/api/client';
import { cn } from '@/lib/utils';

interface NotificationItem {
  id: string;
  kind: 'review' | 'contest' | 'feedback' | 'milestone';
  title: string;
  detail: string;
  href: string;
  timestamp: string;
}

interface NotificationsResponse {
  count: number;
  items: NotificationItem[];
}

const ICONS = {
  review: RotateCcw,
  contest: Calendar,
  feedback: MessageSquare,
  milestone: Target,
};

const READ_STORAGE_KEY = 'bigo:notifications:read';

function itemReadKey(item: NotificationItem): string {
  // Include detail/timestamp so updated review counts or new admin notes resurface as unread
  return `${item.id}:${item.timestamp}:${item.detail.slice(0, 40)}`;
}

function loadReadKeys(): Set<string> {
  try {
    const raw = window.localStorage.getItem(READ_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((v): v is string => typeof v === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

function saveReadKeys(keys: Set<string>) {
  try {
    // Cap stored keys so localStorage stays compact
    const trimmed = [...keys].slice(-200);
    window.localStorage.setItem(READ_STORAGE_KEY, JSON.stringify(trimmed));
  } catch {}
}

export function NotificationsBell() {
  const [open, setOpen] = React.useState(false);
  const [filter, setFilter] = React.useState<'unread' | 'all'>('all');
  const [localRead, setLocalRead] = React.useState<Set<string> | null>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);

  const storedReadRaw = React.useSyncExternalStore(
    (onChange) => {
      window.addEventListener('storage', onChange);
      return () => window.removeEventListener('storage', onChange);
    },
    () => window.localStorage.getItem(READ_STORAGE_KEY) ?? '[]',
    () => '[]'
  );

  const readKeys = React.useMemo(() => {
    if (localRead) return localRead;
    try {
      const parsed = JSON.parse(storedReadRaw);
      return Array.isArray(parsed) ? new Set(parsed.filter((v): v is string => typeof v === 'string')) : new Set<string>();
    } catch {
      return new Set<string>();
    }
  }, [localRead, storedReadRaw]);

  const { data } = useQuery({
    queryKey: ['notifications'],
    queryFn: () =>
      apiFetch<NotificationsResponse>('/api/notifications', {
        redirectOn401: false,
      }),
    staleTime: 60 * 1000,
    retry: false,
  });

  React.useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const items = React.useMemo(() => data?.items ?? [], [data?.items]);
  const unreadItems = React.useMemo(
    () => items.filter((item) => !readKeys.has(itemReadKey(item))),
    [items, readKeys]
  );
  const unreadCount = unreadItems.length;
  const visibleItems = filter === 'unread' ? unreadItems : items;

  const markAsRead = (item: NotificationItem) => {
    const next = new Set(loadReadKeys());
    for (const k of readKeys) next.add(k);
    next.add(itemReadKey(item));
    saveReadKeys(next);
    setLocalRead(next);
  };

  const markAllRead = () => {
    if (items.length === 0) return;
    const next = new Set(loadReadKeys());
    for (const k of readKeys) next.add(k);
    for (const item of items) next.add(itemReadKey(item));
    saveReadKeys(next);
    setLocalRead(next);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
        aria-expanded={open}
        className="press relative grid size-9 shrink-0 place-items-center rounded-lg border border-transparent text-text-secondary transition-colors hover:bg-muted hover:text-foreground cursor-pointer outline-none"
      >
        <Bell className="size-4" />
        {unreadCount > 0 && (
          <span className="absolute right-1.5 top-1.5 grid size-4 place-items-center rounded-full bg-emerald-500 font-mono text-[9px] font-bold text-black tabular-nums">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="region"
          aria-label="Notifications"
          className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl border border-border bg-popover shadow-e4 overflow-hidden z-50"
        >
          <div className="px-4 py-3 border-b border-border flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="font-display text-xs font-bold text-foreground tracking-tight">
                Inbox
              </span>
              <div className="inline-flex items-center rounded border border-border p-0.5 text-[10px] font-mono">
                {(['all', 'unread'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setFilter(mode)}
                    className={cn(
                      'px-1.5 py-0.5 rounded transition-colors cursor-pointer capitalize',
                      filter === mode
                        ? 'bg-muted text-foreground font-semibold'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {mode}
                    {mode === 'unread' && unreadCount > 0 ? ` (${unreadCount})` : ''}
                  </button>
                ))}
              </div>
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="inline-flex items-center gap-1 text-[10px] font-mono text-emerald-600 dark:text-emerald-400 hover:underline underline-offset-2 cursor-pointer shrink-0"
              >
                <CheckCheck className="size-3" />
                <span>Mark all read</span>
              </button>
            )}
          </div>

          {visibleItems.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-muted-foreground">
              {filter === 'unread' ? 'No unread notifications.' : "You're all caught up."}
            </div>
          ) : (
            <div className="divide-y divide-border/70 max-h-80 overflow-y-auto">
              {visibleItems.map((item) => {
                const Icon = ICONS[item.kind] ?? Bell;
                const isRead = readKeys.has(itemReadKey(item));
                return (
                  <div
                    key={item.id}
                    className={cn(
                      'group flex items-start gap-3 px-4 py-3 transition-colors hover:bg-surface-sunken/60',
                      isRead && 'opacity-60'
                    )}
                  >
                    <Link
                      href={item.href}
                      onClick={() => {
                        markAsRead(item);
                        setOpen(false);
                      }}
                      className="flex items-start gap-3 min-w-0 flex-1"
                    >
                      <span
                        className={cn(
                          'mt-0.5 grid size-7 shrink-0 place-items-center rounded-md border border-border bg-surface-sunken/40',
                          item.kind === 'review' && 'text-emerald-600 dark:text-emerald-400',
                          item.kind === 'contest' && 'text-amber-600 dark:text-amber-400',
                          item.kind === 'feedback' && 'text-foreground'
                        )}
                      >
                        <Icon className="size-3.5" />
                      </span>
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <p className="text-xs font-semibold text-foreground truncate flex items-center gap-1.5">
                          {!isRead && (
                            <span
                              aria-label="Unread"
                              className="size-1.5 rounded-full bg-emerald-500 shrink-0"
                            />
                          )}
                          <span className="truncate">{item.title}</span>
                        </p>
                        <p className="text-[11px] text-muted-foreground line-clamp-2">
                          {item.detail}
                        </p>
                      </div>
                    </Link>

                    {!isRead && (
                      <button
                        type="button"
                        onClick={() => markAsRead(item)}
                        title="Mark as read"
                        aria-label={`Mark "${item.title}" as read`}
                        className="mt-1 grid size-6 shrink-0 place-items-center rounded text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-muted transition-colors cursor-pointer"
                      >
                        <Check className="size-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <div className="px-4 py-2 border-t border-border bg-surface-sunken/30 flex items-center justify-between text-[11px]">
            <Link
              href="/review"
              onClick={() => setOpen(false)}
              className="font-medium text-emerald-600 dark:text-emerald-400 hover:underline underline-offset-2"
            >
              Open daily review
            </Link>
            <Link
              href="/cp/contests"
              onClick={() => setOpen(false)}
              className="text-muted-foreground hover:text-foreground"
            >
              Contests
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
