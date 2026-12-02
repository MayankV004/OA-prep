'use client';

import * as React from 'react';

const STORAGE_KEY = 'pd:sidebar-collapsed';

const emptySubscribe = () => () => {};
const sidebarListeners = new Set<() => void>();
let fallbackCollapsed = false;

function readCollapsedFromStorage(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return fallbackCollapsed;
  }
}

function subscribeCollapsed(callback: () => void): () => void {
  sidebarListeners.add(callback);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) callback();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    sidebarListeners.delete(callback);
    window.removeEventListener('storage', onStorage);
  };
}

type SidebarContextValue = {
  collapsed: boolean;
  toggleCollapsed: () => void;
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
  /** False until the persisted value has been read, so width can't animate on load. */
  ready: boolean;
};

const SidebarContext = React.createContext<SidebarContextValue | null>(null);

export function SidebarProvider({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = React.useState(false);
  // Read via useSyncExternalStore rather than an effect so SSR stays false
  // and client hydration picks up localStorage without cascading renders.
  const ready = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const collapsed = React.useSyncExternalStore(
    subscribeCollapsed,
    readCollapsedFromStorage,
    () => false
  );

  const toggleCollapsed = React.useCallback(() => {
    const next = !readCollapsedFromStorage();
    fallbackCollapsed = next;
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? '1' : '0');
    } catch {
      // Ignore — fallbackCollapsed keeps collapse working for this session.
    }
    sidebarListeners.forEach((listener) => listener());
  }, []);

  // Lock body scroll while the mobile drawer is open.
  React.useEffect(() => {
    if (!mobileOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [mobileOpen]);

  const value = React.useMemo(
    () => ({ collapsed, toggleCollapsed, mobileOpen, setMobileOpen, ready }),
    [collapsed, toggleCollapsed, mobileOpen, ready]
  );

  return <SidebarContext.Provider value={value}>{children}</SidebarContext.Provider>;
}

export function useSidebar() {
  const ctx = React.useContext(SidebarContext);
  if (!ctx) throw new Error('useSidebar must be used inside a SidebarProvider');
  return ctx;
}
