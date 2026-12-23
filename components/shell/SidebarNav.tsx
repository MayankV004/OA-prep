'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'motion/react';

import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useQueryClient } from '@tanstack/react-query';
import { dashboardQueries } from '@/lib/queries/dashboard';
import { cheatsheetQueries } from '@/lib/queries/cheatsheets';
import { groupQueries } from '@/lib/queries/content';
import { cpQueries } from '@/lib/queries/cp';
import { pricingQueries } from '@/lib/queries/pricing';
import { oaQueries } from '@/lib/queries/oa';
import { isNavItemActive, type NavItem, type NavSection } from './nav';

/**
 * Navigation list. The active route is marked with a 2px sliding emerald left
 * bar (`layoutId`), so moving between pages glides smoothly along the rail.
 */
function SidebarNav({
  sections,
  collapsed,
  onNavigate,
  idPrefix = 'nav',
}: {
  sections: NavSection[];
  collapsed: boolean;
  onNavigate?: () => void;
  idPrefix?: string;
}) {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-5" aria-label="Main">
      {sections.map((section, idx) => (
        <div key={section.label} className="flex flex-col gap-1">
          {collapsed ? (
            idx > 0 ? (
              <div className="mx-auto my-1 h-px w-6 bg-border" aria-hidden />
            ) : null
          ) : (
            <p className="px-2.5 pb-0.5 text-[11px] font-mono text-muted-foreground/80">
              {section.label}
            </p>
          )}

          <ul className="flex flex-col gap-0.5">
            {section.items.map((item) => (
              <li key={item.href}>
                <SidebarNavLink
                  item={item}
                  active={isNavItemActive(pathname, item)}
                  collapsed={collapsed}
                  onNavigate={onNavigate}
                  layoutId={`${idPrefix}-active`}
                />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function SidebarNavLink({
  item,
  active,
  collapsed,
  onNavigate,
  layoutId,
}: {
  item: NavItem;
  active: boolean;
  collapsed: boolean;
  onNavigate?: () => void;
  layoutId: string;
}) {
  const Icon = item.icon;
  const queryClient = useQueryClient();

  const handleMouseEnter = () => {
    const href = item.href;
    try {
      if (href === '/dashboard') {
        queryClient.prefetchQuery(dashboardQueries.stats('me'));
      } else if (href === '/subjects' || href === '/interview') {
        queryClient.prefetchQuery(groupQueries.byKind('subject'));
      } else if (href === '/cheatsheets') {
        queryClient.prefetchQuery(cheatsheetQueries.all());
      } else if (href === '/cp/contests' || href === '/cp') {
        queryClient.prefetchQuery(cpQueries.contests('all'));
      } else if (href === '/pricing') {
        queryClient.prefetchQuery(pricingQueries.plans());
      } else if (href === '/oa') {
        queryClient.prefetchQuery(oaQueries.assessments());
      }
    } catch {
      // Non-blocking prefetch failure
    }
  };

  const link = (
    <Link
      href={item.href}
      onClick={onNavigate}
      onMouseEnter={handleMouseEnter}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'group relative flex h-9 items-center rounded-md px-2.5 text-[13px] font-medium outline-none',
        'transition-colors duration-150 ease-out-quart',
        'focus-visible:ring-2 focus-visible:ring-emerald-500/50',
        collapsed && 'justify-center px-0',
        active
          ? 'text-foreground font-semibold bg-surface-sunken/70'
          : 'text-muted-foreground hover:bg-surface-sunken/50 hover:text-foreground'
      )}
    >
      {active ? (
        <motion.span
          layoutId={layoutId}
          className="absolute left-0 inset-y-1.5 w-[2px] rounded-full bg-emerald-500"
          transition={{ type: 'spring', stiffness: 420, damping: 34 }}
          aria-hidden
        />
      ) : null}

      <Icon
        className={cn(
          'relative z-10 size-4 shrink-0 transition-colors',
          active
            ? 'text-emerald-600 dark:text-emerald-400'
            : 'text-muted-foreground group-hover:text-foreground'
        )}
      />

      <span
        className={cn(
          'relative z-10 truncate transition-[opacity,margin] duration-200 ease-out-quart',
          collapsed ? 'ml-0 w-0 opacity-0' : 'ml-2.5 opacity-100'
        )}
      >
        {item.name}
      </span>
    </Link>
  );

  // Collapsed rail relies on tooltips to stay legible.
  if (!collapsed) return link;

  return (
    <Tooltip>
      <TooltipTrigger render={link} />
      <TooltipContent side="right" sideOffset={8}>
        {item.name}
      </TooltipContent>
    </Tooltip>
  );
}

export { SidebarNav };
