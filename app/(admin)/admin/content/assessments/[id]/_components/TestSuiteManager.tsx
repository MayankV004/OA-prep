'use client';

import type { RefObject } from 'react';
import {
  Check,
  Eye,
  EyeOff,
  FileDown,
  FileText,
  FileUp,
  Plus,
  RefreshCw,
  Terminal,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { formatTestCasesToText } from '@/lib/cp/testcaseParser';
import type { TestCase } from '../_types';

interface TestSuiteManagerProps {
  testCases: TestCase[];
  testSuiteMode: 'cards' | 'raw_txt';
  rawTxtInput: string;
  fileInputRef: RefObject<HTMLInputElement | null>;
  onSwitchMode: (mode: 'cards' | 'raw_txt') => void;
  onRawTxtChange: (text: string) => void;
  onSyncRawTxt: () => void;
  onFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onDownloadTxt: () => void;
  onAddTestCase: () => void;
  onRemoveTestCase: (idx: number) => void;
  onUpdateTestCases: (nextCases: TestCase[]) => void;
}

export function TestSuiteManager({
  testCases,
  testSuiteMode,
  rawTxtInput,
  fileInputRef,
  onSwitchMode,
  onRawTxtChange,
  onSyncRawTxt,
  onFileUpload,
  onDownloadTxt,
  onAddTestCase,
  onRemoveTestCase,
  onUpdateTestCases,
}: TestSuiteManagerProps) {
  return (
    <div className="space-y-4 pt-4 border-t border-border/60">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Label className="text-xs font-semibold flex items-center gap-1.5">
              <Check className="size-3.5 text-emerald-500" />
              Test Suite ({testCases.length} Cases)
            </Label>
            <span className="text-2xs font-mono px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              {testCases.filter((c) => !c.isHidden).length} Visible Sample
            </span>
            <span className="text-2xs font-mono px-2 py-0.5 rounded-md bg-muted text-muted-foreground border border-border/50">
              {testCases.filter((c) => c.isHidden).length} Hidden
            </span>
          </div>
          <p className="text-2xs text-muted-foreground mt-0.5">
            Support for standard CP plain text files (.txt), input/output blocks, and hidden test suites.
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-2">
          <input
            type="file"
            ref={fileInputRef}
            accept=".txt"
            onChange={onFileUpload}
            className="hidden"
          />

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            className="h-7 text-2xs font-semibold border-emerald-500/30 hover:border-emerald-500 hover:bg-emerald-500/10 text-emerald-400 cursor-pointer"
          >
            <FileUp className="size-3 mr-1" />
            Upload .txt File
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onDownloadTxt}
            className="h-7 text-2xs font-semibold cursor-pointer"
          >
            <FileDown className="size-3 mr-1" />
            Download .txt File
          </Button>

          <div className="flex items-center gap-0.5 bg-muted/60 p-0.5 rounded-lg border border-border/50">
            <button
              type="button"
              onClick={() => onSwitchMode('cards')}
              className={`px-2.5 py-1 rounded-md text-2xs font-semibold transition-all ${
                testSuiteMode === 'cards'
                  ? 'bg-background text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Visual Cards
            </button>
            <button
              type="button"
              onClick={() => onSwitchMode('raw_txt')}
              className={`px-2.5 py-1 rounded-md text-2xs font-semibold transition-all flex items-center gap-1 ${
                testSuiteMode === 'raw_txt'
                  ? 'bg-background text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <FileText className="size-3 text-emerald-500" />
              CP Raw Text (.txt)
            </button>
          </div>
        </div>
      </div>

      {testSuiteMode === 'raw_txt' ? (
        <div className="p-4 rounded-xl border border-border/70 bg-[#090D12] space-y-3">
          <div className="p-3 rounded-lg border border-emerald-500/20 bg-emerald-500/[0.04] text-xs space-y-1.5 font-mono">
            <div className="flex items-center justify-between font-bold text-foreground">
              <span className="flex items-center gap-1.5 text-emerald-400">
                <Terminal className="size-3.5" />
                Competitive Programming Format Standard
              </span>
              <button
                type="button"
                onClick={() => {
                  onRawTxtChange(
                    formatTestCasesToText([
                      {
                        input: '5\n1 2 3 4 5',
                        expectedOutput: '15',
                        isHidden: false,
                        explanation: 'Sample visible testcase',
                      },
                      {
                        input: '3\n10 20 30',
                        expectedOutput: '60',
                        isHidden: true,
                        explanation: 'Hidden boundary testcase',
                      },
                      {
                        input: '1\n999',
                        expectedOutput: '999',
                        isHidden: true,
                        explanation: 'Single element edge case',
                      },
                    ])
                  );
                }}
                className="text-2xs text-muted-foreground hover:text-emerald-400 underline underline-offset-2"
              >
                Load Sample Template
              </button>
            </div>
            <p className="text-muted-foreground text-2xs leading-relaxed">
              Each case begins with <code className="text-emerald-400">=== CASE N ===</code>{' '}
              followed by <code className="text-emerald-400">[SAMPLE]</code> or{' '}
              <code className="text-amber-400">[HIDDEN]</code>, then{' '}
              <code className="text-foreground">--- INPUT ---</code> and{' '}
              <code className="text-foreground">--- OUTPUT ---</code>. Multiline stdin and
              whitespace are preserved exactly as in CP judges.
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-2xs font-mono text-muted-foreground">
              <span>testcases.txt (Editable Buffer)</span>
              <span>{rawTxtInput.split('\n').length} lines</span>
            </div>
            <Textarea
              rows={14}
              value={rawTxtInput}
              onChange={(e) => onRawTxtChange(e.target.value)}
              className="font-mono text-xs leading-relaxed bg-[#0c1017] text-emerald-300 border-border/80 selection:bg-emerald-500/20"
              placeholder="=== CASE 1 ===&#10;[SAMPLE]&#10;--- INPUT ---&#10;5&#10;1 2 3 4 5&#10;--- OUTPUT ---&#10;15&#10;&#10;=== CASE 2 ===&#10;[HIDDEN]&#10;--- INPUT ---&#10;3&#10;10 20 30&#10;--- OUTPUT ---&#10;60"
            />
          </div>

          <div className="flex items-center justify-between pt-1">
            <p className="text-2xs text-muted-foreground">
              Click sync to validate and update the problem test suite.
            </p>
            <Button
              type="button"
              onClick={onSyncRawTxt}
              className="bg-emerald-500 hover:bg-emerald-400 text-black font-semibold text-xs h-8 px-4 rounded-lg shadow-xs cursor-pointer"
            >
              <RefreshCw className="size-3.5 mr-1.5" />
              Parse & Sync into Problem Cases
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onAddTestCase}
              className="h-7 text-2xs font-semibold cursor-pointer"
            >
              <Plus className="size-3 mr-1" />
              Add Test Case Card
            </Button>
          </div>

          <div className="space-y-3">
            {testCases.map((tc, tcIdx) => (
              <div
                key={tcIdx}
                className="p-3.5 rounded-xl border border-border/70 bg-card/50 space-y-3"
              >
                <div className="flex items-center justify-between text-2xs">
                  <span className="font-mono font-bold text-foreground">
                    Test Case #{tcIdx + 1}
                  </span>

                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-1.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={tc.isHidden}
                        onChange={(e) => {
                          const nextCases = testCases.map((item, i) =>
                            i === tcIdx ? { ...item, isHidden: e.target.checked } : item
                          );
                          onUpdateTestCases(nextCases);
                        }}
                        className="rounded border-border text-emerald-500 focus:ring-emerald-500"
                      />
                      {tc.isHidden ? (
                        <span className="flex items-center gap-1 text-amber-500 font-semibold">
                          <EyeOff className="size-3" /> Hidden Test
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-emerald-500 font-semibold">
                          <Eye className="size-3" /> Visible Sample
                        </span>
                      )}
                    </label>

                    <button
                      type="button"
                      onClick={() => onRemoveTestCase(tcIdx)}
                      className="text-muted-foreground hover:text-destructive p-1 transition-colors cursor-pointer"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <span className="text-2xs font-mono text-muted-foreground">
                      Standard Input (stdin):
                    </span>
                    <Textarea
                      rows={2}
                      value={tc.input}
                      onChange={(e) => {
                        const nextCases = testCases.map((item, i) =>
                          i === tcIdx ? { ...item, input: e.target.value } : item
                        );
                        onUpdateTestCases(nextCases);
                      }}
                      className="font-mono text-xs"
                      placeholder="Input lines..."
                    />
                  </div>

                  <div className="space-y-1">
                    <span className="text-2xs font-mono text-muted-foreground">
                      Expected Output (stdout):
                    </span>
                    <Textarea
                      rows={2}
                      value={tc.expectedOutput}
                      onChange={(e) => {
                        const nextCases = testCases.map((item, i) =>
                          i === tcIdx ? { ...item, expectedOutput: e.target.value } : item
                        );
                        onUpdateTestCases(nextCases);
                      }}
                      className="font-mono text-xs"
                      placeholder="Expected output..."
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
