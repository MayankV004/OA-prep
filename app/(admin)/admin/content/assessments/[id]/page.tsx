'use client';

import { use } from 'react';
import Link from 'next/link';
import { ArrowLeft, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAssessmentEditor } from './_hooks/useAssessmentEditor';
import { AssessmentMetadataCard } from './_components/AssessmentMetadataCard';
import { CompanyInstructionsCard } from './_components/CompanyInstructionsCard';
import { ProblemSuiteCard } from './_components/ProblemSuiteCard';

export default function AdminAssessmentEditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const editor = useAssessmentEditor(id);

  if (editor.isLoading) {
    return (
      <div className="py-12 text-center text-muted-foreground">
        Loading assessment definition...
      </div>
    );
  }

  return (
    <form onSubmit={editor.handleSubmit} className="space-y-8 max-w-5xl mx-auto pb-16">
      <header className="pt-1 pb-6 border-b border-border flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <Link
            href="/admin/content/assessments"
            className="inline-flex items-center text-xs font-mono text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="size-3.5 mr-1" />
            Back to Company OAs
          </Link>
          <h1 className="font-display text-3xl font-bold tracking-[-0.03em] text-foreground">
            {editor.isNew
              ? 'Create Company Assessment'
              : `Edit: ${editor.formData.title || 'OA'}`}
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Configure assessment metadata, instructions, problem statements, starter codes, and test cases.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <Button
            type="button"
            variant="outline"
            render={<Link href="/admin/content/assessments" />}
          >
            Cancel
          </Button>

          <Button
            type="submit"
            disabled={editor.isSaving}
            className="bg-emerald-500 hover:bg-emerald-400 text-black font-semibold h-10 px-6 rounded-md"
          >
            <Save className="size-4 mr-2" />
            {editor.isSaving ? 'Saving...' : 'Save Assessment'}
          </Button>
        </div>
      </header>

      <AssessmentMetadataCard
        formData={editor.formData}
        onChange={editor.setFormData}
        onAutoSlug={editor.handleAutoSlug}
      />

      <CompanyInstructionsCard
        instructions={editor.formData.companyInstructions}
        onAddInstruction={editor.handleAddInstruction}
        onRemoveInstruction={editor.handleRemoveInstruction}
        onChangeForm={editor.setFormData}
      />

      <ProblemSuiteCard
        problems={editor.formData.problems}
        activeProblemIdx={editor.activeProblemIdx}
        currentProblem={editor.currentProblem}
        activeLangTab={editor.activeLangTab}
        testSuiteMode={editor.testSuiteMode}
        rawTxtInput={editor.rawTxtInput}
        fileInputRef={editor.fileInputRef}
        onSelectProblem={(idx) => editor.selectProblem(idx)}
        onAddProblem={editor.handleAddProblem}
        onRemoveProblem={editor.handleRemoveProblem}
        onUpdateProblem={editor.updateCurrentProblem}
        onLangTabChange={editor.setActiveLangTab}
        onLoadCpTemplates={editor.handleLoadCpTemplates}
        onSwitchTestSuiteMode={editor.switchTestSuiteMode}
        onRawTxtChange={editor.setRawTxtInput}
        onSyncRawTxt={editor.handleSyncRawTxt}
        onFileUpload={editor.handleFileUpload}
        onDownloadTxt={editor.handleDownloadTxt}
        onAddTestCase={editor.handleAddTestCase}
        onRemoveTestCase={editor.handleRemoveTestCase}
      />
    </form>
  );
}
