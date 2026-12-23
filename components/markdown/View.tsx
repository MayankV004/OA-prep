'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import ReactMarkdown, { type Components, type ExtraProps } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeSanitize from 'rehype-sanitize';
import { visit } from 'unist-util-visit';
import {
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  Hash,
  WrapText,
} from 'lucide-react';

import { sanitizeSchema } from '@/lib/markdown/sanitize';
import { cn } from '@/lib/utils';
import { Mermaid } from './Mermaid';

const InsidePreContext = createContext<boolean>(false);
const InsideCodeTabsContext = createContext<boolean>(false);

interface MarkdownConfig {
  allowCopy: boolean;
  variant: 'default' | 'exam';
}

const MarkdownConfigContext = createContext<MarkdownConfig>({
  allowCopy: true,
  variant: 'default',
});

/* ── Shared heading slugging & TOC extraction (skips fenced code blocks) ─ */
export interface MarkdownHeading {
  id: string;
  title: string;
  level: number;
}

export function slugifyHeading(text: string): string {
  const slug = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  return slug || 'section';
}

export function extractMarkdownHeadings(content: string): MarkdownHeading[] {
  if (!content) return [];
  const lines = content.split('\n');
  const headings: MarkdownHeading[] = [];
  const idCounts = new Map<string, number>();
  let inFence = false;
  let fenceChar = '';

  for (const line of lines) {
    const trimmed = line.trimStart();
    const fenceMatch = trimmed.match(/^(`{3,}|~{3,})/);
    if (fenceMatch) {
      const char = fenceMatch[1][0];
      if (!inFence) {
        inFence = true;
        fenceChar = char;
      } else if (char === fenceChar) {
        inFence = false;
        fenceChar = '';
      }
      continue;
    }

    if (inFence) continue;

    const match = line.match(/^(#{2,3})\s+(.+)$/);
    if (match) {
      const level = match[1].length;
      const rawTitle = match[2].replace(/[*_~`]/g, '').trim();
      if (!rawTitle) continue;
      const baseId = slugifyHeading(rawTitle);
      const count = idCounts.get(baseId) || 0;
      const uniqueId = count === 0 ? baseId : `${baseId}-${count}`;
      idCounts.set(baseId, count + 1);
      headings.push({ id: uniqueId, title: rawTitle, level });
    }
  }

  return headings;
}

/* ── Preferred code-tab language store (synced across all blocks) ───────── */
const PREFERRED_LANG_KEY = 'bigo:preferred-code-lang';
const langListeners = new Set<() => void>();
let preferredLangCache: string | null | undefined = undefined;

function canonicalLang(raw: string): string {
  const lower = (raw || '').trim().toLowerCase();
  switch (lower) {
    case 'cpp':
    case 'c++':
    case 'cc':
    case 'cxx':
      return 'cpp';
    case 'python':
    case 'python3':
    case 'py':
      return 'python';
    case 'typescript':
    case 'ts':
      return 'typescript';
    case 'javascript':
    case 'js':
      return 'javascript';
    case 'csharp':
    case 'c#':
    case 'cs':
      return 'csharp';
    case 'go':
    case 'golang':
      return 'go';
    case 'rust':
    case 'rs':
      return 'rust';
    case 'kotlin':
    case 'kt':
      return 'kotlin';
    default:
      return lower;
  }
}

function getPreferredLang(): string | null {
  if (preferredLangCache !== undefined) return preferredLangCache;
  if (typeof window === 'undefined') return null;
  try {
    preferredLangCache = window.localStorage.getItem(PREFERRED_LANG_KEY);
    return preferredLangCache;
  } catch {
    preferredLangCache = null;
    return null;
  }
}

function setPreferredLang(lang: string) {
  const normalized = canonicalLang(lang);
  if (!normalized) return;
  preferredLangCache = normalized;
  try {
    window.localStorage.setItem(PREFERRED_LANG_KEY, normalized);
  } catch {
    // Ignore storage quota / privacy mode failures
  }
  langListeners.forEach((listener) => listener());
}

function subscribePreferredLang(listener: () => void): () => void {
  langListeners.add(listener);
  return () => {
    langListeners.delete(listener);
  };
}

function usePreferredCodeLang(): [string | null, (lang: string) => void] {
  const lang = React.useSyncExternalStore(
    subscribePreferredLang,
    getPreferredLang,
    () => null
  );
  const update = useCallback((next: string) => setPreferredLang(next), []);
  return [lang, update];
}

/* ── Language label formatter ───────────────────────────────────────────── */
function formatLanguageLabel(lang: string): string {
  switch (canonicalLang(lang)) {
    case 'cpp':
      return 'C++';
    case 'java':
      return 'Java';
    case 'python':
      return 'Python3';
    case 'typescript':
      return 'TypeScript';
    case 'javascript':
      return 'JavaScript';
    case 'c':
      return 'C';
    case 'csharp':
      return 'C#';
    case 'go':
      return 'Go';
    case 'rust':
      return 'Rust';
    case 'kotlin':
      return 'Kotlin';
    default:
      return lang ? lang.toUpperCase() : 'CODE';
  }
}

const LANG_CLASS_RE = /language-([a-zA-Z0-9_+#-]+)/;
const COLLAPSE_LINE_THRESHOLD = 28;

/* ── Code display options shared inside a tabbed group ──────────────────── */
interface CodeDisplayOptions {
  wrap: boolean;
  lineNumbers: boolean;
}

const CodeDisplayContext = createContext<CodeDisplayOptions>({
  wrap: false,
  lineNumbers: false,
});

/* ── Synced Code Tabs Group ─────────────────────────────────────────────── */
function CodeTabsGroup({ children }: { children: React.ReactNode }) {
  const childArray = React.Children.toArray(children);
  const [localIdx, setLocalIdx] = useState(0);
  const [copied, setCopied] = useState(false);
  const [wrap, setWrap] = useState(false);
  const [lineNumbers, setLineNumbers] = useState(false);
  const { allowCopy, variant } = useContext(MarkdownConfigContext);
  const [preferredLang, updatePreferredLang] = usePreferredCodeLang();

  const tabs = childArray.map((child) => {
    let className = '';
    if (React.isValidElement<{ children?: React.ReactNode; className?: string }>(child)) {
      const codeChild = child.props.children;
      const codeClassName = React.isValidElement<{ className?: string }>(codeChild)
        ? codeChild.props.className
        : undefined;
      className = codeClassName || child.props.className || '';
    }
    const match = LANG_CLASS_RE.exec(className);
    const rawLang = match ? match[1] : '';
    return {
      rawLang,
      canonical: canonicalLang(rawLang),
      label: formatLanguageLabel(rawLang),
    };
  });

  // Derive active tab directly from preferred language (zero cascading effect)
  const preferredMatchIdx = preferredLang
    ? tabs.findIndex((t) => t.canonical === preferredLang)
    : -1;
  const activeIdx =
    preferredMatchIdx !== -1
      ? preferredMatchIdx
      : localIdx < tabs.length
        ? localIdx
        : 0;

  const activeChild = childArray[activeIdx] || childArray[0];

  const handleCopy = async () => {
    try {
      const activeCode = extractText(activeChild);
      await navigator.clipboard.writeText(activeCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="my-6 overflow-hidden rounded-xl border border-border bg-[#0a1410] text-zinc-100"
    >
      {/* Hairline Tab Toolbar */}
      <div className="flex items-center justify-between gap-2 border-b border-emerald-500/15 bg-[#07100c] px-3 py-1.5 text-xs select-none">
        <div className="flex items-center gap-0.5 overflow-x-auto">
          {tabs.map((tab, idx) => {
            const active = activeIdx === idx;
            return (
              <button
                key={`${tab.canonical}-${idx}`}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLocalIdx(idx);
                  if (tab.canonical) updatePreferredLang(tab.canonical);
                }}
                className={cn(
                  'relative px-2.5 py-1.5 text-xs font-mono transition-colors cursor-pointer whitespace-nowrap',
                  active
                    ? 'text-emerald-400 font-semibold'
                    : 'text-zinc-400 hover:text-zinc-100'
                )}
              >
                {tab.label}
                {active && (
                  <span className="absolute inset-x-1.5 bottom-[-6px] h-[2px] bg-emerald-500" />
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setLineNumbers((v) => !v);
            }}
            aria-label="Toggle line numbers"
            aria-pressed={lineNumbers}
            title="Line numbers"
            className={cn(
              'p-1.5 rounded transition-colors cursor-pointer',
              lineNumbers
                ? 'text-emerald-400 bg-emerald-500/10'
                : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/5'
            )}
          >
            <Hash className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setWrap((v) => !v);
            }}
            aria-label="Toggle soft wrap"
            aria-pressed={wrap}
            title="Wrap lines"
            className={cn(
              'p-1.5 rounded transition-colors cursor-pointer',
              wrap
                ? 'text-emerald-400 bg-emerald-500/10'
                : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/5'
            )}
          >
            <WrapText className="size-3.5" />
          </button>

          {allowCopy && variant !== 'exam' && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleCopy();
              }}
              className="ml-0.5 inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-mono text-zinc-400 transition-colors hover:bg-white/5 hover:text-zinc-100 cursor-pointer"
              aria-label={copied ? 'Code copied' : 'Copy code'}
            >
              {copied ? (
                <>
                  <Check className="size-3 text-emerald-400" />
                  <span className="text-emerald-400">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="size-3" />
                  <span className="hidden sm:inline">Copy</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Code Body */}
      <CodeDisplayContext.Provider value={{ wrap, lineNumbers }}>
        <InsideCodeTabsContext.Provider value={true}>
          {activeChild}
        </InsideCodeTabsContext.Provider>
      </CodeDisplayContext.Provider>
    </div>
  );
}

/* ── Code Body Renderer (Shiki + optional wrap, line numbers, collapse) ─── */
function CodeBody({
  code,
  highlightedHtml,
  wrap,
  lineNumbers,
  dualTheme,
  allowCollapse,
}: {
  code: string;
  highlightedHtml: string | null;
  wrap: boolean;
  lineNumbers: boolean;
  dualTheme: boolean;
  allowCollapse: boolean;
}) {
  const lineCount = code.split('\n').length;
  const shouldCollapse = allowCollapse && lineCount > COLLAPSE_LINE_THRESHOLD;
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="relative">
      <div
        className={cn(
          'p-4 sm:p-5 overflow-x-auto font-mono text-xs sm:text-[13px] leading-relaxed',
          dualTheme ? 'text-foreground shiki-dual' : 'text-zinc-100',
          lineNumbers && 'shiki-linenos',
          wrap && 'shiki-wrap',
          shouldCollapse && !expanded && 'max-h-[380px] overflow-hidden'
        )}
      >
        {highlightedHtml ? (
          <div
            dangerouslySetInnerHTML={{ __html: highlightedHtml }}
            className="[&_pre]:m-0! [&_pre]:bg-transparent! [&_pre]:p-0! [&_code]:bg-transparent! [&_code]:p-0!"
          />
        ) : (
          <pre
            className={cn(
              'm-0 bg-transparent p-0 font-mono text-xs sm:text-[13px]',
              wrap ? 'whitespace-pre-wrap break-words' : 'whitespace-pre',
              dualTheme ? 'text-foreground' : 'text-zinc-100'
            )}
          >
            <code>{code}</code>
          </pre>
        )}
      </div>

      {shouldCollapse && !expanded && (
        <div
          className={cn(
            'absolute inset-x-0 bottom-0 h-20 flex items-end justify-center pb-3 bg-gradient-to-t',
            dualTheme
              ? 'from-surface-sunken via-surface-sunken/85 to-transparent'
              : 'from-[#0a1410] via-[#0a1410]/85 to-transparent'
          )}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setExpanded(true);
            }}
            className={cn(
              'px-3 py-1 rounded-full text-[11px] font-mono border transition-colors cursor-pointer',
              dualTheme
                ? 'border-border bg-card text-foreground hover:border-emerald-500/50'
                : 'border-emerald-500/30 bg-[#07100c] text-emerald-400 hover:border-emerald-400'
            )}
          >
            Show all {lineCount} lines
          </button>
        </div>
      )}

      {shouldCollapse && expanded && (
        <div
          className={cn(
            'border-t px-4 py-1.5 flex justify-center',
            dualTheme ? 'border-border/70' : 'border-emerald-500/15'
          )}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setExpanded(false);
            }}
            className="text-[11px] font-mono text-zinc-400 hover:text-emerald-400 transition-colors cursor-pointer"
          >
            Collapse code
          </button>
        </div>
      )}
    </div>
  );
}

/* ── Code Block Component ───────────────────────────────────────────────── */
function CodeBlock({ code, language }: { code: string; language: string }) {
  const { allowCopy, variant } = useContext(MarkdownConfigContext);
  const isInsideTabs = useContext(InsideCodeTabsContext);
  const tabDisplay = useContext(CodeDisplayContext);
  const [copied, setCopied] = useState(false);
  const [wrap, setWrap] = useState(false);
  const [lineNumbers, setLineNumbers] = useState(false);
  const [highlightedHtml, setHighlightedHtml] = useState<string | null>(null);

  const isExamSurface = !isInsideTabs && (variant === 'exam' || !allowCopy);

  useEffect(() => {
    let isMounted = true;
    if (language && language !== 'mermaid' && code) {
      import('@/lib/shiki')
        .then((m) => m.highlightCode(code, language, { dualTheme: isExamSurface }))
        .then((html) => {
          if (isMounted && html) {
            setHighlightedHtml(html);
          }
        })
        .catch(() => {
          // Plaintext fallback stays visible
        });
    }
    return () => {
      isMounted = false;
    };
  }, [code, language, isExamSurface]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  if (language === 'mermaid') {
    return <Mermaid chart={code} />;
  }

  // Inside a tabbed group: render only the code body (toolbar lives in CodeTabsGroup)
  if (isInsideTabs) {
    return (
      <div onClick={(e) => e.stopPropagation()}>
        <CodeBody
          code={code}
          highlightedHtml={highlightedHtml}
          wrap={tabDisplay.wrap}
          lineNumbers={tabDisplay.lineNumbers}
          dualTheme={false}
          allowCollapse={variant !== 'exam'}
        />
      </div>
    );
  }

  // Exam / copy-disabled mode: calm theme-aware surface with dual Shiki theme
  if (isExamSurface) {
    return (
      <div
        onClick={(e) => e.stopPropagation()}
        className="my-3 overflow-hidden rounded-lg border border-border bg-surface-sunken/70"
      >
        <CodeBody
          code={code}
          highlightedHtml={highlightedHtml}
          wrap={true}
          lineNumbers={false}
          dualTheme={true}
          allowCollapse={false}
        />
      </div>
    );
  }

  const displayLang = formatLanguageLabel(language);

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="my-6 overflow-hidden rounded-xl border border-border bg-[#0a1410] text-zinc-100"
    >
      {/* Header Toolbar */}
      <div className="flex items-center justify-between gap-2 border-b border-emerald-500/15 bg-[#07100c] px-4 py-2 text-xs select-none">
        <span className="font-mono text-[11px] text-zinc-400">{displayLang}</span>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setLineNumbers((v) => !v);
            }}
            aria-label="Toggle line numbers"
            aria-pressed={lineNumbers}
            title="Line numbers"
            className={cn(
              'p-1.5 rounded transition-colors cursor-pointer',
              lineNumbers
                ? 'text-emerald-400 bg-emerald-500/10'
                : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/5'
            )}
          >
            <Hash className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setWrap((v) => !v);
            }}
            aria-label="Toggle soft wrap"
            aria-pressed={wrap}
            title="Wrap lines"
            className={cn(
              'p-1.5 rounded transition-colors cursor-pointer',
              wrap
                ? 'text-emerald-400 bg-emerald-500/10'
                : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/5'
            )}
          >
            <WrapText className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleCopy();
            }}
            className="ml-0.5 inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-mono text-zinc-400 transition-colors hover:bg-white/5 hover:text-zinc-100 cursor-pointer"
            aria-label={copied ? 'Code copied' : 'Copy code'}
          >
            {copied ? (
              <>
                <Check className="size-3 text-emerald-400" />
                <span className="text-emerald-400">Copied</span>
              </>
            ) : (
              <>
                <Copy className="size-3" />
                <span className="hidden sm:inline">Copy</span>
              </>
            )}
          </button>
        </div>
      </div>

      <CodeBody
        code={code}
        highlightedHtml={highlightedHtml}
        wrap={wrap}
        lineNumbers={lineNumbers}
        dualTheme={false}
        allowCollapse={true}
      />
    </div>
  );
}

function PreComponent({ children }: React.ComponentPropsWithoutRef<'pre'> & ExtraProps) {
  return (
    <InsidePreContext.Provider value={true}>
      {children}
    </InsidePreContext.Provider>
  );
}

function CodeComponent({
  className,
  children,
  ...props
}: React.ComponentPropsWithoutRef<'code'> & ExtraProps) {
  const isInsidePre = useContext(InsidePreContext);
  const match = LANG_CLASS_RE.exec(className || '');
  const language = match ? match[1] : '';
  const codeContent = String(children).replace(/\n$/, '');

  if (isInsidePre) {
    return <CodeBlock code={codeContent} language={language} />;
  }

  return (
    <code
      className="px-1.5 py-0.5 rounded bg-surface-sunken text-emerald-700 dark:text-emerald-400 font-mono text-[0.875em] font-medium border border-border/70 break-words"
      {...props}
    >
      {children}
    </code>
  );
}

function extractText(node: React.ReactNode): string {
  if (!node) return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractText).join('');
  if (React.isValidElement<{ children?: React.ReactNode }>(node) && node.props.children) {
    return extractText(node.props.children);
  }
  return '';
}

const CALLOUT_MARKER_RE = /^\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*/i;

/** Strip leading `[!TYPE]` marker while preserving bold, inline code, links, etc. */
function stripCalloutMarker(nodes: React.ReactNode): {
  result: React.ReactNode;
  stripped: boolean;
} {
  let stripped = false;

  const walk = (node: React.ReactNode): React.ReactNode => {
    if (stripped || node == null || typeof node === 'boolean') return node;

    if (typeof node === 'string') {
      if (CALLOUT_MARKER_RE.test(node)) {
        stripped = true;
        return node.replace(CALLOUT_MARKER_RE, '');
      }
      return node;
    }

    if (Array.isArray(node)) {
      return node.map((child, idx) => {
        if (stripped) return child;
        const next = walk(child);
        return React.isValidElement(next) && next.key == null
          ? React.cloneElement(next, { key: idx })
          : next;
      });
    }

    if (React.isValidElement<{ children?: React.ReactNode }>(node) && node.props.children != null) {
      const nextChildren = walk(node.props.children);
      if (stripped) {
        return React.cloneElement(node, {}, nextChildren);
      }
    }

    return node;
  };

  return { result: walk(nodes), stripped };
}

/* ── GitHub-style Callout / Blockquote (flat hairline aesthetic) ────────── */
const CALLOUT_STYLES: Record<string, { border: string; label: string; labelColor: string }> = {
  NOTE: {
    border: 'border-sky-500/70',
    label: 'Note',
    labelColor: 'text-sky-600 dark:text-sky-400',
  },
  TIP: {
    border: 'border-emerald-500',
    label: 'Tip',
    labelColor: 'text-emerald-600 dark:text-emerald-400',
  },
  IMPORTANT: {
    border: 'border-violet-500/70',
    label: 'Important',
    labelColor: 'text-violet-600 dark:text-violet-400',
  },
  WARNING: {
    border: 'border-amber-500',
    label: 'Warning',
    labelColor: 'text-amber-600 dark:text-amber-400',
  },
  CAUTION: {
    border: 'border-rose-500',
    label: 'Caution',
    labelColor: 'text-rose-600 dark:text-rose-400',
  },
};

function BlockquoteComponent({ children }: React.ComponentPropsWithoutRef<'blockquote'> & ExtraProps) {
  const rawText = extractText(children).trim();
  const match = rawText.match(/^\[\!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]/i);

  if (match) {
    const type = match[1].toUpperCase();
    const style = CALLOUT_STYLES[type] ?? CALLOUT_STYLES.NOTE;
    const { result: cleanChildren } = stripCalloutMarker(children);

    return (
      <div
        className={cn(
          'my-5 border-l-2 bg-surface-sunken/45 px-5 py-3.5 text-sm leading-relaxed',
          style.border
        )}
      >
        <div className={cn('mb-1 font-mono text-[11px] font-semibold', style.labelColor)}>
          {style.label}
        </div>
        <div className="[&_p]:my-1.5 [&_p:first-child]:mt-0 [&_p:last-child]:mb-0 text-foreground/90">
          {cleanChildren}
        </div>
      </div>
    );
  }

  return (
    <blockquote className="my-5 border-l-2 border-emerald-500/60 bg-surface-sunken/30 px-5 py-3 text-sm text-foreground/85 italic leading-relaxed">
      {children}
    </blockquote>
  );
}

function isExternalHref(href?: string): boolean {
  if (!href) return false;
  return /^(https?:)?\/\//i.test(href);
}

function HeadingAnchor({
  id,
  children,
}: {
  id?: string;
  children: React.ReactNode;
}) {
  if (!id) return <>{children}</>;
  return (
    <a
      href={`#${id}`}
      className="inline-flex items-baseline gap-2 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
    >
      <span>{children}</span>
      <span className="opacity-0 group-hover:opacity-50 text-muted-foreground text-[0.7em] font-mono font-normal">
        #
      </span>
    </a>
  );
}

export const defaultMarkdownComponents: Components = {
  pre: PreComponent,
  code: CodeComponent,
  blockquote: BlockquoteComponent,
  h1: ({ id, children }) => (
    <h1
      id={id}
      className="group font-display text-2xl sm:text-3xl font-bold tracking-tight text-foreground mt-10 mb-4 pb-3 border-b border-border scroll-mt-24"
    >
      <HeadingAnchor id={id}>{children}</HeadingAnchor>
    </h1>
  ),
  h2: ({ id, children }) => (
    <h2
      id={id}
      className="group font-display text-xl sm:text-2xl font-bold tracking-tight text-foreground mt-9 mb-3.5 pb-2 border-b border-border/60 scroll-mt-24"
    >
      <HeadingAnchor id={id}>{children}</HeadingAnchor>
    </h2>
  ),
  h3: ({ id, children }) => (
    <h3
      id={id}
      className="group font-display text-lg sm:text-xl font-semibold tracking-tight text-foreground mt-7 mb-2.5 scroll-mt-24"
    >
      <HeadingAnchor id={id}>{children}</HeadingAnchor>
    </h3>
  ),
  h4: ({ children }) => (
    <h4 className="font-display text-base font-semibold text-foreground mt-6 mb-2">
      {children}
    </h4>
  ),
  h5: ({ children }) => (
    <h5 className="font-mono text-xs font-semibold text-muted-foreground mt-5 mb-2">
      {children}
    </h5>
  ),
  h6: ({ children }) => (
    <h6 className="font-mono text-xs font-semibold text-muted-foreground mt-5 mb-2">
      {children}
    </h6>
  ),
  p: ({ children }) => (
    <p className="my-4 text-foreground/90 leading-[1.8]">{children}</p>
  ),
  table: ({ children }) => (
    <div className="my-6 overflow-x-auto border-t border-b border-border">
      <table className="w-full text-left text-xs sm:text-sm border-collapse">{children}</table>
    </div>
  ),
  th: ({ children }) => (
    <th className="border-b border-border py-3 pr-5 first:pl-0 font-mono text-[11px] font-medium text-muted-foreground whitespace-nowrap">
      {children}
    </th>
  ),
  td: ({ children }) => (
    <td className="border-b border-border/50 py-3 pr-5 first:pl-0 text-foreground/90">
      {children}
    </td>
  ),
  ul: ({ children }) => (
    <ul className="my-4 list-disc pl-6 space-y-1.5 text-foreground/90 leading-[1.75] marker:text-emerald-500/70">
      {children}
    </ul>
  ),
  ol: ({ children }) => (
    <ol className="my-4 list-decimal pl-6 space-y-1.5 text-foreground/90 leading-[1.75] marker:font-mono marker:text-xs marker:text-emerald-600 dark:marker:text-emerald-400">
      {children}
    </ol>
  ),
  li: ({ children }) => (
    <li className="leading-[1.75] pl-1 text-foreground/90">{children}</li>
  ),
  div: ({ className, children, ...props }) => {
    if (className?.includes('code-tabs-group')) {
      return <CodeTabsGroup>{children}</CodeTabsGroup>;
    }
    return (
      <div className={className} {...props}>
        {children}
      </div>
    );
  },
  details: ({ children, ...props }) => (
    <details
      className="group my-5 border-t border-b border-border py-3.5 transition-colors"
      {...props}
    >
      {children}
    </details>
  ),
  summary: ({ children, ...props }) => (
    <summary
      className="flex cursor-pointer items-center justify-between gap-4 font-semibold text-sm sm:text-base text-foreground select-none outline-none list-none group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors [&::-webkit-details-marker]:hidden"
      {...props}
    >
      <span>{children}</span>
      <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180 group-open:text-emerald-500" />
    </summary>
  ),
  hr: () => <hr className="my-8 border-0 border-t border-border" />,
  kbd: ({ children }) => (
    <kbd className="px-1.5 py-0.5 text-[11px] font-mono font-medium rounded border border-border bg-surface-sunken text-foreground inline-block">
      {children}
    </kbd>
  ),
  input: ({ type, checked, disabled, ...props }) => {
    if (type === 'checkbox') {
      return (
        <input
          type="checkbox"
          checked={checked}
          disabled={disabled}
          readOnly
          className="mr-2 rounded border-border accent-emerald-500 size-3.5 align-middle cursor-default"
          {...props}
        />
      );
    }
    return <input type={type} {...props} />;
  },
  a: ({ href, children, ...props }) => {
    const external = isExternalHref(href);

    if (external) {
      return (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-emerald-600 dark:text-emerald-400 underline underline-offset-4 decoration-emerald-500/40 hover:decoration-emerald-500 transition-colors inline-flex items-center gap-0.5"
          {...props}
        >
          <span>{children}</span>
          <ExternalLink className="size-3 opacity-70 shrink-0" />
        </a>
      );
    }

    if (href && href.startsWith('/')) {
      return (
        <Link
          href={href}
          className="font-medium text-emerald-600 dark:text-emerald-400 underline underline-offset-4 decoration-emerald-500/40 hover:decoration-emerald-500 transition-colors"
        >
          {children}
        </Link>
      );
    }

    return (
      <a
        href={href}
        className="font-medium text-emerald-600 dark:text-emerald-400 underline underline-offset-4 decoration-emerald-500/40 hover:decoration-emerald-500 transition-colors"
        {...props}
      >
        {children}
      </a>
    );
  },
};

/* ── HAST helpers ───────────────────────────────────────────────────────── */
interface HastNode {
  type: string;
  tagName?: string;
  value?: string;
  properties?: { id?: string; className?: string[] };
  children?: HastNode[];
}

function extractHastText(node: HastNode): string {
  if (node.type === 'text') return node.value ?? '';
  if (!node.children) return '';
  return node.children.map(extractHastText).join('');
}

/** Assign deterministic, deduplicated IDs matching `extractMarkdownHeadings`. */
function rehypeHeadingIds() {
  return (tree: HastNode) => {
    const usedIds = new Set<string>();
    const tocCounts = new Map<string, number>();
    const h1Nodes: HastNode[] = [];

    visit(tree, (node: HastNode) => {
      if (node.type !== 'element') return;
      if (node.tagName === 'h1') {
        h1Nodes.push(node);
        return;
      }
      if (node.tagName !== 'h2' && node.tagName !== 'h3') return;
      const text = extractHastText(node).trim();
      if (!text) return;
      const baseId = slugifyHeading(text);
      const count = tocCounts.get(baseId) || 0;
      const uniqueId = count === 0 ? baseId : `${baseId}-${count}`;
      tocCounts.set(baseId, count + 1);
      usedIds.add(uniqueId);
      node.properties = { ...node.properties, id: uniqueId };
    });

    // Assign h1 IDs without shifting h2/h3 IDs expected by ReaderLayout's TOC
    for (const node of h1Nodes) {
      const text = extractHastText(node).trim();
      if (!text) continue;
      const baseId = slugifyHeading(text);
      let candidate = baseId;
      let suffix = 1;
      while (usedIds.has(candidate)) {
        candidate = `title-${baseId}-${suffix++}`;
      }
      usedIds.add(candidate);
      node.properties = { ...node.properties, id: candidate };
    }
  };
}

/** Group consecutive fenced code blocks into synced `code-tabs-group` containers. */
function rehypeCodeTabs() {
  return (tree: HastNode) => {
    visit(tree, (node: HastNode) => {
      if (!node.children || !Array.isArray(node.children)) return;
      if (node.tagName === 'div' && node.properties?.className?.includes('code-tabs-group')) return;

      const newChildren: HastNode[] = [];
      let currentGroup: HastNode[] = [];

      const flush = () => {
        if (currentGroup.length > 1) {
          newChildren.push({
            type: 'element',
            tagName: 'div',
            properties: { className: ['code-tabs-group'] },
            children: currentGroup,
          });
        } else if (currentGroup.length === 1) {
          newChildren.push(currentGroup[0]);
        }
        currentGroup = [];
      };

      for (const child of node.children) {
        if (child.type === 'element' && child.tagName === 'pre') {
          currentGroup.push(child);
        } else if (
          child.type === 'text' &&
          (child.value ?? '').trim() === '' &&
          currentGroup.length > 0
        ) {
          continue;
        } else {
          flush();
          newChildren.push(child);
        }
      }

      flush();
      node.children = newChildren;
    });
  };
}

const REMARK_PLUGINS = [remarkGfm];
const REHYPE_PLUGINS = [[rehypeSanitize, sanitizeSchema], rehypeHeadingIds, rehypeCodeTabs] as Parameters<
  typeof ReactMarkdown
>[0]['rehypePlugins'];

interface MarkdownViewProps {
  content: string;
  allowCopy?: boolean;
  variant?: 'default' | 'exam';
  fontSize?: 'compact' | 'default' | 'comfortable';
  className?: string;
}

function MarkdownViewInner({
  content,
  allowCopy = true,
  variant = 'default',
  fontSize = 'default',
  className = '',
}: MarkdownViewProps) {
  const fontClass =
    fontSize === 'compact'
      ? 'text-[14px] leading-[1.7]'
      : fontSize === 'comfortable'
        ? 'text-[17px] sm:text-[18px] leading-[1.85]'
        : 'text-[15px] sm:text-[15.5px] leading-[1.8]';

  // Comfortable reading measure for prose while code/tables/diagrams stay full width
  const measureClass =
    variant === 'default'
      ? '[&>p]:max-w-[70ch] [&>ul]:max-w-[70ch] [&>ol]:max-w-[70ch] [&>blockquote]:max-w-[70ch]'
      : '';

  return (
    <MarkdownConfigContext.Provider value={{ allowCopy, variant }}>
      <div
        className={cn(
          'prose dark:prose-invert max-w-none text-foreground',
          fontClass,
          measureClass,
          className
        )}
      >
        <ReactMarkdown
          remarkPlugins={REMARK_PLUGINS}
          rehypePlugins={REHYPE_PLUGINS}
          components={defaultMarkdownComponents}
        >
          {content}
        </ReactMarkdown>
      </div>
    </MarkdownConfigContext.Provider>
  );
}

export const MarkdownView = React.memo(MarkdownViewInner);
