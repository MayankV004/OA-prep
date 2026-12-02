'use client';

import { Copy, FileDown, Terminal } from 'lucide-react';
import { toast } from 'sonner';
import { MarkdownView } from '@/components/markdown/View';
import { downloadTextFile } from '@/lib/cp/testcaseParser';
import { cn } from '@/lib/utils';
import type { AssessmentProblem } from '../_types';

interface ProblemStatementPaneProps {
  slug: string;
  problem: AssessmentProblem;
  problemIndex: number;
  totalProblems: number;
}

export function ProblemStatementPane({
  slug,
  problem,
  problemIndex,
  totalProblems,
}: ProblemStatementPaneProps) {
  const handleCopyStdin = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('Input copied to clipboard!');
  };

  const handleDownloadSampleTxt = (text: string, index: number) => {
    downloadTextFile(text, `${slug}_problem_${problemIndex + 1}_sample_${index + 1}_input.txt`);
    toast.success(`Downloaded sample #${index + 1} input.txt!`);
  };

  const handleDownloadAllSamples = () => {
    if (!problem.visibleTestCases.length) return;
    const content = problem.visibleTestCases
      .map(
        (tc, idx) =>
          `=== SAMPLE CASE ${idx + 1} ===\n--- INPUT ---\n${tc.input}\n--- EXPECTED OUTPUT ---\n${tc.expectedOutput}\n`
      )
      .join('\n');
    downloadTextFile(content, `${slug}_problem_${problemIndex + 1}_all_samples.txt`);
    toast.success('Downloaded all sample testcases (.txt)!');
  };

  return (
    <div className="w-full lg:w-[45%] border-r border-border/70 flex flex-col overflow-y-auto bg-card/10">
      <div className="p-6 space-y-6">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-2xs font-mono font-bold uppercase tracking-wider text-muted-foreground">
              Problem {problemIndex + 1} of {totalProblems}
            </span>
            <span
              className={cn(
                'px-2.5 py-0.5 rounded-md text-2xs font-bold uppercase font-mono',
                problem.difficulty === 'Easy' && 'text-emerald-400 bg-emerald-500/10',
                problem.difficulty === 'Medium' && 'text-amber-400 bg-amber-500/10',
                problem.difficulty === 'Hard' && 'text-red-400 bg-red-500/10'
              )}
            >
              {problem.difficulty} • {problem.score} pts
            </span>
          </div>
          <h2 className="text-xl font-bold text-foreground">{problem.title}</h2>
          <div className="text-xs font-mono text-primary font-medium">{problem.patternTag}</div>
        </div>

        <div className="text-foreground/90 leading-relaxed font-normal">
          <MarkdownView content={problem.description} variant="exam" allowCopy={false} />
        </div>

        <div className="space-y-3 pt-4 border-t border-border/40">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5">
              <Terminal className="size-3.5 text-primary" />
              Sample Test Cases ({problem.visibleTestCases.length} Visible)
            </h4>
            {problem.visibleTestCases.length > 0 && (
              <button
                type="button"
                onClick={handleDownloadAllSamples}
                className="inline-flex items-center gap-1 text-2xs font-mono text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                <FileDown className="size-3" />
                Download All (.txt)
              </button>
            )}
          </div>

          <div className="space-y-3">
            {problem.visibleTestCases.map((tc, i) => (
              <div
                key={i}
                className="rounded-xl bg-card border border-border/70 overflow-hidden text-xs shadow-2xs font-mono"
              >
                <div className="px-3.5 py-2 bg-card/80 border-b border-border/50 flex items-center justify-between text-2xs">
                  <span className="font-bold text-foreground">Sample #{i + 1}</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopyStdin(tc.input)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                      title="Copy standard input"
                    >
                      <Copy className="size-2.5" />
                      Copy Stdin
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadSampleTxt(tc.input, i)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                      title="Download as input.txt"
                    >
                      <FileDown className="size-2.5" />
                      .txt
                    </button>
                  </div>
                </div>

                <div className="p-3.5 space-y-2.5">
                  <div className="space-y-1">
                    <div className="text-2xs text-muted-foreground uppercase font-semibold">
                      Standard Input (stdin):
                    </div>
                    <pre className="p-2 rounded-lg bg-[#090D12] text-foreground font-mono text-xs overflow-x-auto whitespace-pre-wrap leading-relaxed border border-border/40">
                      {tc.input}
                    </pre>
                  </div>

                  <div className="space-y-1">
                    <div className="text-2xs text-muted-foreground uppercase font-semibold">
                      Standard Output (stdout):
                    </div>
                    <pre className="p-2 rounded-lg bg-[#090D12] text-primary font-mono text-xs overflow-x-auto whitespace-pre-wrap leading-relaxed border border-border/40">
                      {tc.expectedOutput}
                    </pre>
                  </div>

                  {tc.explanation && (
                    <div className="text-2xs text-muted-foreground italic pt-1 border-t border-border/30">
                      <span className="font-semibold text-foreground/80 not-italic">Note: </span>
                      {tc.explanation}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
