'use client';

import { use } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { ProblemTable } from '@/components/problem/ProblemTable';

function slugToPlatform(slug: string) {
  const map: Record<string, string> = {
    codeforces: 'Codeforces',
    'leetcode-contest': 'LeetCode Contest',
    atcoder: 'AtCoder',
    codechef: 'CodeChef',
  };
  return map[slug] ?? slug;
}

export default function CPPlatformPage({ params }: { params: Promise<{ platform: string }> }) {
  const { platform: slug } = use(params);
  const platformName = slugToPlatform(slug);

  return (
    <div className="max-w-7xl mx-auto w-full pb-20 space-y-8">
      <header className="pt-2 pb-8 border-b border-border space-y-3">
        <Link
          href="/cp"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
        >
          <ArrowLeft className="size-3.5" />
          <span>Competitive programming</span>
        </Link>

        <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-[-0.03em] leading-[1.05] text-foreground">
          {platformName}
        </h1>
        <p className="text-sm sm:text-base text-muted-foreground max-w-[54ch] leading-relaxed">
          Contest problem archives, rated challenges, and benchmark difficulty targets.
        </p>
      </header>

      <section>
        <ProblemTable kind="cp" group={platformName} groupLabel={platformName} showRating />
      </section>
    </div>
  );
}
