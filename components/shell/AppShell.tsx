'use client';

import * as React from 'react';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';

import { cn } from '@/lib/utils';
import dynamic from 'next/dynamic';
import { Sidebar, SIDEBAR_COLLAPSED_WIDTH, SIDEBAR_WIDTH } from './Sidebar';
import { Topbar } from './Topbar';
import { AnnouncementBanner } from './AnnouncementBanner';
import { FocusTimerProvider } from '@/components/focus/FocusTimerProvider';
import { SidebarProvider, useSidebar } from './use-sidebar';
import { APP_NAV, ADMIN_NAV, type NavSection } from './nav';

const CommandPalette = dynamic(
  () => import('./CommandPalette').then((m) => m.CommandPalette),
  { ssr: false }
);

function ShellFrame({
  variant,
  sections,
  isAdmin,
  homeHref,
  idPrefix,
  children,
}: {
  variant: 'app' | 'admin';
  sections: NavSection[];
  isAdmin: boolean;
  homeHref: string;
  idPrefix: string;
  children: React.ReactNode;
}) {
  const { collapsed, ready } = useSidebar();
  const [paletteOpen, setPaletteOpen] = React.useState(false);
  const pathname = usePathname();

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const openPalette = React.useCallback(() => setPaletteOpen(true), []);

  // Proctored OA test runner requires a 100% full-screen distraction-free workspace (no sidebar or topbar)
  const isProctoredTest = pathname.includes('/oa/') && pathname.endsWith('/test');
  if (isProctoredTest) {
    return <div className="h-screen w-screen overflow-hidden bg-background">{children}</div>;
  }

  const body = (
    <div className="min-h-screen bg-background">
      <Sidebar
        sections={sections}
        isAdmin={isAdmin}
        homeHref={homeHref}
        onSearch={openPalette}
        idPrefix={idPrefix}
      />

      <div
        style={{
          paddingLeft: `var(--shell-inset, 0px)`,
          ['--shell-inset' as string]: collapsed
            ? `${SIDEBAR_COLLAPSED_WIDTH}px`
            : `${SIDEBAR_WIDTH}px`,
        }}
        className={cn(
          'flex min-h-screen flex-col max-md:!pl-0',
          ready && 'transition-[padding] duration-250 ease-out-quart'
        )}
      >
        <Topbar onSearch={openPalette} showTimer={variant === 'app'} />
        <AnnouncementBanner />

        <main className="flex flex-1 flex-col p-4 lg:p-6">
          {/* Route changes cross-fade; short enough not to delay perceived load. */}
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={pathname}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18, ease: [0.25, 1, 0.5, 1] }}
              className="flex flex-1 flex-col gap-4 lg:gap-6"
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <CommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        isAdmin={isAdmin}
      />
    </div>
  );

  return variant === 'app' ? <FocusTimerProvider>{body}</FocusTimerProvider> : body;
}

/**
 * Single application shell used by both the app and admin route groups.
 * Callers supply their own nav sections or specify variant ('app' | 'admin').
 */
function AppShell({
  variant = 'app',
  sections,
  isAdmin = false,
  homeHref = '/',
  idPrefix = 'nav',
  children,
}: {
  variant?: 'app' | 'admin';
  sections?: NavSection[];
  isAdmin?: boolean;
  homeHref?: string;
  idPrefix?: string;
  children: React.ReactNode;
}) {
  const activeSections = sections ?? (variant === 'admin' ? ADMIN_NAV : APP_NAV);

  return (
    <SidebarProvider>
      <ShellFrame
        variant={variant}
        sections={activeSections}
        isAdmin={isAdmin}
        homeHref={homeHref}
        idPrefix={idPrefix}
      >
        {children}
      </ShellFrame>
    </SidebarProvider>
  );
}

export { AppShell };
