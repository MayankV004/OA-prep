'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ChevronsUpDown,
  Download,
  LogOut,
  Shield,
  User,
  MessageSquare,
  HelpCircle,
  CreditCard,
} from 'lucide-react';
import { FeedbackModal } from '@/components/feedback/FeedbackModal';
import { useSubscription } from '@/hooks/useSubscription';

import { cn } from '@/lib/utils';
import { authClient } from '@/lib/auth-client';
import { useQueryClient } from '@tanstack/react-query';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

function isGoogleAccountImage(url?: string | null): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim().toLowerCase();
  return (
    trimmed.includes('googleusercontent.com') ||
    trimmed.includes('google.com') ||
    trimmed.includes('ggpht.com')
  );
}

function initialsOf(name?: string | null, email?: string | null): string {
  const source = name?.trim() || email?.split('@')[0] || '';
  if (!source) return 'OA';
  const parts = source.split(/[\s._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export interface UserMenuProps {
  collapsed?: boolean;
  isAdmin?: boolean;
  side?: 'top' | 'bottom';
}

const ITEM_CLS =
  'group flex items-center justify-between w-full px-3 py-2 rounded-lg text-[13px] font-medium text-foreground hover:bg-surface-sunken cursor-pointer transition-colors outline-none';

export function UserMenu({
  collapsed = false,
  isAdmin = false,
  side = 'bottom',
}: UserMenuProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: session } = authClient.useSession();
  const { isPro, cancelSubscription, isCancelingSubscription } = useSubscription();

  const [imgError, setImgError] = React.useState(false);
  const [feedbackOpen, setFeedbackOpen] = React.useState(false);

  const user = session?.user;
  const name = user?.name || user?.email || 'Candidate';
  const email = user?.email ?? '';

  const hasGoogleImage = Boolean(user?.image && isGoogleAccountImage(user.image) && !imgError);
  const initials = initialsOf(user?.name, user?.email);

  const handleSignOut = async () => {
    queryClient.clear();
    await authClient.signOut();
    router.push('/sign-in');
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label="Candidate account menu"
          className={cn(
            'group relative flex items-center gap-2.5 rounded-full p-1 text-left outline-none transition-colors cursor-pointer',
            'focus-visible:ring-2 focus-visible:ring-emerald-500/50',
            collapsed ? 'size-9 justify-center hover:bg-surface-sunken' : 'w-full rounded-lg px-2.5 py-1.5 hover:bg-white/10 dark:hover:bg-surface-sunken'
          )}
        >
          {hasGoogleImage ? (
            <img
              src={user!.image!}
              alt={name}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="size-7.5 shrink-0 rounded-full object-cover ring-1 ring-border"
            />
          ) : (
            <span
              aria-hidden
              className="grid size-7.5 shrink-0 place-items-center rounded-full bg-emerald-600 text-[11px] font-mono font-bold tracking-tight text-white select-none"
            >
              {initials}
            </span>
          )}

          {!collapsed && (
            <>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 truncate text-xs font-semibold text-white dark:text-foreground">
                  <span className="truncate">{name}</span>
                  {isPro && (
                    <span className="text-[10px] font-mono text-emerald-300 dark:text-emerald-400">
                      Pro
                    </span>
                  )}
                </span>
                {email && (
                  <span className="block truncate text-[11px] text-white/70 dark:text-muted-foreground font-mono">
                    {email}
                  </span>
                )}
              </span>
              <ChevronsUpDown className="size-3.5 shrink-0 text-white/70 dark:text-muted-foreground" aria-hidden />
            </>
          )}
        </DropdownMenuTrigger>

        <DropdownMenuContent
          align={side === 'bottom' ? 'end' : 'start'}
          side={side}
          sideOffset={10}
          className="w-64 p-0 rounded-xl bg-card border border-border shadow-lg text-foreground z-50 overflow-hidden"
        >
          {/* Identity header */}
          <div className="px-4 py-3.5 border-b border-border/70 flex items-center gap-3">
            {hasGoogleImage ? (
              <img
                src={user!.image!}
                alt={name}
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="size-8 shrink-0 rounded-full object-cover ring-1 ring-border"
              />
            ) : (
              <span
                aria-hidden
                className="grid size-8 shrink-0 place-items-center rounded-full bg-emerald-600 text-[11px] font-mono font-bold tracking-tight text-white select-none"
              >
                {initials}
              </span>
            )}

            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-sm font-semibold text-foreground">
                  {name}
                </span>
                <span
                  className={cn(
                    'text-[10px] font-mono font-semibold shrink-0',
                    isPro
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-muted-foreground'
                  )}
                >
                  {isPro ? 'Pro' : 'Free'}
                </span>
              </div>
              {email && (
                <p className="truncate text-[11px] text-muted-foreground font-mono">
                  {email}
                </p>
              )}
            </div>
          </div>

          {/* Account */}
          <div className="p-1.5 space-y-0.5">
            <DropdownMenuItem render={<Link href="/profile" />} className={ITEM_CLS}>
              <span className="flex items-center gap-2.5">
                <User className="size-3.5 text-muted-foreground group-hover:text-foreground transition-colors" />
                <span>Profile</span>
              </span>
            </DropdownMenuItem>

            {isPro ? (
              <DropdownMenuItem
                onClick={() => {
                  if (window.confirm('Cancel your recurring Cashfree subscription? Access remains active until the current period ends.')) {
                    cancelSubscription();
                  }
                }}
                disabled={isCancelingSubscription}
                className={ITEM_CLS}
              >
                <span className="flex items-center gap-2.5">
                  <CreditCard className="size-3.5 text-muted-foreground group-hover:text-foreground transition-colors" />
                  <span>Subscription</span>
                </span>
                <span className="text-[11px] font-mono text-muted-foreground group-hover:text-destructive transition-colors">
                  {isCancelingSubscription ? 'Canceling...' : 'Cancel'}
                </span>
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem render={<Link href="/pricing" />} className={ITEM_CLS}>
                <span className="flex items-center gap-2.5 text-emerald-600 dark:text-emerald-400 font-semibold">
                  <CreditCard className="size-3.5" />
                  <span>Upgrade to Pro</span>
                </span>
              </DropdownMenuItem>
            )}
          </div>

          {/* Support & data */}
          <div className="p-1.5 border-t border-border/70 space-y-0.5">
            <DropdownMenuItem onClick={() => setFeedbackOpen(true)} className={ITEM_CLS}>
              <span className="flex items-center gap-2.5">
                <MessageSquare className="size-3.5 text-muted-foreground group-hover:text-foreground transition-colors" />
                <span>Feedback</span>
              </span>
            </DropdownMenuItem>

            <DropdownMenuItem render={<Link href="/contact" />} className={ITEM_CLS}>
              <span className="flex items-center gap-2.5">
                <HelpCircle className="size-3.5 text-muted-foreground group-hover:text-foreground transition-colors" />
                <span>Help &amp; support</span>
              </span>
            </DropdownMenuItem>

            <DropdownMenuItem render={<a href="/api/export" download />} className={ITEM_CLS}>
              <span className="flex items-center gap-2.5">
                <Download className="size-3.5 text-muted-foreground group-hover:text-foreground transition-colors" />
                <span>Export activity</span>
              </span>
              <span className="text-[10px] font-mono text-muted-foreground">JSON</span>
            </DropdownMenuItem>
          </div>

          {/* Admin */}
          {isAdmin && (
            <div className="p-1.5 border-t border-border/70 space-y-0.5">
              <div className="px-3 pt-1 pb-0.5 text-[10px] font-mono text-muted-foreground">
                Admin
              </div>
              <DropdownMenuItem render={<Link href="/admin" />} className={ITEM_CLS}>
                <span className="flex items-center gap-2.5">
                  <Shield className="size-3.5 text-muted-foreground group-hover:text-foreground transition-colors" />
                  <span>Admin panel</span>
                </span>
              </DropdownMenuItem>
              <DropdownMenuItem render={<Link href="/admin/feedback" />} className={ITEM_CLS}>
                <span className="flex items-center gap-2.5">
                  <MessageSquare className="size-3.5 text-muted-foreground group-hover:text-foreground transition-colors" />
                  <span>User feedback</span>
                </span>
              </DropdownMenuItem>
            </div>
          )}

          {/* Sign out */}
          <div className="p-1.5 border-t border-border/70">
            <DropdownMenuItem
              onClick={handleSignOut}
              className="group flex items-center gap-2.5 w-full px-3 py-2 rounded-lg text-[13px] font-medium text-muted-foreground hover:text-destructive hover:bg-destructive/10 cursor-pointer transition-colors outline-none"
            >
              <LogOut className="size-3.5 group-hover:text-destructive transition-colors" />
              <span>Sign out</span>
            </DropdownMenuItem>
          </div>
        </DropdownMenuContent>
      </DropdownMenu>

      <FeedbackModal open={feedbackOpen} onOpenChange={setFeedbackOpen} />
    </>
  );
}
