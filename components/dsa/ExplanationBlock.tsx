import { MarkdownView } from '@/components/markdown/View';

export function ExplanationBlock({ text }: { text: string }) {
  if (!text) return null;
  return (
    <section className="py-8 border-b border-border space-y-4">
      <div className="space-y-1">
        <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
          Explanation
        </span>
        <h3 className="font-display text-xl font-bold tracking-tight text-foreground">
          Algorithmic intuition
        </h3>
      </div>
      <div className="leading-relaxed">
        <MarkdownView content={text} />
      </div>
    </section>
  );
}
