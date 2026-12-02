'use client';

import type { RefObject } from 'react';
import dynamic from 'next/dynamic';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  FileText,
  FileUp,
  Loader2,
  Minimize2,
  Play,
  Send,
  Terminal,
  XCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type {
  CodeExecutionResult,
  MonacoEditorLike,
  OALanguage,
} from '../_types';

const MonacoEditor = dynamic(() => import('@monaco-editor/react'), {
  ssr: false,
  loading: () => (
    <div className="h-full w-full bg-[#0c0c0e] flex items-center justify-center font-mono text-xs text-muted-foreground">
      Loading Monaco Code Engine...
    </div>
  ),
});

interface CodeEditorPaneProps {
  activeProblemIdx: number;
  totalProblems: number;
  currentLanguage: OALanguage;
  currentCode: string;
  allowCopyPaste: boolean;
  isRunningTests: boolean;
  isRunningCustom: boolean;
  runCooldown: number;
  testResults: CodeExecutionResult[] | null;
  compileError: string | null;
  consoleTab: 'tests' | 'custom';
  isConsoleOpen: boolean;
  customInputText: string;
  customExecutionResult: CodeExecutionResult | null;
  customFileInputRef: RefObject<HTMLInputElement | null>;
  onLanguageChange: (lang: OALanguage) => void;
  onCodeChange: (code: string) => void;
  onBlockedPaste: (details: string, warning: string) => void;
  onConsoleTabChange: (tab: 'tests' | 'custom') => void;
  onConsoleOpenChange: (open: boolean) => void;
  onCustomInputChange: (val: string) => void;
  onClearCustom: () => void;
  onCustomFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRunTests: () => void;
  onRunCustomInput: () => void;
  onNextProblem: () => void;
  onOpenSubmit: () => void;
}

export function CodeEditorPane({
  activeProblemIdx,
  totalProblems,
  currentLanguage,
  currentCode,
  allowCopyPaste,
  isRunningTests,
  isRunningCustom,
  runCooldown,
  testResults,
  compileError,
  consoleTab,
  isConsoleOpen,
  customInputText,
  customExecutionResult,
  customFileInputRef,
  onLanguageChange,
  onCodeChange,
  onBlockedPaste,
  onConsoleTabChange,
  onConsoleOpenChange,
  onCustomInputChange,
  onClearCustom,
  onCustomFileUpload,
  onRunTests,
  onRunCustomInput,
  onNextProblem,
  onOpenSubmit,
}: CodeEditorPaneProps) {
  const monacoLang =
    currentLanguage === 'cpp' ? 'cpp' : currentLanguage === 'python' ? 'python' : 'java';

  const handleEditorMount = (editor: MonacoEditorLike) => {
    if (allowCopyPaste) return;

    editor.onKeyDown((e) => {
      const isPasteCombo =
        ((e.ctrlKey || e.metaKey) && e.keyCode === 52) || (e.shiftKey && e.keyCode === 45);

      if (isPasteCombo) {
        e.preventDefault();
        e.stopPropagation();
        onBlockedPaste(
          `Keyboard paste shortcut blocked in Question ${activeProblemIdx + 1}`,
          'Clipboard Locked: Copy-pasting is strictly prohibited during this assessment. All code must be typed manually.'
        );
      }
    });

    editor.onDidPaste(() => {
      editor.trigger('keyboard', 'undo', null);
      onBlockedPaste(
        `Context-menu / drag-drop paste intercepted and reverted in Question ${activeProblemIdx + 1}`,
        'Clipboard Locked: External code insertion is prohibited. Paste has been reverted.'
      );
    });
  };

  const showConsoleTray = Boolean(
    isConsoleOpen || testResults || compileError || customExecutionResult
  );

  return (
    <div className="hidden lg:flex flex-1 flex-col bg-[#0c0c0e] overflow-hidden">
      {/* Editor Header: Language Switcher */}
      <div className="h-10 border-b border-border/80 px-4 flex items-center justify-between bg-card/40 shrink-0">
        <div className="flex items-center gap-1">
          {(['cpp', 'python', 'java'] as const).map((langKey) => (
            <button
              key={langKey}
              onClick={() => onLanguageChange(langKey)}
              className={cn(
                'px-2.5 py-1 rounded-lg text-xs font-mono uppercase font-semibold transition-all cursor-pointer border-0',
                currentLanguage === langKey
                  ? 'bg-primary text-primary-foreground font-bold shadow-2xs'
                  : 'text-muted-foreground hover:text-foreground bg-transparent'
              )}
            >
              {langKey === 'cpp' ? 'C++20' : langKey === 'python' ? 'Python 3' : 'Java 21'}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {allowCopyPaste ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-2xs font-mono font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Paste Allowed (Test Mode)
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-2xs font-mono font-medium bg-muted text-muted-foreground border border-border/60">
              Clipboard Locked
            </span>
          )}

          <span className="text-2xs font-mono text-muted-foreground hidden sm:inline">
            VS Code Monaco Engine
          </span>
        </div>
      </div>

      {/* Monaco Code Editor Area */}
      <div className="flex-1 relative overflow-hidden">
        <MonacoEditor
          height="100%"
          language={monacoLang}
          value={currentCode}
          theme="vs-dark"
          onChange={(val) => onCodeChange(val || '')}
          onMount={handleEditorMount as unknown as (editor: unknown) => void}
          options={{
            minimap: { enabled: false },
            fontSize: 13,
            lineNumbers: 'on',
            roundedSelection: false,
            scrollBeyondLastLine: false,
            readOnly: false,
            automaticLayout: true,
            tabSize: 4,
            cursorBlinking: 'smooth',
            cursorSmoothCaretAnimation: 'on',
            bracketPairColorization: { enabled: true },
            formatOnPaste: true,
            wordWrap: 'on',
          }}
        />
      </div>

      {/* Testcase Output Console Tray */}
      {showConsoleTray && (
        <div className="h-64 border-t border-border/80 bg-[#090D12]/95 backdrop-blur-md overflow-hidden flex flex-col font-mono text-xs shrink-0 shadow-lg">
          <div className="h-9 border-b border-border/70 px-4 flex items-center justify-between bg-card/60 shrink-0">
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 bg-muted/60 p-0.5 rounded-lg border border-border/50">
                <button
                  type="button"
                  onClick={() => onConsoleTabChange('tests')}
                  className={cn(
                    'px-3 py-1 rounded-md text-2xs font-semibold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer',
                    consoleTab === 'tests'
                      ? 'bg-background text-foreground shadow-xs font-bold'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  <Terminal className="size-3 text-primary" />
                  <span>Sample Tests</span>
                  {testResults && (
                    <span
                      className={cn(
                        'text-2xs px-1.5 py-0.2 rounded-full font-bold',
                        testResults.every((r) => r.passed)
                          ? 'bg-primary/20 text-primary'
                          : 'bg-red-500/20 text-red-400'
                      )}
                    >
                      {testResults.filter((r) => r.passed).length}/{testResults.length}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => onConsoleTabChange('custom')}
                  className={cn(
                    'px-3 py-1 rounded-md text-2xs font-semibold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer',
                    consoleTab === 'custom'
                      ? 'bg-background text-foreground shadow-xs font-bold'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  <FileText className="size-3 text-emerald-400" />
                  <span>Custom Input (CP)</span>
                  {customExecutionResult && (
                    <span className="text-2xs px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-400 font-bold">
                      {customExecutionResult.status}
                    </span>
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {consoleTab === 'custom' && (
                <>
                  <input
                    type="file"
                    ref={customFileInputRef}
                    accept=".txt"
                    onChange={onCustomFileUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => customFileInputRef.current?.click()}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-2xs font-mono text-muted-foreground hover:text-foreground border border-border/50 hover:bg-muted transition-colors cursor-pointer"
                    title="Upload a .txt file as standard input"
                  >
                    <FileUp className="size-2.5 text-emerald-400" />
                    Upload input.txt
                  </button>
                  {customInputText && (
                    <button
                      type="button"
                      onClick={onClearCustom}
                      className="text-2xs font-mono text-muted-foreground hover:text-red-400 px-1.5 py-0.5 cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </>
              )}

              <button
                type="button"
                onClick={() => onConsoleOpenChange(false)}
                className="text-muted-foreground hover:text-foreground p-1 rounded transition-colors cursor-pointer"
                title="Collapse console"
              >
                <Minimize2 className="size-3.5" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-3">
            {consoleTab === 'tests' && (
              <div className="space-y-2">
                {compileError && (
                  <div className="p-3 rounded-xl border border-red-500/30 bg-red-500/[0.06] text-red-400 space-y-1.5 font-mono text-xs">
                    <div className="flex items-center gap-1.5 font-bold uppercase text-2xs text-red-400">
                      <AlertTriangle className="size-3.5" />
                      <span>Compilation / Syntax Error</span>
                    </div>
                    <pre className="whitespace-pre-wrap text-2xs leading-relaxed max-h-28 overflow-y-auto text-red-300">
                      {compileError}
                    </pre>
                  </div>
                )}

                {testResults && testResults.length > 0 ? (
                  <div className="space-y-1.5">
                    {testResults.map((r, i) => (
                      <div
                        key={r.index ?? i}
                        className={cn(
                          'flex items-center justify-between p-2.5 rounded-lg border text-xs gap-3',
                          r.passed
                            ? 'bg-primary/[0.04] border-primary/20 text-foreground'
                            : 'bg-red-500/[0.04] border-red-500/20 text-foreground'
                        )}
                      >
                        <div className="flex items-center gap-2 overflow-hidden truncate">
                          {r.passed ? (
                            <CheckCircle2 className="size-3.5 text-primary shrink-0" />
                          ) : (
                            <XCircle className="size-3.5 text-red-400 shrink-0" />
                          )}
                          <span className="font-bold shrink-0">Case {r.index}:</span>
                          <span className="text-muted-foreground truncate font-mono text-2xs">
                            {r.input}
                          </span>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          {r.timeMs !== undefined && (
                            <span className="text-2xs text-muted-foreground font-mono hidden sm:inline">
                              ⚡ {r.timeMs}ms
                            </span>
                          )}
                          {r.memoryKb !== undefined && (
                            <span className="text-2xs text-muted-foreground font-mono hidden sm:inline">
                              💾 {(r.memoryKb / 1024).toFixed(1)}MB
                            </span>
                          )}
                          {!r.passed && (
                            <span className="text-2xs text-muted-foreground">
                              Output: <span className="text-red-400">{r.actual}</span> | Expected:{' '}
                              <span className="text-foreground">{r.expected}</span>
                            </span>
                          )}
                          <span
                            className={cn(
                              'font-bold text-2xs',
                              r.passed ? 'text-primary' : 'text-red-400'
                            )}
                          >
                            {r.status || (r.passed ? 'Accepted' : 'Wrong Answer')}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  !compileError && (
                    <div className="py-6 text-center text-xs text-muted-foreground">
                      Click <span className="text-primary font-semibold">&quot;Run Visible Testcases&quot;</span> to compile and test against sample cases.
                    </div>
                  )
                )}
              </div>
            )}

            {consoleTab === 'custom' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 h-full">
                <div className="flex flex-col space-y-1">
                  <div className="flex items-center justify-between text-2xs text-muted-foreground font-bold uppercase">
                    <span>Standard Input (stdin):</span>
                    <span>
                      {customInputText ? `${customInputText.split('\n').length} lines` : 'Empty'}
                    </span>
                  </div>
                  <textarea
                    rows={4}
                    value={customInputText}
                    onChange={(e) => onCustomInputChange(e.target.value)}
                    placeholder="Paste standard input or click 'Upload input.txt' above..."
                    className="flex-1 min-h-[100px] w-full p-2.5 rounded-lg bg-[#0c1017] border border-border/80 text-foreground font-mono text-xs focus:outline-none focus:border-primary/50 resize-none leading-relaxed"
                  />
                </div>

                <div className="flex flex-col space-y-1">
                  <div className="flex items-center justify-between text-2xs text-muted-foreground font-bold uppercase">
                    <span>Standard Output (stdout):</span>
                    {customExecutionResult && (
                      <div className="flex items-center gap-2">
                        {customExecutionResult.timeMs !== undefined && (
                          <span className="text-primary">⚡ {customExecutionResult.timeMs}ms</span>
                        )}
                        {customExecutionResult.memoryKb !== undefined && (
                          <span>💾 {(customExecutionResult.memoryKb / 1024).toFixed(1)}MB</span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-h-[100px] p-2.5 rounded-lg bg-[#0c1017] border border-border/80 font-mono text-xs overflow-y-auto whitespace-pre-wrap leading-relaxed">
                    {isRunningCustom ? (
                      <div className="h-full flex items-center justify-center gap-2 text-muted-foreground">
                        <Loader2 className="size-3.5 animate-spin text-primary" />
                        <span>Executing code with custom input...</span>
                      </div>
                    ) : customExecutionResult ? (
                      <div className="space-y-2">
                        <pre className="text-foreground">
                          {customExecutionResult.actual || 'No output produced.'}
                        </pre>
                        {customExecutionResult.stderr && (
                          <div className="pt-2 border-t border-red-500/20 text-red-400 text-2xs">
                            <div className="font-bold">Standard Error:</div>
                            <pre className="whitespace-pre-wrap">
                              {customExecutionResult.stderr}
                            </pre>
                          </div>
                        )}
                      </div>
                    ) : compileError ? (
                      <pre className="text-red-400">{compileError}</pre>
                    ) : (
                      <span className="text-muted-foreground/60 italic">
                        Output will appear here after clicking &quot;Run with Custom Input&quot;.
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Editor Action Footer */}
      <div className="h-12 border-t border-border/80 px-4 flex items-center justify-between bg-card/40 shrink-0">
        <div className="flex items-center gap-2">
          <button
            onClick={onRunTests}
            disabled={isRunningTests || isRunningCustom || runCooldown > 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-muted hover:bg-muted/80 text-foreground transition-all cursor-pointer border border-border/80 disabled:opacity-50 disabled:cursor-not-allowed shadow-2xs"
          >
            <Play className={cn('size-3.5 text-primary', isRunningTests && 'animate-spin')} />
            <span>
              {isRunningTests
                ? 'Compiling & Running...'
                : runCooldown > 0
                ? `Cooldown (${runCooldown}s)`
                : 'Run Visible Testcases'}
            </span>
          </button>

          <button
            onClick={onRunCustomInput}
            disabled={isRunningTests || isRunningCustom || runCooldown > 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-2xs"
          >
            <FileText className={cn('size-3.5', isRunningCustom && 'animate-spin')} />
            <span>{isRunningCustom ? 'Running Custom...' : 'Run Custom Stdin'}</span>
          </button>

          <button
            onClick={() => onConsoleOpenChange(!isConsoleOpen)}
            className={cn(
              'p-1.5 rounded-xl border transition-colors cursor-pointer text-xs flex items-center gap-1',
              isConsoleOpen
                ? 'bg-card border-primary/40 text-foreground'
                : 'bg-muted/50 border-border/60 text-muted-foreground hover:text-foreground'
            )}
            title="Toggle Console Tray"
          >
            <Terminal className="size-3.5 text-primary" />
            <span className="text-2xs font-mono hidden md:inline">Console</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {activeProblemIdx < totalProblems - 1 ? (
            <button
              onClick={onNextProblem}
              className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-card border border-border text-foreground hover:border-primary/50 transition-colors cursor-pointer"
            >
              <span>Next Question</span>
              <ChevronRight className="size-3.5" />
            </button>
          ) : (
            <button
              onClick={onOpenSubmit}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-bold bg-primary text-primary-foreground hover:bg-primary/90 transition-all cursor-pointer shadow-2xs border-0"
            >
              <Send className="size-3.5" />
              <span>Submit Entire Assessment</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
