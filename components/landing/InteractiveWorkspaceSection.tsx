'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'motion/react';
import { Copy, Check, ArrowRight } from 'lucide-react';
import { ScrollReveal } from '@/components/ui/scroll-reveal';
import { CODE_SNIPPETS } from './landing-data';
import { cn } from '@/lib/utils';

type SnippetKey = 'cpp' | 'python' | 'java';

const WORKBENCH_ITEMS: Array<{
  key: SnippetKey;
  pattern: string;
  trigger: string;
  complexity: string;
}> = [
  {
    key: 'cpp',
    pattern: 'Sliding Window',
    trigger: 'Contiguous subarray of fixed or bounded size',
    complexity: 'O(N) time · O(1) space',
  },
  {
    key: 'python',
    pattern: 'Two Pointers',
    trigger: 'Sorted array or shrinking boundary optimization',
    complexity: 'O(N) time · O(1) space',
  },
  {
    key: 'java',
    pattern: 'Graph Coloring (BFS)',
    trigger: 'Two-group conflict or bipartite partition check',
    complexity: 'O(V+E) time · O(V) space',
  },
];

const CAPABILITIES = [
  { label: '19 patterns', detail: 'Grouped by variation' },
  { label: 'C++ / Python / Java', detail: 'In-browser templates' },
  { label: 'Big-O upfront', detail: 'Complexity & triggers' },
  { label: 'Synced progress', detail: 'Notes & completions' },
];

const tokenLineCache = new Map<string, React.ReactNode>();

function highlightCodeLine(line: string): React.ReactNode {
  const cached = tokenLineCache.get(line);
  if (cached) return cached;

  if (line.trim().startsWith('//') || line.trim().startsWith('#')) {
    const res = <span className="text-zinc-500 italic">{line}</span>;
    tokenLineCache.set(line, res);
    return res;
  }

  if (line.trim().startsWith('#include') || line.trim().startsWith('import ')) {
    const parts = line.split(/(#include|import)/);
    const res = (
      <>
        <span className="text-emerald-400 font-semibold">{parts[1]}</span>
        <span className="text-amber-300">{parts[2]}</span>
      </>
    );
    tokenLineCache.set(line, res);
    return res;
  }

  const tokens = line.split(
    /(\b(?:int|const|return|for|while|if|else|def|public|class|boolean|new|continue|size_t|void)\b|\b(?:std|vector|list|Queue|LinkedList|Solution|accumulate|max|min|len)\b|\b(?:maxSumSubarray|maxArea|isBipartite)\b|\b\d+\b|[-+*\/=<>!&|?:;,.(){}\[\]]+|[ \t]+|[A-Za-z_][A-Za-z0-9_]*)/g
  );

  const res = (
    <>
      {tokens.map((token, idx) => {
        if (!token) return null;
        if (/^(int|const|return|for|while|if|else|def|public|class|boolean|new|continue|size_t|void)$/.test(token)) {
          return <span key={idx} className="text-emerald-400 font-semibold">{token}</span>;
        }
        if (/^(std|vector|list|Queue|LinkedList|Solution|accumulate|max|min|len)$/.test(token)) {
          return <span key={idx} className="text-teal-300">{token}</span>;
        }
        if (/^(maxSumSubarray|maxArea|isBipartite)$/.test(token)) {
          return <span key={idx} className="text-emerald-200 font-semibold">{token}</span>;
        }
        if (/^\d+$/.test(token)) {
          return <span key={idx} className="text-amber-300">{token}</span>;
        }
        if (/^[-+*\/=<>!&|?:;,.(){}\[\]]+$/.test(token)) {
          return <span key={idx} className="text-zinc-500">{token}</span>;
        }
        return <span key={idx} className="text-zinc-200">{token}</span>;
      })}
    </>
  );
  tokenLineCache.set(line, res);
  return res;
}

export function InteractiveWorkspaceSection() {
  const [activeTab, setActiveTab] = useState<SnippetKey>('cpp');
  const [copied, setCopied] = useState(false);

  const snippet = CODE_SNIPPETS[activeTab];

  const handleCopyCode = () => {
    navigator.clipboard.writeText(snippet.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <section className="py-20 sm:py-28 px-4 sm:px-6 lg:px-8 border-y border-border/70 bg-surface-sunken/30">
      <div className="max-w-6xl mx-auto space-y-10">
        {/* Top header row + compact CTA */}
        <ScrollReveal direction="up" delay={0.08}>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
            <div className="space-y-2.5 max-w-xl">
              <h2 className="text-3xl sm:text-5xl font-display font-bold tracking-tight leading-[1.08] text-foreground">
                Learn variations, not tricks.
              </h2>
              <p className="text-muted-foreground text-base sm:text-lg">
                Pick a trigger, inspect the invariant, ship clean code in your language.
              </p>
            </div>
            <Link
              href="/dsa"
              className="group self-start sm:self-auto inline-flex items-center gap-2 whitespace-nowrap px-6 py-2.5 rounded-full text-sm font-semibold bg-emerald-500 hover:bg-emerald-400 text-black transition-colors active:scale-[0.98]"
            >
              <span>Start free</span>
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </ScrollReveal>

        {/* Full-width interactive split workbench */}
        <ScrollReveal direction="up" delay={0.14}>
          <div className="rounded-2xl border border-border bg-card overflow-hidden grid grid-cols-1 lg:grid-cols-12">
            {/* Left selector rail */}
            <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-border flex flex-col divide-y divide-border/70">
              {WORKBENCH_ITEMS.map((item) => {
                const isActive = activeTab === item.key;
                const itemSnippet = CODE_SNIPPETS[item.key];
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.key);
                      setCopied(false);
                    }}
                    className={cn(
                      'relative text-left px-5 sm:px-6 py-5 transition-colors cursor-pointer flex-1',
                      isActive ? 'bg-surface-sunken/80' : 'hover:bg-surface-sunken/40'
                    )}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="workbench-active-bar"
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                        className="absolute left-0 inset-y-0 w-0.5 bg-emerald-500"
                      />
                    )}
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-sm font-bold text-foreground">
                        {item.pattern}
                      </span>
                      <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
                        {itemSnippet.lang}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {item.trigger}
                    </p>
                    <p className="text-[11px] font-mono text-muted-foreground/80 mt-2">
                      {item.complexity}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Right code viewport (always obsidian-emerald for readable syntax in both themes) */}
            <div className="lg:col-span-8 bg-[#0a1410] text-zinc-100 flex flex-col min-w-0">
              <div className="flex items-center justify-between gap-3 px-5 py-3 border-b border-emerald-500/15">
                <span className="text-xs font-mono text-zinc-300 truncate">
                  {snippet.file}
                </span>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="hidden sm:inline text-[11px] font-mono text-zinc-500">
                    {snippet.stats}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-mono text-zinc-300 hover:text-white bg-white/[0.06] hover:bg-white/[0.1] transition-colors cursor-pointer"
                    aria-label="Copy code"
                  >
                    {copied ? (
                      <>
                        <Check className="size-3 text-emerald-400" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="size-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="p-5 sm:p-6 overflow-x-auto min-h-[290px] flex-1">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeTab}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                    className="font-mono text-xs sm:text-[13px] leading-relaxed"
                  >
                    {snippet.code.split('\n').map((line, idx) => (
                      <div key={idx} className="flex">
                        <span className="w-7 shrink-0 text-right pr-4 text-zinc-600 select-none text-[11px] tabular-nums">
                          {idx + 1}
                        </span>
                        <span className="whitespace-pre">{highlightCodeLine(line)}</span>
                      </div>
                    ))}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </ScrollReveal>

        {/* Quiet 4-column hairline capability strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 pt-2">
          {CAPABILITIES.map((cap) => (
            <div key={cap.label} className="border-t border-border/70 pt-3">
              <div className="text-sm font-semibold text-foreground">{cap.label}</div>
              <div className="text-xs text-muted-foreground mt-0.5">{cap.detail}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
