'use client';

import { use } from 'react';
import Link from 'next/link';
import { ArrowLeft, Plus } from 'lucide-react';
import { FlashcardDeck } from '@/components/interview/FlashcardDeck';
import { cn } from '@/lib/utils';
import { useInterviewSubject } from './_hooks/useInterviewSubject';
import { QuestionDrillCard } from './_components/QuestionDrillCard';
import { QuestionFiltersBar } from './_components/QuestionFiltersBar';
import { AddQuestionDialog } from './_components/AddQuestionDialog';

export default function InterviewSubjectPage({
  params,
}: {
  params: Promise<{ subject: string }>;
}) {
  const { subject: slug } = use(params);
  const subject = useInterviewSubject(slug);
  const subjectTitle = subject.group?.name || slug;

  const pct = subject.masteryPct;
  const ringRadius = 15;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc - (Math.min(100, Math.max(0, pct)) / 100) * ringCirc;

  return (
    <div className="w-full pb-20 space-y-8">
      <header className="pt-2 pb-8 border-b border-border flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-3 min-w-0">
          <Link
            href="/interview"
            className="inline-flex items-center gap-1.5 text-xs font-mono text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
          >
            <ArrowLeft className="size-3.5" />
            <span>Interview Q&amp;A</span>
          </Link>

          <div className="flex items-center gap-4">
            <span
              className="relative inline-flex shrink-0 items-center justify-center size-9"
              aria-label={`${pct}% mastered`}
            >
              <svg width="36" height="36" className="-rotate-90" aria-hidden="true">
                <circle
                  cx="18"
                  cy="18"
                  r={ringRadius}
                  fill="none"
                  strokeWidth="2.5"
                  className="stroke-emerald-500/15 dark:stroke-emerald-500/20"
                />
                <circle
                  cx="18"
                  cy="18"
                  r={ringRadius}
                  fill="none"
                  strokeWidth="2.5"
                  strokeDasharray={ringCirc}
                  strokeDashoffset={ringOffset}
                  strokeLinecap="round"
                  className="stroke-emerald-500 transition-[stroke-dashoffset] duration-500 ease-out"
                />
              </svg>
              <span className="absolute font-mono text-[9px] font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                {pct === 100 && subject.questions.length > 0 ? '✓' : pct}
              </span>
            </span>

            <div className="space-y-1 min-w-0">
              <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.03em] leading-[1.05] text-foreground truncate">
                {subjectTitle} Questions
              </h1>
              <p className="text-xs font-mono text-muted-foreground tabular-nums">
                {subject.questions.length} high-frequency questions · {subject.masteredCount} mastered ({pct}%)
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="inline-flex items-center rounded-full border border-border overflow-hidden text-xs font-mono">
            <button
              type="button"
              onClick={() => subject.setViewMode('deck')}
              className={cn(
                'px-3.5 py-1.5 transition-colors cursor-pointer',
                subject.viewMode === 'deck'
                  ? 'bg-emerald-500 text-black font-semibold'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              Flashcards
            </button>
            <button
              type="button"
              onClick={() => subject.setViewMode('list')}
              className={cn(
                'px-3.5 py-1.5 transition-colors cursor-pointer',
                subject.viewMode === 'list'
                  ? 'bg-emerald-500 text-black font-semibold'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              List Mode
            </button>
          </div>

          <button
            type="button"
            onClick={subject.openAddDialog}
            className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full border border-border text-xs font-mono text-foreground hover:border-emerald-500/50 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
          >
            <Plus className="size-3.5" />
            <span>Add card</span>
          </button>
        </div>
      </header>

      {subject.viewMode === 'deck' ? (
        subject.isLoading ? (
          <div className="h-[460px] rounded-xl border border-border bg-surface-sunken/30" />
        ) : (
          <FlashcardDeck
            questions={subject.questions}
            subjectName={subjectTitle}
            onRateCard={subject.handleRateCard}
            onToggleBookmark={subject.handleToggleBookmark}
            onSwitchToListMode={() => subject.setViewMode('list')}
          />
        )
      ) : (
        <div className="space-y-6">
          <QuestionFiltersBar
            totalCount={subject.questions.length}
            searchQuery={subject.searchQuery}
            selectedDifficulty={subject.selectedDifficulty}
            selectedTag={subject.selectedTag}
            scopeFilter={subject.scopeFilter}
            isDrillMode={subject.isDrillMode}
            allTags={subject.allTags}
            onSearchChange={subject.setSearchQuery}
            onDifficultyChange={subject.setSelectedDifficulty}
            onTagChange={subject.setSelectedTag}
            onScopeChange={subject.setScopeFilter}
            onToggleDrillMode={() => subject.setIsDrillMode(!subject.isDrillMode)}
            onToggleAll={subject.toggleAll}
          />

          {subject.isLoading ? (
            <div className="divide-y divide-border border-t border-b border-border">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-20 py-4" />
              ))}
            </div>
          ) : subject.filteredQuestions.length === 0 ? (
            <div className="py-14 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p className="text-sm text-muted-foreground">
                No questions matched your search or active filter.
              </p>
              <button
                type="button"
                onClick={subject.clearFilters}
                className="h-9 px-4 rounded-full border border-border text-xs font-medium text-foreground hover:border-emerald-500/50 transition-colors cursor-pointer w-fit"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div className="divide-y divide-border border-t border-b border-border">
              {subject.filteredQuestions.map((q, index) => (
                <QuestionDrillCard
                  key={q._id}
                  q={q}
                  index={index}
                  isDrillMode={subject.isDrillMode}
                  isOpen={Boolean(subject.openIds[q._id])}
                  onToggle={() => subject.handleToggleCard(q._id)}
                  onToggleBookmark={subject.handleToggleBookmark}
                  onQuickStatus={subject.handleQuickStatus}
                />
              ))}
            </div>
          )}
        </div>
      )}

      <AddQuestionDialog
        subjectTitle={subjectTitle}
        form={subject.addForm}
        isSaving={subject.isCreating}
        onOpenChange={subject.setAddDialogOpen}
        onChangeField={subject.setAddField}
        onSubmit={subject.handleAddSubmit}
      />
    </div>
  );
}
