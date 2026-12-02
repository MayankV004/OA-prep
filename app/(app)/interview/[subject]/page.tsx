'use client';

import { use } from 'react';
import Link from 'next/link';
import { ArrowLeft, ListFilter, Plus, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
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

  return (
    <div className="space-y-8 pb-16">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-1 pb-5 border-b border-border/50">
        <div className="space-y-1.5 min-w-0">
          <h1 className="font-display text-3xl sm:text-4xl font-black tracking-tight text-foreground">
            {subjectTitle} Questions
          </h1>
          <p className="text-sm text-muted-foreground font-normal">
            {subject.questions.length} high-frequency questions · {subject.masteredCount} mastered (
            {subject.masteryPct}%)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0 self-start sm:self-center">
          <Link
            href="/interview"
            className="text-xs font-semibold text-muted-foreground hover:text-foreground transition-all px-3 py-1.5 rounded-xl border border-border/60 bg-card/60 hover:bg-card shadow-2xs flex items-center gap-1.5"
          >
            <ArrowLeft className="size-3.5" />
            <span>All Subjects</span>
          </Link>

          <div className="p-1 rounded-xl bg-card/80 border border-border/40 flex items-center gap-1 shadow-2xs">
            <button
              type="button"
              onClick={() => subject.setViewMode('deck')}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer',
                subject.viewMode === 'deck'
                  ? 'bg-emerald-500 text-black shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Zap className="size-3.5" />
              <span>3D Flashcards</span>
            </button>
            <button
              type="button"
              onClick={() => subject.setViewMode('list')}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer',
                subject.viewMode === 'list'
                  ? 'bg-emerald-500 text-black shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <ListFilter className="size-3.5" />
              <span>List Mode</span>
            </button>
          </div>

          <Button
            type="button"
            onClick={subject.openAddDialog}
            className="bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/30 font-bold text-xs gap-1.5 shadow-xs"
          >
            <Plus className="size-3.5" />
            <span>Add Card</span>
          </Button>
        </div>
      </div>

      {subject.viewMode === 'deck' ? (
        subject.isLoading ? (
          <div className="h-[460px] rounded-3xl bg-card/50 border border-border/30 p-8 space-y-4 animate-pulse" />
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
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="h-24 rounded-2xl bg-card/50 border border-border/30 p-5 space-y-2 animate-pulse"
                />
              ))}
            </div>
          ) : subject.filteredQuestions.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border/60 bg-card/40 p-10 text-center shadow-xs">
              <p className="text-sm text-muted-foreground">
                No questions matched your search query or active filter.
              </p>
              <button
                type="button"
                onClick={subject.clearFilters}
                className="mt-3 text-xs font-semibold text-emerald-400 hover:underline"
              >
                Clear all filters
              </button>
            </div>
          ) : (
            <div className="space-y-3.5">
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
