'use client';

import { useEffect, useState, useId, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useTheme } from 'next-themes';
import { Download, Maximize2, Minus, Plus, RotateCcw, X } from 'lucide-react';
import { logger } from '@/lib/telemetry/logger';

interface MermaidProps {
  chart: string;
}

// In-memory cache to prevent re-rendering flicker when components remount
const svgCache = new Map<string, string>();

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 2.5;
const ZOOM_STEP = 0.25;

/**
 * Normalize Mermaid syntax quirks found in authored notes before parsing.
 * In Mermaid v11 `sequenceDiagram`, a bare `;` inside message or note text is
 * lexed as a NEWLINE statement separator, causing "got 'NEWLINE'" parse errors.
 */
function normalizeMermaidChart(chart: string): string {
  const trimmed = (chart || '').trim();
  if (!/^sequenceDiagram\b/im.test(trimmed)) return trimmed;

  return trimmed
    .split(/\r?\n/)
    .map((line) => {
      const colonIdx = line.indexOf(':');
      if (colonIdx === -1) return line;
      const head = line.slice(0, colonIdx + 1);
      const tail = line.slice(colonIdx + 1);
      if (!tail.includes(';')) return line;
      // Preserve HTML entities like `&lt;` / `&amp;` and replace bare `;`
      const safeTail = tail.replace(
        /(&[a-zA-Z0-9#]+;)|\s*;\s*/g,
        (match, entity: string | undefined, offset: number, full: string) => {
          if (entity) return entity;
          return offset + match.length >= full.trimEnd().length ? '' : ' — ';
        }
      );
      return `${head}${safeTail}`;
    })
    .join('\n');
}

function getObsidianThemeConfig(isDark: boolean) {
  const fontFamily = 'var(--font-sans), ui-sans-serif, system-ui, -apple-system, sans-serif';

  if (isDark) {
    return {
      theme: 'base' as const,
      themeVariables: {
        darkMode: true,
        background: 'transparent',
        fontFamily,
        fontSize: '13.5px',
        primaryColor: '#0f1f18',
        primaryBorderColor: 'rgba(16, 185, 129, 0.55)',
        primaryTextColor: '#e4e4e7',
        secondaryColor: '#0a1410',
        secondaryBorderColor: 'rgba(16, 185, 129, 0.3)',
        secondaryTextColor: '#d4d4d8',
        tertiaryColor: '#13241c',
        tertiaryBorderColor: 'rgba(16, 185, 129, 0.25)',
        tertiaryTextColor: '#d4d4d8',
        lineColor: 'rgba(161, 161, 170, 0.65)',
        textColor: '#e4e4e7',
        mainBkg: '#0f1f18',
        nodeBorder: 'rgba(16, 185, 129, 0.5)',
        edgeLabelBackground: '#060b08',
        clusterBkg: 'rgba(15, 31, 24, 0.4)',
        clusterBorder: 'rgba(16, 185, 129, 0.22)',
        // Sequence diagram
        actorBkg: '#0f1f18',
        actorBorder: 'rgba(16, 185, 129, 0.55)',
        actorTextColor: '#f4f4f5',
        actorLineColor: 'rgba(161, 161, 170, 0.32)',
        signalColor: '#d4d4d8',
        signalTextColor: '#e4e4e7',
        labelBoxBkgColor: '#0a1410',
        labelBoxBorderColor: 'rgba(16, 185, 129, 0.32)',
        labelTextColor: '#d4d4d8',
        loopTextColor: '#a1a1aa',
        noteBkgColor: '#11221a',
        noteBorderColor: 'rgba(16, 185, 129, 0.38)',
        noteTextColor: '#e4e4e7',
        activationBkgColor: 'rgba(16, 185, 129, 0.14)',
        activationBorderColor: '#10b981',
        sequenceNumberColor: '#060b08',
      },
      themeCSS: `
        .node rect, .node polygon, .actor, .note { rx: 6px; ry: 6px; stroke-width: 1.25px; }
        .actor-line { stroke-dasharray: 4 4; }
        .labelBox { rx: 4px; ry: 4px; stroke-width: 1px; }
        .sequenceNumber { fill: #f4f4f5; font-family: ui-monospace, monospace; font-size: 11px; font-weight: 700; }
        .messageText { font-size: 13px; }
        .noteText { font-size: 12.5px; }
        .edgeLabel { font-size: 12px; }
        .cluster rect { rx: 8px; ry: 8px; }
      `,
    };
  }

  return {
    theme: 'base' as const,
    themeVariables: {
      darkMode: false,
      background: 'transparent',
      fontFamily,
      fontSize: '13.5px',
      primaryColor: '#f3f7f5',
      primaryBorderColor: '#059669',
      primaryTextColor: '#18181b',
      secondaryColor: '#fafafa',
      secondaryBorderColor: '#d4d4d8',
      secondaryTextColor: '#27272a',
      tertiaryColor: '#eef5f1',
      tertiaryBorderColor: '#a7f3d0',
      tertiaryTextColor: '#27272a',
      lineColor: '#71717a',
      textColor: '#18181b',
      mainBkg: '#f3f7f5',
      nodeBorder: '#059669',
      edgeLabelBackground: '#ffffff',
      clusterBkg: '#f8faf9',
      clusterBorder: '#d1d5db',
      // Sequence diagram
      actorBkg: '#f3f7f5',
      actorBorder: '#059669',
      actorTextColor: '#18181b',
      actorLineColor: '#d4d4d8',
      signalColor: '#3f3f46',
      signalTextColor: '#18181b',
      labelBoxBkgColor: '#ffffff',
      labelBoxBorderColor: '#d4d4d8',
      labelTextColor: '#27272a',
      loopTextColor: '#52525b',
      noteBkgColor: '#f0fdf4',
      noteBorderColor: '#86efac',
      noteTextColor: '#18181b',
      activationBkgColor: '#d1fae5',
      activationBorderColor: '#059669',
      sequenceNumberColor: '#ffffff',
    },
    themeCSS: `
      .node rect, .node polygon, .actor, .note { rx: 6px; ry: 6px; stroke-width: 1.25px; }
      .actor-line { stroke-dasharray: 4 4; }
      .labelBox { rx: 4px; ry: 4px; stroke-width: 1px; }
      .sequenceNumber { fill: #18181b; font-family: ui-monospace, monospace; font-size: 11px; font-weight: 700; }
      .messageText { font-size: 13px; }
      .noteText { font-size: 12.5px; }
      .edgeLabel { font-size: 12px; }
      .cluster rect { rx: 8px; ry: 8px; }
    `,
  };
}

export function Mermaid({ chart }: MermaidProps) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';
  const cleanChart = useMemo(() => normalizeMermaidChart(chart), [chart]);
  const cacheKey = `obsidian-v1:${isDark ? 'dark' : 'light'}:${cleanChart}`;

  const cachedSvg = cleanChart ? svgCache.get(cacheKey) : '';
  const [asyncResult, setAsyncResult] = useState<{
    key: string;
    svg: string;
    error: string | null;
  } | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [zoom, setZoom] = useState(1);

  const rawId = useId();
  const cleanId = useMemo(() => rawId.replace(/[^a-zA-Z0-9]/g, ''), [rawId]);

  useEffect(() => {
    if (!cleanChart || svgCache.has(cacheKey)) {
      return;
    }

    let isMounted = true;

    const renderChart = async () => {
      try {
        const mermaidModule = await import('mermaid');
        const mermaid = mermaidModule.default || mermaidModule;
        const themeConfig = getObsidianThemeConfig(isDark);

        mermaid.initialize({
          startOnLoad: false,
          securityLevel: 'strict',
          suppressErrorRendering: true,
          ...themeConfig,
          flowchart: {
            curve: 'basis',
            htmlLabels: true,
            padding: 14,
            nodeSpacing: 42,
            rankSpacing: 48,
            useMaxWidth: true,
          },
          sequence: {
            actorMargin: 50,
            boxMargin: 10,
            messageMargin: 34,
            mirrorActors: false,
            bottomMarginAdj: 8,
            useMaxWidth: true,
            noteAlign: 'left',
            wrap: true,
          },
        });

        const uniqueId = `mermaid-${cleanId}-${Math.random().toString(36).substring(2, 7)}`;
        const { svg: renderedSvg } = await mermaid.render(uniqueId, cleanChart);

        svgCache.set(cacheKey, renderedSvg);

        if (isMounted) {
          setAsyncResult({ key: cacheKey, svg: renderedSvg, error: null });
        }
      } catch (err: unknown) {
        if (isMounted) {
          logger.error('Mermaid render error', {
            error: err instanceof Error ? err.message : String(err),
          });
          setAsyncResult({
            key: cacheKey,
            svg: '',
            error: err instanceof Error ? err.message : 'Failed to render Mermaid diagram',
          });
        }
      }
    };

    renderChart();

    return () => {
      isMounted = false;
    };
  }, [cleanChart, isDark, cacheKey, cleanId]);

  // Close lightbox on Escape and lock background scroll while open
  useEffect(() => {
    if (!expanded) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpanded(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [expanded]);

  const svg = !cleanChart
    ? ''
    : cachedSvg ?? (asyncResult?.key === cacheKey ? asyncResult.svg : '');

  // Avoid duplicate SVG <defs>/marker IDs and extract natural viewBox size for the modal
  const modalSvg = useMemo(() => {
    if (!expanded || !svg) return { html: '', width: undefined as number | undefined };
    const vbMatch = svg.match(/viewBox="[\d.\s-]+\s([\d.]+)\s+([\d.]+)"/i);
    const naturalWidth = vbMatch ? Math.ceil(Number(vbMatch[1])) : undefined;
    const idPrefix = `${cleanId}m`;
    // Collect all declared id="..." values inside this SVG
    const ids = new Set<string>();
    svg.replace(/\bid="([^"]+)"/g, (_m, id: string) => {
      ids.add(id);
      return _m;
    });
    let scoped = svg;
    ids.forEach((id) => {
      const esc = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      scoped = scoped
        .replace(new RegExp(`\\bid="${esc}"`, 'g'), `id="${idPrefix}-${id}"`)
        .replace(new RegExp(`url\\(#${esc}\\)`, 'g'), `url(#${idPrefix}-${id})`)
        .replace(new RegExp(`\\bhref="#${esc}"`, 'g'), `href="#${idPrefix}-${id}"`)
        .replace(new RegExp(`\\bxlink:href="#${esc}"`, 'g'), `xlink:href="#${idPrefix}-${id}"`)
        .replace(new RegExp(`#${esc}(?=[\\s{,:.)"'\\]])`, 'g'), `#${idPrefix}-${id}`);
    });
    return {
      html: scoped,
      width: naturalWidth && Number.isFinite(naturalWidth) ? naturalWidth : undefined,
    };
  }, [expanded, svg, cleanId]);
  const error =
    cleanChart && !cachedSvg && asyncResult?.key === cacheKey
      ? asyncResult.error
      : null;
  const loading = Boolean(cleanChart) && !svg && !error;

  const handleDownloadSvg = () => {
    if (!svg) return;
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'diagram.svg';
    link.click();
    URL.revokeObjectURL(url);
  };

  if (error) {
    return (
      <div className="my-6 border-l-2 border-destructive bg-surface-sunken/50 px-4 py-3 text-xs sm:text-sm font-mono overflow-x-auto">
        <p className="font-semibold text-destructive mb-1.5">Mermaid syntax error</p>
        <pre className="whitespace-pre-wrap leading-relaxed text-muted-foreground">{cleanChart}</pre>
      </div>
    );
  }

  if (loading && !svg) {
    return (
      <div className="my-6 py-10 px-4 rounded-lg border border-border/50 bg-transparent flex items-center justify-center">
        <span className="text-xs text-muted-foreground font-mono">Rendering diagram…</span>
      </div>
    );
  }

  return (
    <>
      {/* Obsidian-style seamless canvas with subtle hover-only controls */}
      <figure className="relative my-7 group rounded-lg transition-colors hover:bg-surface-sunken/25">
        <div className="absolute top-2 right-2 z-10 flex items-center gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-150">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleDownloadSvg();
            }}
            aria-label="Download diagram SVG"
            title="Download SVG"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-border bg-background/90 backdrop-blur-sm text-[11px] font-mono text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          >
            <Download className="size-3" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setZoom(1);
              setExpanded(true);
            }}
            aria-label="Expand diagram"
            title="Expand"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-border bg-background/90 backdrop-blur-sm text-[11px] font-mono text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          >
            <Maximize2 className="size-3" />
          </button>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setZoom(1);
            setExpanded(true);
          }}
          aria-label="Open diagram viewer"
          className="w-full py-5 px-2 sm:px-4 overflow-x-auto flex justify-center items-center cursor-zoom-in"
        >
          <span
            className="w-full flex justify-center [&_svg]:max-w-full [&_svg]:h-auto [&_svg]:bg-transparent!"
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        </button>
      </figure>

      {expanded && typeof document !== 'undefined'
        ? createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Diagram viewer"
              onClick={(e) => {
                e.stopPropagation();
                setExpanded(false);
              }}
              className="fixed inset-0 z-[100] flex flex-col bg-background/95 backdrop-blur-sm p-4 sm:p-6"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="flex items-center justify-between border-b border-border pb-3 mb-4 text-xs font-mono text-muted-foreground shrink-0"
              >
                <span>Diagram · {Math.round(zoom * 100)}%</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(MIN_ZOOM, Number((z - ZOOM_STEP).toFixed(2))))}
                    aria-label="Zoom out"
                    className="p-1.5 rounded border border-border hover:bg-surface-sunken hover:text-foreground transition-colors cursor-pointer"
                  >
                    <Minus className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoom(1)}
                    aria-label="Reset zoom"
                    className="p-1.5 rounded border border-border hover:bg-surface-sunken hover:text-foreground transition-colors cursor-pointer"
                  >
                    <RotateCcw className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(MAX_ZOOM, Number((z + ZOOM_STEP).toFixed(2))))}
                    aria-label="Zoom in"
                    className="p-1.5 rounded border border-border hover:bg-surface-sunken hover:text-foreground transition-colors cursor-pointer"
                  >
                    <Plus className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadSvg}
                    aria-label="Download SVG"
                    className="ml-2 inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-border hover:bg-surface-sunken hover:text-foreground transition-colors cursor-pointer"
                  >
                    <Download className="size-3.5" />
                    <span>SVG</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setExpanded(false)}
                    aria-label="Close diagram viewer"
                    className="ml-1 p-1.5 rounded border border-border hover:bg-surface-sunken hover:text-foreground transition-colors cursor-pointer"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
              </div>

              <div
                onClick={(e) => e.stopPropagation()}
                className="flex-1 min-h-0 overflow-auto rounded-lg border border-border bg-card p-6 sm:p-10"
              >
                <div className="min-h-full min-w-full flex items-center justify-center">
                  <div
                    style={{
                      width: modalSvg.width ? `${Math.round(modalSvg.width * zoom)}px` : `${Math.round(100 * zoom)}%`,
                      minWidth: modalSvg.width ? `${Math.round(modalSvg.width * zoom)}px` : undefined,
                    }}
                    className="shrink-0 transition-[width] duration-150 [&_svg]:w-full [&_svg]:h-auto [&_svg]:max-w-none! [&_svg]:bg-transparent!"
                    dangerouslySetInnerHTML={{ __html: modalSvg.html }}
                  />
                </div>
              </div>
            </div>,
            document.body
          )
        : null}
    </>
  );
}
