'use client';

import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { ArrowUpRight, Search, X } from 'lucide-react';

import { groupQueries } from '@/lib/queries/content';
import { Skeleton } from '@/components/ui/skeleton';

interface Group {
  _id: string;
  name: string;
  slug: string;
  kind: string;
  description?: string;
}

export default function SubjectsPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const { data: groups = [], isLoading } = useQuery(groupQueries.byKind<Group[]>('subject'));

  const filteredGroups = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return groups;
    return groups.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        (g.description || '').toLowerCase().includes(q) ||
        g.slug.toLowerCase().includes(q)
    );
  }, [groups, searchQuery]);

  return (
    <div className="w-full pb-20 space-y-8">
      {/* ── Header band ─────────────────────────────────────────────── */}
      <header className="pt-2 pb-8 border-b border-border grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
        <div className="lg:col-span-8 space-y-3">
          <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground tabular-nums">
            <span className="size-1.5 rounded-full bg-emerald-500" />
            <span>{groups.length > 0 ? `${groups.length} core subjects` : 'CS fundamentals'}</span>
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-[-0.03em] leading-[1.05] text-foreground">
            Core CS subjects.
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground max-w-[60ch] leading-relaxed">
            Structured notes and interview guides across Operating Systems, DBMS, Computer Networks, OOP, and System Design.
          </p>
        </div>

        <div className="lg:col-span-4 lg:flex lg:justify-end">
          <div className="relative w-full lg:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" />
            <input
              type="text"
              placeholder="Search subjects..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-9 pl-8 pr-8 text-xs bg-surface-sunken/40 border border-border rounded-md focus:outline-none focus:border-emerald-500/60 placeholder:text-muted-foreground/70"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer p-0.5"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* ── Full-width subjects grid ────────────────────────────────── */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="p-5 rounded-xl border border-border bg-card space-y-4">
              <Skeleton className="h-3.5 w-16 rounded" />
              <Skeleton className="h-6 w-3/4 rounded" />
              <Skeleton className="h-4 w-full rounded" />
              <Skeleton className="h-4 w-2/3 rounded" />
            </div>
          ))}
        </div>
      ) : filteredGroups.length === 0 ? (
        <div className="py-16 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-foreground">No subjects found</p>
            <p className="text-xs text-muted-foreground">
              {searchQuery
                ? `No subjects match "${searchQuery}".`
                : 'Core computer science subjects will appear here once published.'}
            </p>
          </div>
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="h-9 px-4 rounded-full border border-border text-xs font-medium text-foreground hover:border-emerald-500/50 transition-colors cursor-pointer w-fit shrink-0"
            >
              Clear search
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4">
          {filteredGroups.map((group, idx) => (
            <Link
              key={group._id}
              href={`/subjects/${group.slug}`}
              className="group relative flex flex-col justify-between p-5 rounded-xl border border-border bg-card hover:border-emerald-500/55 transition-colors overflow-hidden"
            >
              <div className="space-y-3.5">
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="text-muted-foreground/70 truncate">/{group.slug}</span>
                </div>

                <div className="space-y-1.5">
                  <h2 className="font-display text-xl font-bold tracking-tight text-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                    {group.name}
                  </h2>
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed line-clamp-2">
                    {group.description ||
                      `Structured concept notes and interview preparation for ${group.name}.`}
                  </p>
                </div>
              </div>

              <div className="mt-6 pt-3 border-t border-border/60 flex items-center justify-between text-xs font-medium text-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                <span>Open syllabus</span>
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
