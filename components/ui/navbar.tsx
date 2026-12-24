'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  Code2,
  Terminal,
  ShieldCheck,
  Layers,
  Cpu,
  Database,
  Network,
  BookOpen,
  Menu,
  X,
  FileCode,
  BarChart2,
  LayoutDashboard,
  ArrowUpRight,
} from 'lucide-react';
import { ChevronDown } from '@/components/animate-ui/icons/chevron-down';
import { ArrowRight } from '@/components/animate-ui/icons/arrow-right';
import { authClient } from '@/lib/auth-client';
import { UserMenu } from '@/components/shell/UserMenu';
import { AnimatedThemeToggle } from '@/components/ui/animated-theme-toggle';
import { BigOLogo } from '@/components/ui/big-o-logo';
import { cn } from '@/lib/utils';

interface DropdownItem {
  title: string;
  description: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  isPro?: boolean;
}

interface NavCategory {
  id: string;
  label: string;
  featured?: {
    title: string;
    description: string;
    href: string;
    tag: string;
  };
  items: DropdownItem[];
}

const NAV_CATEGORIES: NavCategory[] = [
  {
    id: 'dsa',
    label: 'Patterns',
    featured: {
      title: '19 Core Coding Patterns',
      description: 'Master sliding window, two pointers, monotonic stack, and dynamic programming with curated roadmaps.',
      href: '/dsa',
      tag: 'Most Popular',
    },
    items: [
      {
        title: '19 Standard Patterns',
        description: 'Two pointers, sliding window, cyclic sort, trees & interval merges.',
        href: '/dsa',
        icon: Code2,
      },
      {
        title: 'Non-Standard Variations',
        description: 'Bitmask DP, meet in the middle, and monotonic queue problems.',
        href: '/non-standard',
        icon: Layers,
        badge: 'New',
      },
      {
        title: 'Advanced DSA',
        description: 'Segment trees, Fenwick trees, and Trie data structures.',
        href: '/advanced',
        icon: Terminal,
      },
      {
        title: 'Competitive Programming',
        description: 'Number theory, combinatorics, and game theory questions.',
        href: '/cp',
        icon: FileCode,
      },
    ],
  },
  {
    id: 'oa',
    label: 'Assessments',
    featured: {
      title: 'Tier-1 OA Simulator',
      description: 'Practice with real hiring cut-offs, countdown clocks, and AI proctoring emulation.',
      href: '/oa',
      tag: 'Proctoring Ready',
    },
    items: [
      {
        title: 'Company OA Catalog',
        description: 'Amazon, Google, Uber, Microsoft, and Atlassian assessment tracks.',
        href: '/oa',
        icon: ShieldCheck,
      },
      {
        title: 'Universal Diagnostic OA',
        description: '45-minute timed test measuring your speed, edge cases, and pacing.',
        href: '/oa/free-universal-diagnostic-oa',
        icon: ShieldCheck,
        badge: 'Free',
      },
      {
        title: 'Scorecards & Forensic Reports',
        description: 'Analyze time spent per problem, anti-cheat flags, and percentile rank.',
        href: '/dashboard',
        icon: BarChart2,
      },
    ],
  },
  {
    id: 'cs-core',
    label: 'CS Core',
    featured: {
      title: 'Engineering Core Essentials',
      description: 'Crack technical HR & managerial rounds with conceptual mastery of systems.',
      href: '/subjects',
      tag: 'Placement Prep',
    },
    items: [
      {
        title: 'Operating Systems',
        description: 'Concurrency, deadlocks, virtual memory, and process scheduling.',
        href: '/subjects',
        icon: Cpu,
      },
      {
        title: 'DBMS & SQL',
        description: 'B-Trees, indexing internals, transactions, and ACID properties.',
        href: '/subjects',
        icon: Database,
      },
      {
        title: 'Computer Networks',
        description: 'TCP 3-way handshake, DNS resolution, HTTP/3, and WebSockets.',
        href: '/subjects',
        icon: Network,
      },
      {
        title: 'Subject Interview Practice',
        description: 'Topic-wise interview questions asked by top tech employers.',
        href: '/interview',
        icon: BookOpen,
      },
    ],
  },
];

export function Navbar() {
  const { data: session } = authClient.useSession();
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [slideDir, setSlideDir] = useState<1 | -1>(1);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [expandedMobileCategory, setExpandedMobileCategory] = useState<string | null>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const reduceMotion = useReducedMotion();

  const handleMouseEnter = (id: string) => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    if (activeDropdown && activeDropdown !== id) {
      const prevIdx = NAV_CATEGORIES.findIndex((c) => c.id === activeDropdown);
      const nextIdx = NAV_CATEGORIES.findIndex((c) => c.id === id);
      if (prevIdx !== -1 && nextIdx !== -1) {
        setSlideDir(nextIdx >= prevIdx ? 1 : -1);
      }
    }
    setActiveDropdown(id);
  };

  const handleMouseLeave = () => {
    timeoutRef.current = setTimeout(() => {
      setActiveDropdown(null);
    }, 180);
  };

  // Close dropdown on escape key
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveDropdown(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const activeIndex = NAV_CATEGORIES.findIndex((c) => c.id === activeDropdown);
  const activeCategory = activeIndex !== -1 ? NAV_CATEGORIES[activeIndex] : null;
  const activeNumber = activeIndex !== -1 ? `0${activeIndex + 1}` : '01';

  return (
    <>
      <header
        className={cn(
          'fixed top-0 inset-x-0 z-50 border-b border-border transition-colors duration-200',
          activeCategory
            ? 'bg-background'
            : 'bg-background/90 backdrop-blur-md'
        )}
        onMouseLeave={handleMouseLeave}
      >
        <div className="max-w-7xl mx-auto h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">

          {/* Brand Logo */}
          <Link href="/" className="flex items-center gap-3 shrink-0 group">
            <BigOLogo size="md" showBadge={false} />
          </Link>

          {/* Desktop Nav (>= 1024px) — flat hairline editorial links */}
          <nav className="hidden lg:flex items-center gap-1 h-16">
            {NAV_CATEGORIES.map((category) => {
              const isOpen = activeDropdown === category.id;
              return (
                <button
                  key={category.id}
                  type="button"
                  onMouseEnter={() => handleMouseEnter(category.id)}
                  onClick={() => setActiveDropdown(isOpen ? null : category.id)}
                  className={cn(
                    'relative h-16 flex items-center gap-1 whitespace-nowrap px-3.5 text-[13px] font-medium transition-colors duration-150 outline-none cursor-pointer',
                    isOpen
                      ? 'text-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                  aria-expanded={isOpen}
                >
                  <span>{category.label}</span>
                  <ChevronDown
                    size={13}
                    animateOnHover
                    className={cn(
                      'transition-transform duration-200 ease-out opacity-70',
                      isOpen && 'rotate-180 text-emerald-600 dark:text-emerald-400 opacity-100'
                    )}
                  />
                  {isOpen && (
                    <motion.span
                      layoutId="navbar-active-rule"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute bottom-0 inset-x-3 h-[2px] bg-emerald-500"
                    />
                  )}
                </button>
              );
            })}

            <Link
              href="/pricing"
              onMouseEnter={() => setActiveDropdown(null)}
              className="h-16 flex items-center whitespace-nowrap px-3.5 text-[13px] font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              Pricing
            </Link>

            <Link
              href="/dashboard"
              onMouseEnter={() => setActiveDropdown(null)}
              className="h-16 flex items-center gap-1.5 whitespace-nowrap px-3.5 text-[13px] font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              <LayoutDashboard className="size-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Dashboard</span>
            </Link>
          </nav>

          {/* Right Controls: Theme Toggle & Auth */}
          <div className="flex items-center gap-2.5 shrink-0">
            <AnimatedThemeToggle className="rounded-full [&>div]:rounded-full" />

            {session ? (
              <div className="w-10 h-10 flex items-center justify-center">
                <UserMenu collapsed={true} isAdmin={(session.user as { role?: string })?.role === 'admin'} side="bottom" />
              </div>
            ) : (
              <div className="hidden lg:flex items-center gap-2 pl-2 border-l border-border/70">
                <Link
                  href="/sign-in"
                  className="whitespace-nowrap px-3 py-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground transition-colors"
                >
                  Log in
                </Link>
                <Link href="/sign-up">
                  <button className="whitespace-nowrap h-9 px-4 rounded-full text-[13px] font-semibold bg-emerald-500 text-black hover:bg-emerald-400 transition-colors active:scale-[0.98] cursor-pointer">
                    Start free
                  </button>
                </Link>
              </div>
            )}

            {/* Tablet + Mobile Menu Toggle Button (< 1024px) */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden flex size-9 items-center justify-center rounded-md border border-border text-foreground hover:bg-surface-sunken transition-colors cursor-pointer"
              aria-label="Toggle Navigation Menu"
            >
              {mobileMenuOpen ? <X className="size-4" /> : <Menu className="size-4" />}
            </button>
          </div>
        </div>

        {/* Creative Architectural Mega Panel with directional content morph */}
        <AnimatePresence>
          {activeCategory && (
            <motion.div
              key="mega-panel-shell"
              initial={reduceMotion ? false : { opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="hidden lg:block w-full border-t border-border bg-card overflow-hidden"
              onMouseEnter={() => handleMouseEnter(activeCategory.id)}
              onMouseLeave={handleMouseLeave}
            >
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={activeCategory.id}
                    initial={reduceMotion ? false : { opacity: 0, x: slideDir * 18 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={reduceMotion ? { opacity: 0 } : { opacity: 0, x: slideDir * -18 }}
                    transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                    className="grid grid-cols-12 gap-10 items-stretch"
                  >
                    {/* Left: Numbered hairline blueprint directory */}
                    <div className="col-span-8 flex flex-col">
                      <div className="flex items-center justify-between pb-3 mb-1 border-b border-border/70 text-[11px] font-mono text-muted-foreground">
                        <span className="flex items-center gap-2">
                          <span className="inline-block w-2.5 h-px bg-emerald-500" />
                          <span>{activeNumber} / {activeCategory.label}</span>
                        </span>
                        <span className="tabular-nums">
                          {activeCategory.items.length} destinations
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-x-8">
                        {activeCategory.items.map((item, idx) => {
                          const Icon = item.icon;
                          return (
                            <motion.div
                              key={item.title}
                              initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{
                                duration: 0.2,
                                delay: reduceMotion ? 0 : idx * 0.035,
                                ease: [0.22, 1, 0.36, 1],
                              }}
                            >
                              <Link
                                href={item.href}
                                onClick={() => setActiveDropdown(null)}
                                className="group relative flex items-start justify-between gap-4 py-4 border-b border-border/60 hover:border-emerald-500/60 transition-colors"
                              >
                                <div className="flex items-start gap-3.5 min-w-0">
                                  <span className="text-[11px] font-mono text-muted-foreground/70 tabular-nums pt-0.5 shrink-0">
                                    0{idx + 1}
                                  </span>
                                  <div className="space-y-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                      <Icon className="size-3.5 text-muted-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors shrink-0" />
                                      <span className="text-sm font-semibold text-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors truncate">
                                        {item.title}
                                      </span>
                                      {item.badge && (
                                        <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 px-1.5 py-px rounded">
                                          {item.badge}
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
                                      {item.description}
                                    </p>
                                  </div>
                                </div>
                                <ArrowUpRight className="size-4 shrink-0 mt-0.5 text-muted-foreground/40 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                              </Link>
                            </motion.div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Right: Watermarked spotlight card echoing Four Pillars */}
                    {activeCategory.featured && (
                      <Link
                        href={activeCategory.featured.href}
                        onClick={() => setActiveDropdown(null)}
                        className="group col-span-4 relative overflow-hidden rounded-xl border border-border bg-surface-sunken/70 hover:border-emerald-500/45 p-6 flex flex-col justify-between transition-colors"
                      >
                        <span
                          aria-hidden="true"
                          className="pointer-events-none select-none absolute -top-3 right-4 text-[96px] font-mono font-bold leading-none tracking-tighter text-foreground/[0.045]"
                        >
                          {activeNumber}
                        </span>

                        <div className="relative z-10 space-y-2.5 max-w-[28ch]">
                          <span className="inline-block text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
                            {activeCategory.featured.tag}
                          </span>
                          <h4 className="text-lg font-bold tracking-tight text-foreground leading-snug">
                            {activeCategory.featured.title}
                          </h4>
                          <p className="text-xs text-muted-foreground leading-relaxed">
                            {activeCategory.featured.description}
                          </p>
                        </div>

                        <div className="relative z-10 mt-6 pt-3 border-t border-border/60 flex items-center justify-between text-xs font-semibold text-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                          <span>Open track</span>
                          <ArrowUpRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                        </div>
                      </Link>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Tablet + Mobile Drawer Menu with Accordion */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="lg:hidden border-t border-border bg-background overflow-hidden"
            >
              <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col gap-2">
                {/* Go to Dashboard Mobile Button */}
                <Link
                  href="/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-between p-3 rounded-full border border-primary/30 bg-primary/10 text-xs font-bold text-foreground hover:bg-primary/20 transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <LayoutDashboard className="size-4 text-primary" />
                    <span>Go to Dashboard</span>
                  </div>
                  <ArrowRight size={14} animateOnHover className="text-primary" />
                </Link>

                {NAV_CATEGORIES.map((cat) => {
                  const isExpanded = expandedMobileCategory === cat.id;
                  return (
                    <div key={cat.id} className="rounded-2xl border border-border/40 overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setExpandedMobileCategory(isExpanded ? null : cat.id)}
                        className="w-full flex items-center justify-between p-3 text-xs font-bold text-foreground hover:bg-muted/40 transition-colors"
                      >
                        <span>{cat.label}</span>
                        <ChevronDown
                          size={14}
                          animateOnHover
                          className={cn('transition-transform duration-200', isExpanded && 'rotate-180 text-primary')}
                        />
                      </button>

                      <AnimatePresence>
                        {isExpanded && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="bg-surface-sunken/60 px-3 py-2 space-y-1.5"
                          >
                            {cat.items.map((item) => {
                              const Icon = item.icon;
                              return (
                                <Link
                                  key={item.title}
                                  href={item.href}
                                  onClick={() => setMobileMenuOpen(false)}
                                  className="flex items-center justify-between p-2 rounded-xl hover:bg-primary/10 text-muted-foreground hover:text-foreground transition-colors"
                                >
                                  <div className="flex items-center gap-2.5">
                                    <Icon className="size-4 text-muted-foreground" />
                                    <span className="text-xs font-semibold">{item.title}</span>
                                  </div>
                                  {item.badge && (
                                    <span className="text-[10px] font-bold text-emerald-500 uppercase">
                                      {item.badge}
                                    </span>
                                  )}
                                </Link>
                              );
                            })}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}

                <Link
                  href="/pricing"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-between p-3 rounded-full border border-border/40 text-xs font-bold text-foreground hover:bg-muted/40"
                >
                  <span>Pricing & Pro Access</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-amber-500/15 text-amber-500 border border-amber-500/30">
                    PRO
                  </span>
                </Link>

                {!session && (
                  <div className="flex flex-col gap-2 pt-3 border-t border-border/40 mt-2">
                    <Link href="/sign-in" onClick={() => setMobileMenuOpen(false)}>
                      <button className="w-full py-2.5 text-center text-xs font-bold text-foreground rounded-full border border-border/60 bg-card hover:bg-muted/60 cursor-pointer">
                        Log In
                      </button>
                    </Link>
                    <Link href="/sign-up" onClick={() => setMobileMenuOpen(false)}>
                      <button className="w-full py-2.5 text-center text-xs font-bold bg-primary text-primary-foreground hover:bg-primary-hover rounded-full shadow-sm cursor-pointer">
                        Get Started
                      </button>
                    </Link>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Calm backdrop scrim while desktop mega panel is open */}
      <AnimatePresence>
        {activeCategory && (
          <motion.div
            key="mega-panel-scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setActiveDropdown(null)}
            aria-hidden="true"
            className="hidden lg:block fixed inset-0 top-16 z-40 bg-background/50 backdrop-blur-[2px]"
          />
        )}
      </AnimatePresence>
    </>
  );
}
