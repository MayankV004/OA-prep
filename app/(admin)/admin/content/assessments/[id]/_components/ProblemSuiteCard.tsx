'use client';

import type { RefObject } from 'react';
import { Code2, FileCode, Layers, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Text } from '@/components/ui/typography';
import type {
  AssessmentDifficulty,
  AssessmentLanguage,
  AssessmentProblemForm,
  TestCase,
} from '../_types';
import { TestSuiteManager } from './TestSuiteManager';

interface ProblemSuiteCardProps {
  problems: AssessmentProblemForm[];
  activeProblemIdx: number;
  currentProblem?: AssessmentProblemForm;
  activeLangTab: AssessmentLanguage;
  testSuiteMode: 'cards' | 'raw_txt';
  rawTxtInput: string;
  fileInputRef: RefObject<HTMLInputElement | null>;
  onSelectProblem: (idx: number) => void;
  onAddProblem: () => void;
  onRemoveProblem: (idx: number) => void;
  onUpdateProblem: (partial: Partial<AssessmentProblemForm>) => void;
  onLangTabChange: (lang: AssessmentLanguage) => void;
  onLoadCpTemplates: () => void;
  onSwitchTestSuiteMode: (mode: 'cards' | 'raw_txt') => void;
  onRawTxtChange: (val: string) => void;
  onSyncRawTxt: () => void;
  onFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onDownloadTxt: () => void;
  onAddTestCase: () => void;
  onRemoveTestCase: (idx: number) => void;
}

export function ProblemSuiteCard({
  problems,
  activeProblemIdx,
  currentProblem,
  activeLangTab,
  testSuiteMode,
  rawTxtInput,
  fileInputRef,
  onSelectProblem,
  onAddProblem,
  onRemoveProblem,
  onUpdateProblem,
  onLangTabChange,
  onLoadCpTemplates,
  onSwitchTestSuiteMode,
  onRawTxtChange,
  onSyncRawTxt,
  onFileUpload,
  onDownloadTxt,
  onAddTestCase,
  onRemoveTestCase,
}: ProblemSuiteCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3">
        <div>
          <CardTitle className="text-base font-bold flex items-center gap-2">
            <Layers className="size-4 text-emerald-500" />
            Problem Suite ({problems.length} {problems.length === 1 ? 'task' : 'tasks'})
          </CardTitle>
          <Text size="micro" tone="muted">
            Select or add questions included in this timed assessment.
          </Text>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onAddProblem}
          className="h-8 text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20"
        >
          <Plus className="size-3.5 mr-1" />
          Add Another Problem
        </Button>
      </CardHeader>

      <CardContent className="space-y-6">
        <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-border/50">
          {problems.map((prob, idx) => (
            <div key={idx} className="flex items-center shrink-0">
              <button
                type="button"
                onClick={() => onSelectProblem(idx)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  activeProblemIdx === idx
                    ? 'bg-emerald-500 text-black shadow-xs'
                    : 'bg-muted/60 text-muted-foreground hover:text-foreground'
                }`}
              >
                Q{idx + 1}: {prob.title || 'Untitled'}
              </button>
              {problems.length > 1 && (
                <button
                  type="button"
                  onClick={() => onRemoveProblem(idx)}
                  title="Delete Problem"
                  className="p-1 text-muted-foreground hover:text-destructive transition-colors -ml-1.5"
                >
                  <Trash2 className="size-3" />
                </button>
              )}
            </div>
          ))}
        </div>

        {currentProblem && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div className="sm:col-span-2 space-y-1.5">
                <Label className="text-xs font-semibold">Problem Title *</Label>
                <Input
                  value={currentProblem.title}
                  onChange={(e) => onUpdateProblem({ title: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Internal ID / Slug *</Label>
                <Input
                  value={currentProblem.id}
                  onChange={(e) => onUpdateProblem({ id: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Max Score</Label>
                <Input
                  type="number"
                  value={currentProblem.score}
                  onChange={(e) => onUpdateProblem({ score: Number(e.target.value) })}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Difficulty</Label>
                <select
                  value={currentProblem.difficulty}
                  onChange={(e) =>
                    onUpdateProblem({ difficulty: e.target.value as AssessmentDifficulty })
                  }
                  className="w-full h-10 rounded-lg bg-surface-sunken px-3 text-sm text-foreground outline-none border border-border"
                >
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Pattern Tag</Label>
                <Input
                  placeholder="e.g. sliding-window, dynamic-programming, graphs"
                  value={currentProblem.patternTag}
                  onChange={(e) => onUpdateProblem({ patternTag: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">
                Problem Statement (Markdown Supported)
              </Label>
              <Textarea
                rows={6}
                className="font-mono text-xs leading-relaxed"
                value={currentProblem.description}
                onChange={(e) => onUpdateProblem({ description: e.target.value })}
                placeholder="Describe problem specifications, inputs, outputs, examples, and constraints..."
                required
              />
            </div>

            <div className="space-y-2 pt-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <Label className="text-xs font-semibold flex items-center gap-1.5">
                  <FileCode className="size-3.5 text-emerald-500" />
                  Starter Code Templates
                </Label>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={onLoadCpTemplates}
                    className="h-7 text-2xs font-mono font-semibold text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10 cursor-pointer"
                  >
                    <Code2 className="size-3 mr-1" />
                    Load CP Standard I/O (cin/stdin)
                  </Button>

                  <div className="flex items-center gap-1 bg-muted/60 p-0.5 rounded-lg border border-border/50">
                    {(['cpp', 'python', 'java'] as const).map((lang) => (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => onLangTabChange(lang)}
                        className={`px-3 py-1 rounded-md text-2xs font-mono font-bold uppercase transition-all ${
                          activeLangTab === lang
                            ? 'bg-background text-foreground shadow-xs'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {lang === 'cpp' ? 'C++' : lang}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <Textarea
                rows={8}
                className="font-mono text-xs leading-relaxed bg-[#090D12] text-emerald-300 border-border/80"
                value={currentProblem.starterCode[activeLangTab]}
                onChange={(e) =>
                  onUpdateProblem({
                    starterCode: {
                      ...currentProblem.starterCode,
                      [activeLangTab]: e.target.value,
                    },
                  })
                }
                placeholder={`Provide default ${activeLangTab.toUpperCase()} template with required method signature or standard I/O...`}
              />
            </div>

            <TestSuiteManager
              testCases={currentProblem.testCases}
              testSuiteMode={testSuiteMode}
              rawTxtInput={rawTxtInput}
              fileInputRef={fileInputRef}
              onSwitchMode={onSwitchTestSuiteMode}
              onRawTxtChange={onRawTxtChange}
              onSyncRawTxt={onSyncRawTxt}
              onFileUpload={onFileUpload}
              onDownloadTxt={onDownloadTxt}
              onAddTestCase={onAddTestCase}
              onRemoveTestCase={onRemoveTestCase}
              onUpdateTestCases={(nextCases: TestCase[]) =>
                onUpdateProblem({ testCases: nextCases })
              }
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
