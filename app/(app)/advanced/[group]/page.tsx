'use client';

import { use, useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { ArrowLeft, ArrowUpRight, Edit, Search, X } from 'lucide-react';

import { groupQueries, topicQueries } from '@/lib/queries/content';
import { MarkdownView } from '@/components/markdown/View';
import { authClient } from '@/lib/auth-client';
import { Skeleton } from '@/components/ui/skeleton';

interface AdvancedGroup {
  _id: string;
  name: string;
  slug: string;
  kind: string;
  body?: string;
  description?: string;
  updatedAt?: string;
}

interface TopicNote {
  _id: string;
  title: string;
  body?: string;
  groupId: string;
  updatedAt?: string;
  createdAt?: string;
}

function estimateReadTime(text?: string): number {
  if (!text) return 3;
  const words = text.trim().split(/\s+/).length;
  return Math.max(2, Math.ceil(words / 200));
}

export default function AdvancedGroupPage({ params }: { params: Promise<{ group: string }> }) {
  const { group: slug } = use(params);
  const { data: session } = authClient.useSession();
  const isAdmin = (session?.user as { role?: string })?.role === 'admin';
  const [topicSearch, setTopicSearch] = useState('');

  const { data: group, isLoading: groupLoading } = useQuery(
    groupQueries.detail<AdvancedGroup>(slug)
  );

  const { data: topicsData, isLoading: topicsLoading } = useQuery(
    topicQueries.byGroup<{ data?: TopicNote[] } | TopicNote[]>(group?._id || slug)
  );

  const topics: TopicNote[] = useMemo(
    () => (Array.isArray(topicsData) ? topicsData : topicsData?.data || []),
    [topicsData]
  );

  const filteredTopics = useMemo(() => {
    const q = topicSearch.toLowerCase().trim();
    if (!q) return topics;
    return topics.filter((t) => t.title.toLowerCase().includes(q));
  }, [topics, topicSearch]);

  const isLoading = groupLoading || topicsLoading;

  return (
    <div className="w-full pb-20 space-y-8">
      <header className="pt-2 pb-8 border-b border-border flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-3 min-w-0">
          <Link
            href="/advanced"
            className="inline-flex items-center gap-1.5 text-xs font-mono text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
          >
            <ArrowLeft className="size-3.5" />
            <span>Advanced topics</span>
          </Link>

          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-[-0.03em] leading-[1.05] text-foreground">
            {group?.name || slug}
          </h1>

          <p className="text-sm sm:text-base text-muted-foreground max-w-[60ch] leading-relaxed">
            {group?.description ||
              'Architectural patterns, enterprise blueprints, and production-tested concepts.'}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
          {topics.length > 0 && (
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" />
              <input
                type="text"
                value={topicSearch}
                onChange={(e) => setTopicSearch(e.target.value)}
                placeholder="Search modules..."
                className="w-full h-9 pl-8 pr-8 text-xs bg-surface-sunken/40 border border-border rounded-md focus:outline-none focus:border-emerald-500/60 placeholder:text-muted-foreground/70"
              />
              {topicSearch && (
                <button
                  type="button"
                  onClick={() => setTopicSearch('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer p-0.5"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>
          )}

          {isAdmin && (
            <Link
              href="/admin/content/topics"
              className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-full border border-emerald-500/40 text-xs font-mono text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 transition-colors shrink-0"
            >
              <Edit className="size-3.5" />
              <span>Edit track</span>
            </Link>
          )}
        </div>
      </header>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-36 w-full rounded-xl" />
          ))}
        </div>
      ) : !group ? (
        <div className="py-16 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-foreground">Track not found</p>
            <p className="text-xs text-muted-foreground">
              This advanced track does not exist or has been removed.
            </p>
          </div>
          <Link
            href="/advanced"
            className="h-9 px-4 rounded-full bg-emerald-500 text-black text-xs font-semibold hover:bg-emerald-400 inline-flex items-center transition-colors w-fit"
          >
            Back to tracks
          </Link>
        </div>
      ) : topics.length === 0 ? (
        group.body ? (
          <MarkdownView content={group.body} />
        ) : (
          <div className="py-16 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-sm font-semibold text-foreground">No modules published yet</p>
              <p className="text-xs text-muted-foreground">
                Modules added in the admin panel will appear here.
              </p>
            </div>
            {isAdmin && (
              <Link
                href="/admin/content/topics"
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-emerald-500 text-black text-xs font-semibold hover:bg-emerald-400 transition-colors w-fit shrink-0"
              >
                <Edit className="size-3.5" />
                <span>Add modules</span>
              </Link>
            )}
          </div>
        )
      ) : (
        <section className="space-y-4">
          <div className="flex items-center justify-between text-xs font-mono text-muted-foreground">
            <span className="inline-flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              <span>Curriculum</span>
            </span>
            <span className="tabular-nums">
              {filteredTopics.length} / {topics.length} modules
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4">
            {filteredTopics.map((t, index) => {
              const readMin = estimateReadTime(t.body);

              return (
                <Link
                  key={t._id}
                  href={`/advanced/${slug}/${t._id}`}
                  className="group relative flex flex-col justify-between p-5 rounded-xl border border-border bg-card hover:border-emerald-500/55 transition-colors overflow-hidden"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-[11px] font-mono">
                      <span className="text-emerald-600 dark:text-emerald-400 font-semibold tabular-nums">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <span className="text-muted-foreground tabular-nums">{readMin} min</span>
                    </div>

                    <h2 className="font-display text-base font-bold tracking-tight text-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors line-clamp-2 leading-snug">
                      {t.title}
                    </h2>
                  </div>

                  <div className="mt-5 pt-3 border-t border-border/60 flex items-center justify-between text-xs font-medium text-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                    <span>Read module</span>
                    <ArrowUpRight className="size-3.5 text-emerald-500 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </div>

                  <div className="absolute inset-x-0 bottom-0 h-[2px] bg-emerald-500/0 group-hover:bg-emerald-500 transition-colors" />
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
