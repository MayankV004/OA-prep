'use client';

import { use } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { ProblemTable } from '@/components/problem/ProblemTable';
import { getNonStandardCategoryBySlug, slugToBucketName } from '@/lib/non-standard-dsa';

export default function NonStandardBucketPage({
  params,
}: {
  params: Promise<{ bucket: string }>;
}) {
  const { bucket: slug } = use(params);
  const category = getNonStandardCategoryBySlug(slug);
  const bucketName = category ? category.category : slugToBucketName(slug);
  const title = category ? category.shortName : bucketName;
  const description =
    category?.note ||
    'Ad-hoc, constructive, geometric, and math-insight problems in this category.';

  return (
    <div className="w-full pb-20 space-y-8">
      <header className="pt-2 pb-8 border-b border-border space-y-4">
        <Link
          href="/non-standard"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
        >
          <ArrowLeft className="size-3.5" />
          <span>Non-standard DSA</span>
        </Link>

        <div className="space-y-1.5">
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-[-0.03em] leading-[1.05] text-foreground">
            {title}
          </h1>
          <p className="text-xs font-mono text-emerald-600 dark:text-emerald-400">
            {bucketName}
          </p>
        </div>

        {description && (
          <p className="border-l-2 border-emerald-500/70 pl-4 py-0.5 text-sm text-muted-foreground max-w-[72ch] leading-relaxed">
            {description}
          </p>
        )}
      </header>

      <section className="w-full">
        <ProblemTable kind="nonstandard" group={bucketName} groupLabel={title} />
      </section>
    </div>
  );
}
