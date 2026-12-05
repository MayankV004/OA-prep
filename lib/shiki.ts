import { codeToHtml } from 'shiki';
import { logger } from '@/lib/telemetry/logger';

export async function highlightCode(code: string, language: string = 'java') {
  if (!code) return '';
  try {
    return await codeToHtml(code, {
      lang: language,
      theme: 'github-dark'
    });
  } catch (e) {
    logger.error('Failed to highlight code', {
      error: e instanceof Error ? e.message : String(e),
    });
    // Fallback simple HTML
    return `<pre><code>${code.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</code></pre>`;
  }
}
