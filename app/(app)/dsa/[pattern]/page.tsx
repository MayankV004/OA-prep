import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

import { TemplateCodeBlock } from '@/components/dsa/TemplateCodeBlock';
import { ExplanationBlock } from '@/components/dsa/ExplanationBlock';
import { PatternContentClient } from '@/components/dsa/PatternContentClient';
import { highlightCode } from '@/lib/shiki';
import dbConnect from '@/lib/db';
import { Pattern } from '@/models';
import { MarkdownView } from '@/components/markdown/View';

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ pattern: string }>;
}): Promise<Metadata> {
  const { pattern: slug } = await params;
  const siteUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://bigoprep.tech';

  try {
    await dbConnect();
    interface LeanPatternMeta {
      title: string;
      description?: string;
      concept?: string;
      timeComplexity?: string;
      spaceComplexity?: string;
    }
    const pattern = await Pattern.findOne({ slug })
      .select('title description concept timeComplexity spaceComplexity')
      .lean<LeanPatternMeta | null>();

    if (!pattern) {
      return { title: 'Pattern Not Found' };
    }

    const title = `${pattern.title} - DSA Pattern Breakdown & Variations`;
    const description =
      pattern.concept?.slice(0, 160) ||
      pattern.description?.slice(0, 160) ||
      `Master the ${pattern.title} algorithmic pattern, code templates, and problem variations for coding interviews.`;

    return {
      title,
      description,
      alternates: { canonical: `${siteUrl}/dsa/${slug}` },
      openGraph: {
        title: `${pattern.title} | BigO DSA Patterns`,
        description,
        url: `${siteUrl}/dsa/${slug}`,
        type: 'article',
      },
      twitter: {
        card: 'summary',
        title: `${pattern.title} Pattern Breakdown`,
        description,
      },
    };
  } catch {
    return { title: 'DSA Pattern Details' };
  }
}

export default async function DSAPatternPage({
  params,
}: {
  params: Promise<{ pattern: string }>;
}) {
  const { pattern: slug } = await params;

  await dbConnect();
  const patternDoc = await Pattern.findOne({ slug }).lean();
  const pattern = patternDoc ? JSON.parse(JSON.stringify(patternDoc)) : null;

  if (!pattern) {
    notFound();
  }

  const baseTemplateHtml = pattern.templateCode
    ? await highlightCode(pattern.templateCode, 'java')
    : '';

  const htmlBlocks: Record<string, string> = {};
  const variations: Array<{
    _id?: string;
    id?: string;
    variation?: string;
    title?: string;
    templateCode?: string;
    template_code?: string;
    problems?: unknown[];
  }> = pattern.variations || [];

  if (variations.length > 0) {
    const variationHighlights = await Promise.all(
      variations.map(async (v) => {
        const code = v.templateCode || v.template_code;
        if (code) {
          const html = await highlightCode(code, 'java');
          return { id: v._id || v.id || '', html };
        }
        return null;
      })
    );

    for (const item of variationHighlights) {
      if (item && item.id) {
        htmlBlocks[item.id] = item.html;
      }
    }
  }

  const totalProblems = variations.reduce(
    (acc: number, v) => acc + (v.problems?.length || 0),
    0
  );

  const siteUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://bigoprep.tech';

  const patternJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    '@id': `${siteUrl}/dsa/${slug}#article`,
    headline: `${pattern.title} - Algorithmic Pattern Guide & Variations`,
    description:
      pattern.concept ||
      pattern.description ||
      `Master the ${pattern.title} pattern for coding interviews.`,
    inLanguage: 'en-US',
    learningResourceType: 'Algorithm Pattern Blueprint',
    educationalLevel: 'Intermediate to Advanced',
    about: [
      {
        '@type': 'Thing',
        name: pattern.title,
        description: pattern.concept,
      },
      ...(pattern.timeComplexity
        ? [
            {
              '@type': 'PropertyValue',
              name: 'Time Complexity',
              value: pattern.timeComplexity,
            },
          ]
        : []),
      ...(pattern.spaceComplexity
        ? [
            {
              '@type': 'PropertyValue',
              name: 'Space Complexity',
              value: pattern.spaceComplexity,
            },
          ]
        : []),
    ],
    keywords: [
      pattern.title,
      'DSA Pattern',
      'Algorithmic Optimization',
      ...(pattern.useCases || []),
    ].join(', '),
    hasPart: variations.map((v) => ({
      '@type': 'HowTo',
      name: v.variation || v.title,
      description: `Implementation variation for ${pattern.title}`,
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(patternJsonLd) }}
      />
      <div className="w-full pb-24 space-y-10">
        {/* ── Header band ───────────────────────────────────────────── */}
        <header className="pt-2 pb-8 border-b border-border space-y-5">
          <Link
            href="/dsa"
            className="inline-flex items-center gap-1.5 text-xs font-mono text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
          >
            <ArrowLeft className="size-3.5" />
            <span>DSA patterns</span>
          </Link>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-2">
              <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-[-0.03em] leading-[1.05] text-foreground">
                {pattern.title}
              </h1>
              <p className="text-xs font-mono text-muted-foreground tabular-nums">
                {variations.length} variation{variations.length !== 1 ? 's' : ''} · {totalProblems}{' '}
                problem{totalProblems !== 1 ? 's' : ''}
              </p>
            </div>

            {(pattern.timeComplexity || pattern.spaceComplexity) && (
              <div className="flex items-center gap-6 font-mono text-xs border-l-0 lg:border-l lg:border-border/70 lg:pl-6">
                {pattern.timeComplexity && (
                  <div className="space-y-0.5">
                    <span className="block text-[10px] text-muted-foreground">Time</span>
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                      {pattern.timeComplexity}
                    </span>
                  </div>
                )}
                {pattern.spaceComplexity && (
                  <div className="space-y-0.5">
                    <span className="block text-[10px] text-muted-foreground">Space</span>
                    <span className="font-semibold text-foreground">
                      {pattern.spaceComplexity}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {pattern.useCases?.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-muted-foreground">
              {(pattern.useCases as string[]).map((tag, i) => (
                <span key={tag} className="inline-flex items-center gap-3">
                  {i > 0 && <span className="text-border">·</span>}
                  <span>{tag}</span>
                </span>
              ))}
            </div>
          )}

          {/* Minimal anchor navigation */}
          <nav
            aria-label="Pattern sections"
            className="flex items-center gap-6 overflow-x-auto pt-4 border-t border-border/70 text-xs font-mono"
          >
            {(pattern.description || pattern.concept) && (
              <a
                href="#concept"
                className="text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors whitespace-nowrap"
              >
                Concept
              </a>
            )}
            {pattern.important_details?.length > 0 && (
              <a
                href="#details"
                className="text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors whitespace-nowrap"
              >
                Key details
              </a>
            )}
            {pattern.templateCode && (
              <a
                href="#template"
                className="text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors whitespace-nowrap"
              >
                Template
              </a>
            )}
            {variations.length > 0 && (
              <a
                href="#variations"
                className="text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors whitespace-nowrap"
              >
                Variations ({variations.length})
              </a>
            )}
          </nav>
        </header>

        {/* ── Cardless editorial body ───────────────────────────────── */}
        <div>
          {(pattern.description || pattern.concept) && (
            <section id="concept" className="scroll-mt-24 pb-10 border-b border-border space-y-4">
              <div className="space-y-1">
                <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
                  Intuition
                </span>
                <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
                  Concept &amp; mental model
                </h2>
              </div>
              <MarkdownView content={pattern.description || pattern.concept} />
            </section>
          )}

          {pattern.important_details && pattern.important_details.length > 0 && (
            <section id="details" className="scroll-mt-24 py-10 border-b border-border space-y-4">
              <div className="space-y-1">
                <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
                  Checkpoints
                </span>
                <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
                  Key implementation nuances
                </h2>
              </div>
              <ul className="divide-y divide-border/60 border-t border-b border-border/60">
                {pattern.important_details.map((detail: string, idx: number) => (
                  <li key={idx} className="flex items-start gap-4 py-3.5 text-sm">
                    <span className="font-mono text-[11px] text-muted-foreground/70 tabular-nums pt-0.5 shrink-0">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="flex-1 text-foreground/90 leading-relaxed [&_p]:my-0">
                      <MarkdownView content={detail} />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {pattern.other_relevant_details && (
            <section className="py-8 border-b border-border space-y-3">
              <span className="text-[11px] font-mono text-muted-foreground">
                Additional notes
              </span>
              <MarkdownView content={pattern.other_relevant_details} />
            </section>
          )}

          {pattern.templateCode && (
            <section id="template" className="scroll-mt-24 py-10 border-b border-border space-y-3">
              <div className="space-y-1">
                <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
                  Blueprint
                </span>
                <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
                  Universal template
                </h2>
                <p className="text-sm text-muted-foreground">
                  Reusable skeleton for quick recall during timed assessments.
                </p>
              </div>
              <TemplateCodeBlock code={pattern.templateCode} html={baseTemplateHtml} />
            </section>
          )}

          {pattern.explanation && <ExplanationBlock text={pattern.explanation} />}

          {variations.length > 0 && (
            <section id="variations" className="scroll-mt-24 pt-10 space-y-6">
              <div className="space-y-1">
                <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
                  Practice sets
                </span>
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                  Variations ({variations.length})
                </h2>
                <p className="text-sm text-muted-foreground">
                  Apply this template across distinct interview twists and problem sets.
                </p>
              </div>

              <PatternContentClient pattern={pattern} htmlBlocks={htmlBlocks} />
            </section>
          )}
        </div>
      </div>
    </>
  );
}
