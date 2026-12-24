'use client';

import { useState } from 'react';
import { Check, Copy, Hash, WrapText } from 'lucide-react';
import { cn } from '@/lib/utils';

interface CodeBlockProps {
  code: string;
  html: string;
  language?: string;
  className?: string;
}

export function TemplateCodeBlock({
  code,
  html,
  language = 'java',
  className,
}: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const [wrap, setWrap] = useState(false);
  const [lineNumbers, setLineNumbers] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  // Defense-in-depth: strip script tags and inline event attributes
  const safeHtml = (html || '')
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/\s*on\w+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');

  return (
    <div
      className={cn(
        'my-4 overflow-hidden rounded-xl border border-border bg-[#0a1410] text-zinc-100',
        className
      )}
    >
      {/* Hairline toolbar matching MarkdownView */}
      <div className="flex items-center justify-between gap-2 border-b border-emerald-500/15 bg-[#07100c] px-4 py-2 text-xs select-none">
        <span className="font-mono text-[11px] uppercase text-zinc-400">
          {language}
        </span>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setLineNumbers((v) => !v)}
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
            onClick={() => setWrap((v) => !v)}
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
            onClick={handleCopy}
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

      {/* Shiki code body */}
      <div
        className={cn(
          'overflow-x-auto p-4 sm:p-5 font-mono text-xs sm:text-[13px] leading-relaxed [&_pre]:m-0! [&_pre]:p-0! [&_pre]:bg-transparent! [&_code]:bg-transparent! [&_code]:p-0!',
          lineNumbers && 'shiki-linenos',
          wrap && 'shiki-wrap'
        )}
        dangerouslySetInnerHTML={{ __html: safeHtml }}
      />
    </div>
  );
}
