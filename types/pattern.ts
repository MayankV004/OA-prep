export interface PatternProblem {
  _id?: string | { toString(): string };
  id?: string;
  name?: string;
  title?: string;
  difficulty?: 'Easy' | 'Medium' | 'Hard' | string;
  platform?: string;
  link?: string;
  url?: string;
  priority?: string;
  company_tags?: string[];
  completed?: boolean;
  revision?: boolean;
  userNotes?: string;
  notes?: string;
}

export interface PatternVariation {
  id?: string;
  _id?: string;
  variation?: string;
  title?: string;
  description?: string;
  concept?: string;
  templateCode?: string;
  template_code?: string;
  important_details?: string[];
  other_relevant_details?: string;
  problems?: PatternProblem[];
}

export interface PatternData {
  _id?: string;
  slug: string;
  title: string;
  description: string;
  timeComplexity?: string;
  spaceComplexity?: string;
  useCases?: string[];
  concept?: string;
  templateCode?: string;
  explanation?: string;
  important_details?: string[];
  other_relevant_details?: string;
  variations: PatternVariation[];
}
