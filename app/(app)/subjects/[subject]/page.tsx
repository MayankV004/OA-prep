'use client';

import { use } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { ArrowLeft, ArrowUpRight, Edit } from 'lucide-react';

import { MarkdownView } from '@/components/markdown/View';
import { authClient } from '@/lib/auth-client';
import { Skeleton } from '@/components/ui/skeleton';
import { STALE_TIMES } from '@/lib/query-keys';
import { groupQueries, topicQueries } from '@/lib/queries/content';

interface SubjectGroup {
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

export default function SubjectPage({ params }: { params: Promise<{ subject: string }> }) {
  const { subject: slug } = use(params);
  const { data: session } = authClient.useSession();
  const isAdmin = (session?.user as { role?: string })?.role === 'admin';

  const { data: subject, isLoading: subjectLoading } = useQuery({
    ...groupQueries.detail<SubjectGroup>(slug),
    staleTime: STALE_TIMES.static,
  });

  const { data: topicsData, isLoading: topicsLoading } = useQuery({
    ...topicQueries.byGroup<{ data?: TopicNote[] } | TopicNote[]>(slug),
    staleTime: STALE_TIMES.static,
  });

  const topics: TopicNote[] = Array.isArray(topicsData)
    ? topicsData
    : topicsData?.data || [];

  const isLoading = subjectLoading || topicsLoading;

  return (
    <div className="w-full pb-20 space-y-8">
      <header className="pt-2 pb-8 border-b border-border flex flex-col sm:flex-row sm:items-end justify-between gap-6">
        <div className="space-y-3 min-w-0">
          <Link
            href="/subjects"
            className="inline-flex items-center gap-1.5 text-xs font-mono text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
          >
            <ArrowLeft className="size-3.5" />
            <span>Core CS subjects</span>
          </Link>

          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-[-0.03em] leading-[1.05] text-foreground">
            {subject?.name || slug}
          </h1>

          {subject?.description && (
            <p className="text-sm sm:text-base text-muted-foreground max-w-[60ch] leading-relaxed">
              {subject.description}
            </p>
          )}
        </div>

        {isAdmin && (
          <Link
            href="/admin/content/topics"
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full border border-emerald-500/40 text-xs font-mono text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 transition-colors shrink-0 self-start sm:self-end"
          >
            <Edit className="size-3.5" />
            <span>Edit topics</span>
          </Link>
        )}
      </header>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-36 w-full rounded-xl" />
          ))}
        </div>
      ) : !subject ? (
        <div className="py-16 border-b border-border space-y-2">
          <p className="text-sm font-semibold text-foreground">Subject not found</p>
          <p className="text-xs text-muted-foreground">
            This subject does not exist or has been archived.
          </p>
        </div>
      ) : topics.length === 0 ? (
        subject.body ? (
          <MarkdownView content={subject.body} />
        ) : (
          <div className="py-16 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-sm font-semibold text-foreground">No topics published yet</p>
              <p className="text-xs text-muted-foreground">
                Topics added in the admin panel will appear here.
              </p>
            </div>
            {isAdmin && (
              <Link
                href="/admin/content/topics"
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-emerald-500 text-black text-xs font-semibold hover:bg-emerald-400 transition-colors w-fit shrink-0"
              >
                <Edit className="size-3.5" />
                <span>Add topics</span>
              </Link>
            )}
          </div>
        )
      ) : (
        <section className="space-y-4">
          <div className="flex items-center justify-between text-xs font-mono text-muted-foreground">
            <span className="inline-flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              <span>Syllabus</span>
            </span>
            <span className="tabular-nums">{topics.length} topics</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4">
            {topics.map((t, index) => {
              const estMinutes = Math.max(
                2,
                Math.ceil((t.body ? t.body.split(/\s+/).length : 250) / 200)
              );

              return (
                <Link
                  key={t._id}
                  href={`/subjects/${slug}/${t._id}`}
                  className="group relative flex flex-col justify-between p-5 rounded-xl border border-border bg-card hover:border-emerald-500/55 transition-colors overflow-hidden"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-[11px] font-mono">
                      <span className="text-emerald-600 dark:text-emerald-400 font-semibold tabular-nums">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <span className="text-muted-foreground tabular-nums">{estMinutes} min</span>
                    </div>

                    <h2 className="font-display text-base font-bold tracking-tight text-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors line-clamp-2 leading-snug">
                      {t.title}
                    </h2>
                  </div>

                  <div className="mt-5 pt-3 border-t border-border/60 flex items-center justify-between text-xs font-medium text-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                    <span>Read topic</span>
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
