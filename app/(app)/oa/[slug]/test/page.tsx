'use client';

import { use, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { ProctorCameraPip } from '@/components/oa/ProctorCameraPip';
import { useProctoringTelemetry } from './_hooks/useProctoringTelemetry';
import { useOaSession } from './_hooks/useOaSession';
import { useCodeExecution } from './_hooks/useCodeExecution';
import { ProctorHeader } from './_components/ProctorHeader';
import { ProblemStatementPane } from './_components/ProblemStatementPane';
import { CodeEditorPane } from './_components/CodeEditorPane';
import { SubmitAssessmentModal } from './_components/SubmitAssessmentModal';

export default function AssessmentTestRunnerPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const proctor = useProctoringTelemetry();
  const session = useOaSession({
    slug,
    telemetryPayload: proctor.telemetryPayload,
    onNavigationWarning: proctor.setProctorWarning,
    onKeystroke: proctor.recordKeystroke,
  });

  const execution = useCodeExecution({
    currentProblem: session.currentProblem,
    currentLanguage: session.currentLanguage,
    currentCode: session.currentCode,
    onWarning: proctor.setProctorWarning,
  });

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const handleSelectProblem = (idx: number) => {
    session.setActiveProblemIdx(idx);
    execution.resetProblemResults();
  };

  if (session.loading) {
    return (
      <div className="h-screen w-screen bg-[#09090b] flex items-center justify-center text-foreground">
        <div className="flex items-center gap-3">
          <Loader2 className="size-6 animate-spin text-primary" />
          <span className="text-sm font-mono font-medium">Entering Proctored Assessment Room...</span>
        </div>
      </div>
    );
  }

  if (!session.assessment || !session.currentProblem) {
    return null;
  }

  const allowCopyPaste = process.env.NEXT_PUBLIC_ALLOW_COPY_PASTE === 'true';

  return (
    <div
      className="h-screen w-screen flex flex-col bg-background text-foreground overflow-hidden select-none font-sans overscroll-none touch-pan-y"
      style={{ overscrollBehavior: 'none' }}
    >
      <ProctorHeader
        company={session.assessment.company}
        problems={session.assessment.problems}
        activeProblemIdx={session.activeProblemIdx}
        secondsRemaining={session.secondsRemaining}
        tabSwitchCount={proctor.tabSwitchCount}
        isFullscreen={isFullscreen}
        proctorWarning={proctor.proctorWarning}
        onSelectProblem={handleSelectProblem}
        onToggleFullscreen={toggleFullscreen}
        onDismissWarning={() => proctor.setProctorWarning(null)}
        onOpenSubmit={() => session.setIsSubmitModalOpen(true)}
      />

      <div className="flex-1 flex overflow-hidden">
        <ProblemStatementPane
          slug={slug}
          problem={session.currentProblem}
          problemIndex={session.activeProblemIdx}
          totalProblems={session.assessment.problems.length}
        />

        <CodeEditorPane
          activeProblemIdx={session.activeProblemIdx}
          totalProblems={session.assessment.problems.length}
          currentLanguage={session.currentLanguage}
          currentCode={session.currentCode}
          allowCopyPaste={allowCopyPaste}
          isRunningTests={execution.isRunningTests}
          isRunningCustom={execution.isRunningCustom}
          runCooldown={execution.runCooldown}
          testResults={execution.testResults}
          compileError={execution.compileError}
          consoleTab={execution.consoleTab}
          isConsoleOpen={execution.isConsoleOpen}
          customInputText={execution.customInputText}
          customExecutionResult={execution.customExecutionResult}
          customFileInputRef={execution.customFileInputRef}
          onLanguageChange={session.handleLanguageChange}
          onCodeChange={session.handleCodeChange}
          onBlockedPaste={proctor.recordBlockedPaste}
          onConsoleTabChange={execution.setConsoleTab}
          onConsoleOpenChange={execution.setIsConsoleOpen}
          onCustomInputChange={execution.setCustomInputText}
          onClearCustom={() => {
            execution.setCustomInputText('');
            execution.setCustomExecutionResult(null);
          }}
          onCustomFileUpload={execution.handleCustomFileUpload}
          onRunTests={execution.handleRunTests}
          onRunCustomInput={execution.handleRunCustomInput}
          onNextProblem={() => handleSelectProblem(session.activeProblemIdx + 1)}
          onOpenSubmit={() => session.setIsSubmitModalOpen(true)}
        />
      </div>

      {session.isSubmitModalOpen && (
        <SubmitAssessmentModal
          secondsRemaining={session.secondsRemaining}
          problemCount={session.assessment.problems.length}
          tabSwitchCount={proctor.tabSwitchCount}
          largePasteDetected={proctor.largePasteDetected}
          isSubmitting={session.isSubmitting}
          onClose={() => session.setIsSubmitModalOpen(false)}
          onConfirm={() => session.triggerFinalSubmit(false)}
        />
      )}

      <ProctorCameraPip
        onViolation={proctor.handleProctorViolation}
        onMediaStateChange={proctor.handleMediaStateChange}
      />
    </div>
  );
}
