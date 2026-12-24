'use client';

import { use, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { ArrowLeft, Edit, Printer } from 'lucide-react';
import { formatDistanceToNow, parseISO } from 'date-fns';

import { cheatsheetQueries } from '@/lib/queries/cheatsheets';
import { authClient } from '@/lib/auth-client';
import { Skeleton } from '@/components/ui/skeleton';
import { ReaderLayout } from '@/components/reader/ReaderLayout';

function relative(value?: string) {
  if (!value) return undefined;
  try {
    return formatDistanceToNow(parseISO(value), { addSuffix: true });
  } catch {
    return undefined;
  }
}

export default function CheatsheetDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const { data: session } = authClient.useSession();
  const isAdmin = (session?.user as { role?: string } | undefined)?.role === 'admin';

  const { data: sheets = [], isLoading } = useQuery(cheatsheetQueries.all());
  const sheet = sheets.find((s) => s.slug === slug);

  const { prevSheet, nextSheet } = useMemo(() => {
    if (!sheets.length || !sheet) return { prevSheet: null, nextSheet: null };
    const currentIndex = sheets.findIndex((s) => s.slug === sheet.slug);
    if (currentIndex === -1) return { prevSheet: null, nextSheet: null };

    const prev = currentIndex > 0 ? sheets[currentIndex - 1] : null;
    const next = currentIndex < sheets.length - 1 ? sheets[currentIndex + 1] : null;

    return {
      prevSheet: prev
        ? {
            title: prev.title,
            href: `/cheatsheets/${prev.slug}`,
            subtitle: 'Previous sheet',
          }
        : null,
      nextSheet: next
        ? {
            title: next.title,
            href: `/cheatsheets/${next.slug}`,
            subtitle: 'Next sheet',
          }
        : null,
    };
  }, [sheets, sheet]);

  if (isLoading) {
    return (
      <div className="w-full space-y-6 pt-4">
        <Skeleton className="h-4 w-40 rounded" />
        <Skeleton className="h-11 w-2/3 max-w-2xl rounded-lg" />
        <Skeleton className="h-4 w-48 rounded" />
        <div className="space-y-4 pt-6 border-t border-border">
          <Skeleton className="h-40 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (!sheet) {
    return (
      <div className="w-full py-20 space-y-4">
        <h2 className="font-display text-2xl font-bold text-foreground">Cheat sheet not found</h2>
        <p className="text-sm text-muted-foreground">
          This reference sheet could not be found or has been moved.
        </p>
        <Link
          href="/cheatsheets"
          className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-emerald-500 text-black text-xs font-semibold hover:bg-emerald-400 transition-colors"
        >
          <ArrowLeft className="size-3.5" />
          <span>Back to cheat sheets</span>
        </Link>
      </div>
    );
  }

  return (
    <>
      <style jsx global>{`
        @media print {
          header, sidebar, nav, aside, .no-print, [role="navigation"] {
            display: none !important;
          }
          body {
            background: #ffffff !important;
            color: #000000 !important;
          }
          main {
            width: 100% !important;
            max-width: 100% !important;
            padding: 0 !important;
            margin: 0 !important;
          }
        }
      `}</style>

      <ReaderLayout
        title={sheet.title}
        category="Cheat Sheets"
        categoryHref="/cheatsheets"
        content={sheet.body || ''}
        updatedAt={relative(sheet.updatedAt || sheet.createdAt)}
        prevItem={prevSheet}
        nextItem={nextSheet}
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full border border-border text-xs font-mono text-foreground hover:border-emerald-500/50 transition-colors cursor-pointer"
            >
              <Printer className="size-3.5 text-emerald-500" />
              <span className="hidden sm:inline">Print / PDF</span>
            </button>

            {isAdmin && (
              <Link
                href="/admin/content/cheatsheets"
                className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full border border-emerald-500/40 text-xs font-mono text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 transition-colors"
              >
                <Edit className="size-3.5" />
                <span className="hidden sm:inline">Edit</span>
              </Link>
            )}
          </div>
        }
      >
        {sheet.tags && sheet.tags.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pb-4 mb-6 border-b border-border/70 text-xs font-mono text-muted-foreground">
            {sheet.tags.map((tag) => (
              <span key={tag} className="text-emerald-600 dark:text-emerald-400">
                #{tag}
              </span>
            ))}
          </div>
        )}
      </ReaderLayout>
    </>
  );
}
