'use client';

import { useState, useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';

import { authClient } from '@/lib/auth-client';
import { cheatsheetQueries } from '@/lib/queries/cheatsheets';
import { CheatsheetFilterBar } from '@/components/cheatsheets/CheatsheetFilterBar';
import { CheatsheetGrid } from '@/components/cheatsheets/CheatsheetGrid';
import { CreateCheatsheetDialog } from '@/components/cheatsheets/CreateCheatsheetDialog';

export default function CheatsheetsPage() {
  const { data: session } = authClient.useSession();
  const isAdmin = (session?.user as { role?: string } | undefined)?.role === 'admin';

  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [tagFilter, setTagFilter] = useState('');

  const [debouncedSearch, setDebouncedSearch] = useState(searchQuery);
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery), 200);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const { data: cheatsheets = [], isLoading } = useQuery(cheatsheetQueries.all());

  const allTags = useMemo(
    () => Array.from(new Set(cheatsheets.flatMap((c) => c.tags ?? []))),
    [cheatsheets]
  );

  const filtered = useMemo(() => {
    const q = debouncedSearch.toLowerCase();
    return cheatsheets.filter((c) => {
      const matchesTag = !tagFilter || c.tags?.includes(tagFilter);
      const matchesSearch =
        !q ||
        c.title.toLowerCase().includes(q) ||
        c.slug.toLowerCase().includes(q) ||
        c.tags?.some((t) => t.toLowerCase().includes(q));
      return matchesTag && matchesSearch;
    });
  }, [cheatsheets, tagFilter, debouncedSearch]);

  const handleResetFilters = () => {
    setSearchQuery('');
    setTagFilter('');
  };

  return (
    <div className="w-full pb-20 space-y-8">
      <header className="pt-2 pb-8 border-b border-border flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground tabular-nums">
            <span className="size-1.5 rounded-full bg-emerald-500" />
            <span>{cheatsheets.length > 0 ? `${cheatsheets.length} reference sheets` : 'Quick reference'}</span>
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-[-0.03em] leading-[1.05] text-foreground">
            Cheat sheets.
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground max-w-[60ch] leading-relaxed">
            High-yield syntax references, time complexities, formulas, and interview-ready templates.
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-emerald-500 text-black text-xs font-semibold hover:bg-emerald-400 transition-colors shrink-0 self-start lg:self-end cursor-pointer"
          >
            <Plus className="size-3.5" />
            <span>New sheet</span>
          </button>
        )}
      </header>

      <CheatsheetFilterBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectedTag={tagFilter}
        onTagChange={setTagFilter}
        allTags={allTags}
        totalCount={cheatsheets.length}
        filteredCount={filtered.length}
      />

      <CheatsheetGrid
        cheatsheets={filtered}
        isLoading={isLoading}
        searchQuery={searchQuery}
        selectedTag={tagFilter}
        isAdmin={isAdmin}
        onNewClick={() => setIsOpen(true)}
        onResetFilters={handleResetFilters}
      />

      {isAdmin && <CreateCheatsheetDialog open={isOpen} onOpenChange={setIsOpen} />}
    </div>
  );
}
