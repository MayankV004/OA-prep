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

    // Build anonymized cohort benchmarks for the same assessment
    const rawAssessmentId =
      typeof submission.assessmentId === 'object' && submission.assessmentId !== null && '_id' in submission.assessmentId
        ? (submission.assessmentId as { _id: unknown })._id
        : submission.assessmentId;

    const peers = await AssessmentSubmission.find({
      assessmentId: rawAssessmentId,
      status: 'completed',
    })
      .select('totalScore maxScore timeSpentSeconds passed integrityVerdict')
      .sort({ totalScore: -1, timeSpentSeconds: 1 })
      .limit(200)
      .lean();

    const totalAttempts = peers.length;
    const scorePcts = peers.map((p) =>
      Math.round((p.totalScore / Math.max(1, p.maxScore || submission.maxScore || 100)) * 100)
    );
    const avgScorePct =
      totalAttempts > 0 ? Math.round(scorePcts.reduce((a, b) => a + b, 0) / totalAttempts) : 0;
    const passRatePct =
      totalAttempts > 0 ? Math.round((peers.filter((p) => p.passed).length / totalAttempts) * 100) : 0;
    const sortedTimes = peers.map((p) => p.timeSpentSeconds || 0).sort((a, b) => a - b);
    const medianTimeSeconds =
      totalAttempts > 0 ? sortedTimes[Math.floor(sortedTimes.length / 2)] : 0;

    const buckets = [
      { label: '0–25%', count: 0 },
      { label: '26–50%', count: 0 },
      { label: '51–75%', count: 0 },
      { label: '76–100%', count: 0 },
    ];
    for (const pct of scorePcts) {
      if (pct <= 25) buckets[0].count++;
      else if (pct <= 50) buckets[1].count++;
      else if (pct <= 75) buckets[2].count++;
      else buckets[3].count++;
    }

    const userIdx = peers.findIndex((p) => String(p._id) === String(submission._id));
    const userRank = userIdx >= 0 ? userIdx + 1 : totalAttempts;
    const computedPercentile =
      totalAttempts >= 3
        ? Math.min(
            99,
            Math.max(
              1,
              Math.round(
                (peers.filter((p) => p.totalScore <= submission.totalScore).length / totalAttempts) *
                  100
              )
            )
          )
        : submission.percentile;

    const topAnonymized = peers.slice(0, 5).map((p, idx) => ({
      rank: idx + 1,
      scorePct: scorePcts[idx],
      timeSpentSeconds: p.timeSpentSeconds || 0,
      passed: Boolean(p.passed),
      isYou: String(p._id) === String(submission._id),
    }));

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
        percentile: computedPercentile,
        problemResults: submission.problemResults || [],
        cohort: {
          totalAttempts,
          avgScorePct,
          passRatePct,
          medianTimeSeconds,
          userRank,
          percentileIsEstimated: totalAttempts < 3,
          scoreDistribution: buckets,
          topEntries: topAnonymized,
        },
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
