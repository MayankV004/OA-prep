'use client';

import * as React from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpRight,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  X,
} from 'lucide-react';

import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { BigOIcon } from '@/components/ui/big-o-logo';
import { SidebarNav } from './SidebarNav';
import { UserMenu } from './UserMenu';
import { useSidebar } from './use-sidebar';
import { useSubscription } from '@/hooks/useSubscription';
import { type NavSection } from './nav';

const EXPANDED = 248;
const COLLAPSED = 64;

function Brand({
  collapsed,
  href,
  isAdminConsole,
}: {
  collapsed: boolean;
  href: string;
  isAdminConsole: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        'flex items-center gap-2.5 rounded-lg outline-none group min-w-0',
        'focus-visible:ring-2 focus-visible:ring-emerald-500/50',
        collapsed && 'justify-center'
      )}
      aria-label={isAdminConsole ? 'BigO Admin Dashboard' : 'BigO home'}
    >
      <BigOIcon className="size-7.5 shrink-0 rounded-lg shadow-none" />
      <span
        className={cn(
          'flex min-w-0 flex-col transition-opacity duration-200 ease-out-quart',
          collapsed && 'w-0 opacity-0 overflow-hidden'
        )}
      >
        <span className="truncate font-display text-[17px] leading-none font-black tracking-tight text-foreground">
          Big<span className="text-emerald-600 dark:text-emerald-400">O</span>
        </span>
        {isAdminConsole && (
          <span className="mt-0.5 truncate font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-emerald-600 dark:text-emerald-400">
            Admin Dashboard
          </span>
        )}
      </span>
    </Link>
  );
}

function CollapseButton({
  collapsed,
  onToggle,
}: {
  collapsed: boolean;
  onToggle: () => void;
}) {
  const button = (
    <button
      type="button"
      onClick={onToggle}
      aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      aria-expanded={!collapsed}
      className={cn(
        'press grid size-7 shrink-0 place-items-center rounded-md outline-none cursor-pointer',
        'text-muted-foreground hover:bg-surface-sunken hover:text-foreground transition-colors',
        'focus-visible:ring-2 focus-visible:ring-emerald-500/50'
      )}
    >
      {collapsed ? (
        <PanelLeftOpen className="size-4" />
      ) : (
        <PanelLeftClose className="size-4" />
      )}
    </button>
  );

  return (
    <Tooltip>
      <TooltipTrigger render={button} />
      <TooltipContent side={collapsed ? 'right' : 'bottom'} sideOffset={6}>
        {collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      </TooltipContent>
    </Tooltip>
  );
}

function SearchTrigger({
  collapsed,
  onOpen,
}: {
  collapsed: boolean;
  onOpen: () => void;
}) {
  const trigger = (
    <button
      type="button"
      onClick={onOpen}
      aria-label="Search"
      className={cn(
        'press group flex h-9 w-full items-center rounded-md px-2.5 text-sm outline-none transition-colors cursor-pointer',
        'border border-border bg-surface-sunken/40 text-muted-foreground',
        'hover:border-emerald-500/40 hover:bg-surface-sunken/80 hover:text-foreground',
        'focus-visible:ring-2 focus-visible:ring-emerald-500/50',
        collapsed && 'justify-center px-0'
      )}
    >
      <Search className="size-3.5 shrink-0 transition-colors" aria-hidden />
      {!collapsed ? (
        <>
          <span className="ml-2 flex-1 text-left text-xs font-medium">Search</span>
          <kbd className="inline-flex h-5 items-center font-mono text-[10px] text-muted-foreground/80">
            ⌘K
          </kbd>
        </>
      ) : null}
    </button>
  );

  if (!collapsed) return trigger;

  return (
    <Tooltip>
      <TooltipTrigger render={trigger} />
      <TooltipContent side="right" sideOffset={8}>
        Search — ⌘K
      </TooltipContent>
    </Tooltip>
  );
}

function UpgradeLink({ collapsed, isAdminConsole }: { collapsed: boolean; isAdminConsole: boolean }) {
  const { isPro } = useSubscription();
  if (isPro || collapsed || isAdminConsole) return null;

  return (
    <Link
      href="/pricing"
      className="group flex items-center justify-between px-2.5 py-2 text-xs font-medium text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 border-t border-border/70 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50 rounded-sm"
    >
      <span>Upgrade to Pro</span>
      <ArrowUpRight className="size-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
    </Link>
  );
}

function SidebarBody({
  sections,
  collapsed,
  isAdmin,
  homeHref,
  onNavigate,
  onSearch,
  onToggleCollapse,
  onCloseMobile,
  idPrefix,
}: {
  sections: NavSection[];
  collapsed: boolean;
  isAdmin: boolean;
  homeHref: string;
  onNavigate?: () => void;
  onSearch: () => void;
  onToggleCollapse?: () => void;
  onCloseMobile?: () => void;
  idPrefix: string;
}) {
  const isAdminConsole = homeHref === '/admin' || idPrefix.startsWith('admin');

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Header row aligned with Topbar h-14 hairline */}
      <div
        className={cn(
          'flex h-14 shrink-0 items-center border-b border-border/70 px-3',
          collapsed ? 'justify-center' : 'justify-between gap-2'
        )}
      >
        <Brand collapsed={collapsed} href={homeHref} isAdminConsole={isAdminConsole} />

        {!collapsed && onToggleCollapse ? (
          <CollapseButton collapsed={false} onToggle={onToggleCollapse} />
        ) : null}

        {onCloseMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation"
            className="press grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-surface-sunken hover:text-foreground outline-none cursor-pointer"
          >
            <X className="size-4" />
          </button>
        ) : null}
      </div>

      {/* Controls */}
      <div className="flex flex-col gap-2 px-3 pt-3 pb-2">
        {collapsed && onToggleCollapse ? (
          <div className="flex justify-center">
            <CollapseButton collapsed={true} onToggle={onToggleCollapse} />
          </div>
        ) : null}
        <SearchTrigger collapsed={collapsed} onOpen={onSearch} />
      </div>

      {/* Scrollable navigation index */}
      <div className="min-h-0 flex-1 overflow-y-auto px-2 py-2">
        <SidebarNav
          sections={sections}
          collapsed={collapsed}
          onNavigate={onNavigate}
          idPrefix={idPrefix}
        />
      </div>

      {/* Footer: quiet Pro link + User menu */}
      <div className="shrink-0 px-2 pb-2">
        <UpgradeLink collapsed={collapsed} isAdminConsole={isAdminConsole} />
        <div
          className={cn(
            'pt-2 border-t border-border/70',
            collapsed && 'flex justify-center'
          )}
        >
          <UserMenu collapsed={collapsed} isAdmin={isAdmin} side="top" />
        </div>
      </div>
    </div>
  );
}

/**
 * Architectural hairline rail (desktop) plus swipeable mobile drawer.
 * Separated from the workspace purely by `border-r border-border`.
 */
function Sidebar({
  sections,
  isAdmin = false,
  homeHref = '/',
  onSearch,
  idPrefix = 'nav',
}: {
  sections: NavSection[];
  isAdmin?: boolean;
  homeHref?: string;
  onSearch: () => void;
  idPrefix?: string;
}) {
  const { collapsed, toggleCollapsed, mobileOpen, setMobileOpen, ready } = useSidebar();

  return (
    <>
      {/* ── Desktop rail ────────────────────────────────────────── */}
      <aside
        style={{ width: collapsed ? COLLAPSED : EXPANDED }}
        className={cn(
          'fixed inset-y-0 left-0 z-30 hidden border-r border-border bg-background md:block',
          ready && 'transition-[width] duration-250 ease-out-quart'
        )}
      >
        <SidebarBody
          sections={sections}
          collapsed={collapsed}
          isAdmin={isAdmin}
          homeHref={homeHref}
          onSearch={onSearch}
          onToggleCollapse={toggleCollapsed}
          idPrefix={idPrefix}
        />
      </aside>

      {/* ── Mobile drawer ───────────────────────────────────────── */}
      <AnimatePresence>
        {mobileOpen ? (
          <div className="fixed inset-0 z-50 md:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setMobileOpen(false)}
              className="absolute inset-0 bg-background/70 backdrop-blur-[2px]"
              aria-hidden
            />

            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Navigation"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 420, damping: 38 }}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={{ left: 0.4, right: 0 }}
              onDragEnd={(_, info) => {
                if (info.offset.x < -70 || info.velocity.x < -450) {
                  setMobileOpen(false);
                }
              }}
              className="absolute inset-y-0 left-0 w-[min(17.5rem,85vw)] border-r border-border bg-background"
            >
              <SidebarBody
                sections={sections}
                collapsed={false}
                isAdmin={isAdmin}
                homeHref={homeHref}
                onNavigate={() => setMobileOpen(false)}
                onSearch={() => {
                  setMobileOpen(false);
                  onSearch();
                }}
                onCloseMobile={() => setMobileOpen(false)}
                idPrefix={`${idPrefix}-mobile`}
              />
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>
    </>
  );
}

export { Sidebar, EXPANDED as SIDEBAR_WIDTH, COLLAPSED as SIDEBAR_COLLAPSED_WIDTH };
