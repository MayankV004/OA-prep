import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { notFound } from 'next/navigation';
import dbConnect from '@/lib/db';
import { Pattern } from '@/models';
import PracticePageClient from '@/components/dsa/PracticePageClient';

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ pattern: string; variation: string }>;
}): Promise<Metadata> {
  const { pattern: patternSlug, variation: variationId } = await params;
  const siteUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://bigoprep.tech';

  try {
    await dbConnect();
    interface PracticePatternLean {
      title: string;
      variations?: Array<{
        _id?: { toString(): string };
        id?: string;
        variation?: string;
        title?: string;
      }>;
    }
    const pattern = await Pattern.findOne({ slug: patternSlug }).lean<PracticePatternLean | null>();

    if (!pattern) return { title: 'Practice Session' };

    const variation = (pattern.variations || []).find(
      (v) => (v._id?.toString() || v.id?.toString()) === variationId
    );

    const varTitle = variation?.variation || variation?.title || 'Practice Session';
    const title = `${varTitle} - ${pattern.title} Practice`;
    const description = `Interactive coding practice for ${varTitle} under the ${pattern.title} pattern. Solve high-frequency interview problems with pattern templates.`;

    return {
      title,
      description,
      alternates: {
        canonical: `${siteUrl}/dsa/${patternSlug}/${variationId}/practice`,
      },
      openGraph: {
        title: `${title} | BigO`,
        description,
        url: `${siteUrl}/dsa/${patternSlug}/${variationId}/practice`,
        type: 'article',
      },
    };
  } catch {
    return { title: 'Practice Session' };
  }
}

export default async function PracticePage({
  params,
}: {
  params: Promise<{ pattern: string; variation: string }>;
}) {
  const { pattern: patternSlug, variation: variationId } = await params;

  await dbConnect();
  const patternDoc = await Pattern.findOne({ slug: patternSlug }).lean();
  const pattern = patternDoc ? JSON.parse(JSON.stringify(patternDoc)) : null;

  if (!pattern) notFound();

  interface SerializedVariation {
    _id?: string;
    id?: string;
    variation?: string;
    title?: string;
    problems?: Array<{
      _id?: string;
      id?: string;
      name: string;
      difficulty: 'Easy' | 'Medium' | 'Hard';
      platform: string;
      link: string;
      priority?: string;
      company_tags?: string[];
    }>;
  }

  const variation = ((pattern.variations || []) as SerializedVariation[]).find(
    (v) => (v._id?.toString() || v.id?.toString()) === variationId
  );

  if (!variation) notFound();

  const problems = (variation.problems || []).map((p) => ({
    _id: p._id?.toString() || p.id?.toString() || '',
    name: p.name,
    difficulty: p.difficulty,
    platform: p.platform || 'LeetCode',
    link: p.link || '',
    priority: p.priority,
    company_tags: p.company_tags || [],
  }));

  const varTitle = variation.variation || variation.title || '';

  return (
    <div className="w-full pb-24 space-y-8">
      <header className="pt-2 pb-8 border-b border-border space-y-3">
        <Link
          href={`/dsa/${patternSlug}`}
          className="inline-flex items-center gap-1.5 text-xs font-mono text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
        >
          <ArrowLeft className="size-3.5" />
          <span>{pattern.title}</span>
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.03em] leading-[1.06] text-foreground">
              {varTitle}
            </h1>
            <p className="text-xs font-mono text-muted-foreground tabular-nums">
              {problems.length} problem{problems.length !== 1 ? 's' : ''} · practice checklist
            </p>
          </div>
        </div>
      </header>

      <PracticePageClient
        problems={problems}
        patternTitle={pattern.title}
        variationTitle={varTitle}
      />
    </div>
  );
}
