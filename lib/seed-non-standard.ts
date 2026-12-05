import { NonStandardProblem } from '@/models';
import {
  getNonStandardCategories,
  parseProblemDifficulty,
  generateProblemUrl,
  formatProblemNotes,
} from './non-standard-dsa';

interface SeedNonStandardDoc {
  userId: string;
  kind: 'nonstandard';
  title: string;
  bucket: string;
  url: string;
  difficulty: ReturnType<typeof parseProblemDifficulty>;
  notes: string;
  platform: string;
  tags: string[];
  completed: boolean;
}

export async function seedNonStandardForUser(userId: string) {
  const categories = getNonStandardCategories();
  const docsToInsert: SeedNonStandardDoc[] = [];

  for (const cat of categories) {
    for (const prob of cat.problems) {
      docsToInsert.push({
        userId,
        kind: 'nonstandard',
        title: prob.name,
        bucket: cat.category,
        url: generateProblemUrl(prob.name, prob.source, prob.platform),
        difficulty: parseProblemDifficulty(prob.platform),
        notes: formatProblemNotes(prob),
        platform: prob.platform,
        tags: ['nonstandard', cat.slug],
        completed: false,
      });
    }
  }

  if (docsToInsert.length > 0) {
    await NonStandardProblem.insertMany(docsToInsert, { ordered: false }).catch(() => {});
  }
}
