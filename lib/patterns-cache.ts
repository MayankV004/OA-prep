import dbConnect from '@/lib/db';
import { withCache } from '@/lib/cache';
import { Pattern } from '@/models';

export interface PatternIndexSummary {
  _id: string;
  title: string;
  slug: string;
  timeComplexity?: string;
  spaceComplexity?: string;
  useCases?: string[];
  description?: string;
  variationCount: number;
  problemCount: number;
}

export interface PatternCatalogEntry {
  title: string;
  slug: string;
  problems: Array<{ id: string; difficulty: 'Easy' | 'Medium' | 'Hard' }>;
}

const TTL_SECONDS = 300; // 5 minutes (L1 memory + L2 Redis)

/**
 * Lightweight projection for /dsa roadmap cards — excludes template_code,
 * concept markdown, and embedded problem arrays from the RSC payload.
 */
export function getPatternIndexSummaries(): Promise<PatternIndexSummary[]> {
  return withCache<PatternIndexSummary[]>('global:patternIndexSummaries', TTL_SECONDS, async () => {
    await dbConnect();
    const patterns = await Pattern.find()
      .select('title slug timeComplexity spaceComplexity useCases description variations.problems._id')
      .sort({ title: 1 })
      .lean();

    return patterns.map((p) => {
      const variations = p.variations || [];
      const problemCount = variations.reduce(
        (acc, v) => acc + (v.problems?.length || 0),
        0
      );
      return {
        _id: String(p._id),
        title: p.title,
        slug: p.slug,
        timeComplexity: p.timeComplexity || '',
        spaceComplexity: p.spaceComplexity || '',
        useCases: p.useCases || [],
        description: p.description || '',
        variationCount: variations.length,
        problemCount,
      };
    });
  });
}

/**
 * Minimal catalog used by /api/problems/progress and /api/profile to compute
 * per-pattern completion and difficulty breakdowns without re-scanning full Pattern docs.
 */
export function getPatternStatsCatalog(): Promise<PatternCatalogEntry[]> {
  return withCache<PatternCatalogEntry[]>('global:patternStatsCatalog', TTL_SECONDS, async () => {
    await dbConnect();
    const patterns = await Pattern.find()
      .select('title slug variations.problems._id variations.problems.difficulty')
      .sort({ title: 1 })
      .lean();

    return patterns.map((p) => {
      const problems: Array<{ id: string; difficulty: 'Easy' | 'Medium' | 'Hard' }> = [];
      for (const v of p.variations || []) {
        for (const prob of v.problems || []) {
          if (prob._id) {
            problems.push({
              id: String(prob._id),
              difficulty: (prob.difficulty || 'Easy') as 'Easy' | 'Medium' | 'Hard',
            });
          }
        }
      }
      return { title: p.title, slug: p.slug, problems };
    });
  });
}
