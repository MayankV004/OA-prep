export interface PatternProgressItem {
  title: string;
  slug: string;
  total: number;
  completed: number;
  pct: number;
}

export interface ActivityItem {
  _id: string;
  kind: string;
  entity?: { title?: string; type?: string };
  createdAt: string;
}

export interface ProfileUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  image: string | null;
  role: string;
  bio?: string;
  college?: string;
  github?: string;
  linkedin?: string;
  portfolio?: string;
  createdAt: string;
  lastSeenAt?: string;
}

export interface ProfileStats {
  grandTotalProblems: number;
  grandTotalCompleted: number;
  grandPct: number;
  totalPatternProblems: number;
  completedPatternProblems: number;
  difficultyMix: Record<'Easy' | 'Medium' | 'Hard', { total: number; completed: number }>;
  patternBreakdown: PatternProgressItem[];
  nonStandard: { total: number; completed: number };
  cp: { total: number; completed: number };
  revisionCount: number;
  notesCount: number;
}

export interface ProfileData {
  user: ProfileUser;
  stats: ProfileStats;
  heatmap: Array<{ date: string; count: number }>;
  recentActivity: ActivityItem[];
}

export interface ProfileEditForm {
  name: string;
  phone: string;
  image: string;
  bio: string;
  college: string;
  github: string;
  linkedin: string;
  portfolio: string;
}

export function isGoogleAccountImage(url?: string | null): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim().toLowerCase();
  return (
    trimmed.includes('googleusercontent.com') ||
    trimmed.includes('google.com') ||
    trimmed.includes('ggpht.com')
  );
}

export function initialsOf(name?: string | null, email?: string | null): string {
  const source = name?.trim() || email?.split('@')[0] || '';
  if (!source) return 'OA';
  const parts = source.split(/[\s._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function getCandidateTier(completed: number): { label: string; badgeClass: string } {
  if (completed >= 120) {
    return {
      label: 'Grandmaster Architect',
      badgeClass: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    };
  }
  if (completed >= 60) {
    return {
      label: 'Master Problem Solver',
      badgeClass: 'bg-teal-500/10 text-teal-600 dark:text-teal-400',
    };
  }
  if (completed >= 25) {
    return {
      label: 'Pattern Specialist',
      badgeClass: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
    };
  }
  if (completed >= 10) {
    return {
      label: 'Blueprint Explorer',
      badgeClass: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
    };
  }
  return {
    label: 'Algorithmic Initiate',
    badgeClass: 'bg-surface-sunken dark:bg-white/[0.06] text-muted-foreground',
  };
}

export function formatExternalUrl(url: string): string {
  return url.startsWith('http') ? url : `https://${url}`;
}
