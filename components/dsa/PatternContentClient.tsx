'use client';

import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { problemQueries } from '@/lib/queries/problems';
import { PatternData } from '@/types/pattern';
import { VariationAccordionItem } from './VariationAccordionItem';

interface PatternContentClientProps {
  pattern: PatternData;
  htmlBlocks: Record<string, string>;
}

export function PatternContentClient({ pattern, htmlBlocks }: PatternContentClientProps) {
  useEffect(() => {
    if (typeof window !== 'undefined' && pattern?.slug) {
      try {
        localStorage.setItem(
          'bigo_last_pattern',
          JSON.stringify({
            slug: pattern.slug,
            title: pattern.title,
            updatedAt: new Date().toISOString(),
          })
        );
      } catch {
        // Ignore storage errors
      }
    }
  }, [pattern?.slug, pattern?.title]);

  const { data: completedIdsArray = [] } = useQuery({
    ...problemQueries.completedIds('pattern'),
    staleTime: 30_000,
  });

  const completedIdsSet = new Set(completedIdsArray);

  let visibleIdx = 0;

  return (
    <div className="w-full divide-y divide-border border-t border-b border-border">
      {pattern.variations?.map((variationData) => {
        const variationId = variationData._id || variationData.id || '';

        if (
          !variationData.description &&
          !variationData.concept &&
          !variationData.important_details?.length &&
          !variationData.template_code &&
          !variationData.templateCode
        ) {
          return null;
        }

        visibleIdx += 1;

        return (
          <VariationAccordionItem
            key={variationId}
            index={visibleIdx}
            variation={variationData}
            patternSlug={pattern.slug}
            html={htmlBlocks[variationId]}
            completedIds={completedIdsSet}
          />
        );
      })}
    </div>
  );
}
