'use client';

import { useState, useMemo, useRef, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { ArrowUpRight, Edit, Search, X } from 'lucide-react';

import { groupQueries } from '@/lib/queries/content';
import { authClient } from '@/lib/auth-client';
import { Skeleton } from '@/components/ui/skeleton';

interface Group {
  _id: string;
  name: string;
  slug: string;
  description?: string;
}

const TRACK_LABELS: Record<string, string> = {
  devops: 'DevOps & SRE',
  cloud: 'Cloud Architecture',
  genai: 'Generative AI',
  ai: 'AI & ML Systems',
  'system-design': 'Distributed Systems',
  microservices: 'Microservices',
  security: 'Security & Auth',
};

function getTrackLabel(slug: string, name: string): string {
  const hay = `${slug} ${name}`.toLowerCase();
  for (const key of Object.keys(TRACK_LABELS)) {
    if (hay.includes(key)) return TRACK_LABELS[key];
  }
  return 'Advanced Track';
}

export default function AdvancedPage() {
  const { data: session } = authClient.useSession();
  const isAdmin = (session?.user as { role?: string })?.role === 'admin';
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const { data: groups = [], isLoading } = useQuery(groupQueries.byKind<Group[]>('advanced'));

  const filteredGroups = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return groups;
    return groups.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        g.slug.toLowerCase().includes(q) ||
        (g.description || '').toLowerCase().includes(q)
    );
  }, [groups, searchQuery]);

  return (
    <div className="w-full pb-20 space-y-8">
      <header className="pt-2 pb-8 border-b border-border grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground tabular-nums">
            <span className="size-1.5 rounded-full bg-emerald-500" />
            <span>{groups.length > 0 ? `${groups.length} specialized tracks` : 'Engineering depth'}</span>
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-[-0.03em] leading-[1.05] text-foreground">
            Advanced topics.
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground max-w-[60ch] leading-relaxed">
            Deep engineering tracks covering DevOps, System Architecture, GenAI, Cloud Computing, Microservices, and Security.
          </p>
        </div>

        <div className="lg:col-span-5 flex flex-col sm:flex-row lg:justify-end items-stretch sm:items-center gap-2.5">
          <div className="relative flex-1 lg:max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Search tracks..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-9 pl-8 pr-8 text-xs bg-surface-sunken/40 border border-border rounded-md focus:outline-none focus:border-emerald-500/60 placeholder:text-muted-foreground/70"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer p-0.5"
              >
                <X className="size-3.5" />
              </button>
            ) : (
              <kbd className="hidden sm:inline-flex items-center absolute right-2.5 top-1/2 -translate-y-1/2 font-mono text-[10px] text-muted-foreground/70 pointer-events-none">
                /
              </kbd>
            )}
          </div>

          {isAdmin && (
            <Link
              href="/admin/content/topics"
              className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-full border border-emerald-500/40 text-xs font-mono text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 transition-colors shrink-0"
            >
              <Edit className="size-3.5" />
              <span>Admin topics</span>
            </Link>
          )}
        </div>
      </header>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="p-5 rounded-xl border border-border bg-card space-y-4">
              <Skeleton className="h-3.5 w-24 rounded" />
              <Skeleton className="h-6 w-3/4 rounded" />
              <Skeleton className="h-4 w-full rounded" />
              <Skeleton className="h-4 w-2/3 rounded" />
            </div>
          ))}
        </div>
      ) : filteredGroups.length === 0 ? (
        <div className="py-16 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-foreground">
              {searchQuery ? 'No matching tracks' : 'No advanced tracks yet'}
            </p>
            <p className="text-xs text-muted-foreground">
              {searchQuery
                ? `No tracks match "${searchQuery}".`
                : 'Add tracks in the admin panel to display them here.'}
            </p>
          </div>
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="h-9 px-4 rounded-full border border-border text-xs font-medium text-foreground hover:border-emerald-500/50 transition-colors cursor-pointer w-fit shrink-0"
            >
              Clear search
            </button>
          ) : isAdmin ? (
            <Link
              href="/admin/content/topics"
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-emerald-500 text-black text-xs font-semibold hover:bg-emerald-400 transition-colors w-fit shrink-0"
            >
              <Edit className="size-3.5" />
              <span>Manage topics</span>
            </Link>
          ) : null}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4">
          {filteredGroups.map((group, idx) => (
            <Link
              key={group._id}
              href={`/advanced/${group.slug}`}
              className="group relative flex flex-col justify-between p-5 rounded-xl border border-border bg-card hover:border-emerald-500/55 transition-colors overflow-hidden"
            >
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="text-muted-foreground truncate">
                    {getTrackLabel(group.slug, group.name)}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <h2 className="font-display text-xl font-bold tracking-tight text-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                    {group.name}
                  </h2>
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed line-clamp-2">
                    {group.description ||
                      'Architectural patterns, production practices, and interview-ready concepts.'}
                  </p>
                </div>
              </div>

              <div className="mt-6 pt-3 border-t border-border/60 flex items-center justify-between text-xs font-medium text-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                <span>Explore track</span>
                <ArrowUpRight className="size-3.5 text-emerald-500 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>

              <div className="absolute inset-x-0 bottom-0 h-[2px] bg-emerald-500/0 group-hover:bg-emerald-500 transition-colors" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
