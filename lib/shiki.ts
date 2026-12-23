import { codeToHtml } from 'shiki';
import { logger } from '@/lib/telemetry/logger';

const LANG_ALIASES: Record<string, string> = {
  'c++': 'cpp',
  cc: 'cpp',
  cxx: 'cpp',
  'c#': 'csharp',
  cs: 'csharp',
  python3: 'python',
  py: 'python',
  js: 'javascript',
  mjs: 'javascript',
  ts: 'typescript',
  mts: 'typescript',
  golang: 'go',
  rs: 'rust',
  kt: 'kotlin',
  sh: 'bash',
  shell: 'bash',
  zsh: 'bash',
  yml: 'yaml',
  md: 'markdown',
  text: 'plaintext',
  txt: 'plaintext',
};

const MAX_CACHE_ENTRIES = 250;
const highlightCache = new Map<string, string>();

function normalizeLanguage(language: string): string {
  const lower = (language || '').trim().toLowerCase();
  if (!lower) return 'plaintext';
  return LANG_ALIASES[lower] ?? lower;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export async function highlightCode(
  code: string,
  language: string = 'java',
  options?: { dualTheme?: boolean }
) {
  if (!code) return '';
  const lang = normalizeLanguage(language);
  const dualTheme = Boolean(options?.dualTheme);
  const cacheKey = `${dualTheme ? 'dual' : 'dark'}:${lang}:${code}`;

  const cached = highlightCache.get(cacheKey);
  if (cached) return cached;

  try {
    const html = dualTheme
      ? await codeToHtml(code, {
          lang,
          themes: {
            light: 'github-light',
            dark: 'github-dark',
          },
        })
      : await codeToHtml(code, {
          lang,
          theme: 'github-dark',
        });

    if (highlightCache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = highlightCache.keys().next().value;
      if (oldestKey !== undefined) highlightCache.delete(oldestKey);
    }
    highlightCache.set(cacheKey, html);
    return html;
  } catch (e) {
    // Retry once as plaintext if the language grammar is unknown
    if (lang !== 'plaintext') {
      try {
        const plain = dualTheme
          ? await codeToHtml(code, {
              lang: 'plaintext',
              themes: { light: 'github-light', dark: 'github-dark' },
            })
          : await codeToHtml(code, { lang: 'plaintext', theme: 'github-dark' });
        highlightCache.set(cacheKey, plain);
        return plain;
      } catch {
        // Fall through to raw escaped fallback
      }
    }
    logger.error('Failed to highlight code', {
      error: e instanceof Error ? e.message : String(e),
    });
    return `<pre><code>${escapeHtml(code)}</code></pre>`;
  }
}
