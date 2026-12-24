import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { formatDistanceToNow, parseISO } from 'date-fns';
import type { Cheatsheet } from '@/types/cheatsheet';

interface CheatsheetCardProps {
  sheet: Cheatsheet;
  index?: number;
}

export function CheatsheetCard({ sheet, index }: CheatsheetCardProps) {
  const updatedText = (() => {
    try {
      return formatDistanceToNow(parseISO(sheet.updatedAt), { addSuffix: true });
    } catch {
      return 'Recently';
    }
  })();

  return (
    <Link
      href={`/cheatsheets/${sheet.slug}`}
      className="group relative flex flex-col justify-between p-5 rounded-xl border border-border bg-card hover:border-emerald-500/55 transition-colors overflow-hidden"
    >
      <div className="space-y-3.5">
        <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
          <span className="text-emerald-600 dark:text-emerald-400 font-semibold tabular-nums">
            {index !== undefined ? String(index + 1).padStart(2, '0') : 'REF'}
          </span>
          <span className="text-muted-foreground">{updatedText}</span>
        </div>

        <div className="space-y-1.5">
          <h2 className="font-display text-lg font-bold tracking-tight text-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors line-clamp-1">
            {sheet.title}
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed line-clamp-2">
            Syntax, complexities, and key patterns for {sheet.title}.
          </p>
        </div>

        {sheet.tags && sheet.tags.length > 0 && (
          <p className="text-[11px] font-mono text-muted-foreground/80 line-clamp-1">
            {sheet.tags.slice(0, 4).map((t) => `#${t}`).join('  ')}
            {sheet.tags.length > 4 ? `  +${sheet.tags.length - 4}` : ''}
          </p>
        )}
      </div>

      <div className="mt-5 pt-3 border-t border-border/60 flex items-center justify-between text-xs font-medium text-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
        <span>Open sheet</span>
        <ArrowUpRight className="size-3.5 text-emerald-500 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      </div>

      <div className="absolute inset-x-0 bottom-0 h-[2px] bg-emerald-500/0 group-hover:bg-emerald-500 transition-colors" />
    </Link>
  );
}
