import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/db';
import { AssessmentSubmission } from '@/models';
import { withAuth } from '@/lib/auth';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ submissionId: string }> }
) {
  return withAuth(req, async ({ userId }) => {
    await dbConnect();
    const { submissionId } = await params;

    const submission = await AssessmentSubmission.findOne({
      _id: submissionId,
      userId,
    })
      .populate('assessmentId', 'title slug company role durationMinutes passingScore difficulty')
      .lean();

    if (!submission) {
      return NextResponse.json(
        { success: false, message: 'Submission report not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      report: {
        submissionId: String(submission._id),
        status: submission.status,
        startedAt: submission.startedAt,
        submittedAt: submission.submittedAt,
        timeSpentSeconds: submission.timeSpentSeconds,
        assessment: submission.assessmentId,
        // Scoring
        totalScore: submission.totalScore,
        maxScore: submission.maxScore,
        passed: submission.passed,
        percentile: submission.percentile,
        problemResults: submission.problemResults || [],
        // Integrity & Cheating Telemetry
        integrity: {
          cheatingRiskPercentage: submission.cheatingRiskPercentage ?? 0,
          integrityVerdict: submission.integrityVerdict || 'clean',
          tabSwitchCount: submission.tabSwitchCount ?? 0,
          timeAwaySeconds: submission.timeAwaySeconds ?? 0,
          pasteCount: submission.pasteCount ?? 0,
          largePasteDetected: submission.largePasteDetected ?? false,
          pasteAttemptsBlocked: submission.pasteAttemptsBlocked ?? 0,
          keystrokesCount: submission.keystrokesCount ?? 0,
          cameraEnabled: submission.cameraEnabled ?? false,
          micEnabled: submission.micEnabled ?? false,
          faceAbsenceCount: submission.faceAbsenceCount ?? 0,
          multipleFacesCount: submission.multipleFacesCount ?? 0,
          gazeDivertedCount: submission.gazeDivertedCount ?? 0,
          voiceInterruptionCount: submission.voiceInterruptionCount ?? 0,
          activityAnalysisNarrative: submission.activityAnalysisNarrative || '',
          telemetryTimeline: submission.telemetryTimeline || [],
        },
        patternDiagnostic: submission.patternDiagnostic || [],
      },
    });
  });
}
