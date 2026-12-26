import { NextResponse } from 'next/server';
import { z } from 'zod';
import { dbConnect } from '@/lib/db';
import { Assessment, AssessmentSubmission } from '@/models';
import type { IAssessmentProblem, ITestCase } from '@/models/assessment';
import type { IPatternDiagnostic, IProblemResult } from '@/models/assessmentSubmission';
import { withAuth } from '@/lib/auth';
import { generateActivityAnalysis } from '@/lib/proctor/activity-analyzer';
import { executeTestCases } from '@/lib/runner/judge0';
import { SupportedLanguage } from '@/lib/runner/types';
import { logger } from '@/lib/telemetry/logger';

const submitSchema = z.object({
  submissionId: z.string().min(1).nullish(),
  solutions: z
    .array(
      z.object({
        problemId: z.string().min(1),
        code: z.string().optional().default(''),
        language: z.enum(['cpp', 'python', 'java']).optional().default('cpp'),
        timeSpentSeconds: z.number().nonnegative().optional().default(0),
      })
    )
    .optional()
    .default([]),
  telemetry: z.record(z.string(), z.unknown()).optional().default({}),
});

export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  return withAuth(req, async ({ userId }) => {
    await dbConnect();
    const { slug } = await params;

    const assessment = await Assessment.findOne({ slug });
    if (!assessment) {
      return NextResponse.json(
        { success: false, message: 'Assessment not found' },
        { status: 404 }
      );
    }

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return NextResponse.json(
        { success: false, message: 'Invalid JSON submission payload' },
        { status: 400 }
      );
    }

    const parsedBody = submitSchema.safeParse(rawBody);
    if (!parsedBody.success) {
      return NextResponse.json(
        { success: false, message: 'Invalid submission payload' },
        { status: 400 }
      );
    }

    const { submissionId, solutions, telemetry } = parsedBody.data;

    let submission = null;
    if (submissionId) {
      submission = await AssessmentSubmission.findOne({
        _id: submissionId,
        userId,
      });
    }

    if (!submission) {
      submission = await AssessmentSubmission.findOne({
        userId,
        assessmentId: assessment._id,
        status: 'in_progress',
      }).sort({ createdAt: -1 });
    }

    if (!submission) {
      return NextResponse.json(
        { success: false, message: 'No active assessment session found' },
        { status: 400 }
      );
    }

    // Idempotent guard: If already graded, return saved results without re-running Judge0 or AI analyzer
    if (submission.status === 'completed') {
      return NextResponse.json({
        success: true,
        submissionId: String(submission._id),
        totalScore: submission.totalScore,
        maxScore: submission.maxScore,
        passed: submission.passed,
        percentile: submission.percentile,
        cheatingRiskPercentage: submission.cheatingRiskPercentage,
        integrityVerdict: submission.integrityVerdict,
        patternDiagnostics: submission.patternDiagnostic,
      });
    }

    // 1. Grade each problem using Judge0 execution engine
    const problemResults: IProblemResult[] = [];
    const patternDiagnostics: IPatternDiagnostic[] = [];
    let totalScore = 0;
    const problemsList = (assessment.problems || []) as IAssessmentProblem[];
    const maxScore = problemsList.reduce((acc: number, p) => acc + (p.score || 50), 0);

    for (const problem of problemsList) {
      const sol = solutions.find((s) => s.problemId === problem.id);
      const code = sol?.code?.trim() || '';
      const language = (sol?.language || 'cpp') as SupportedLanguage;
      const timeSpent = sol?.timeSpentSeconds || 0;
      const testCases = (problem.testCases || []) as ITestCase[];
      const totalTestCases = testCases.length;
      const starter = (problem.starterCode?.[language] || '').trim();

      let passedTestCases = 0;
      let status: 'accepted' | 'partial' | 'wrong_answer' | 'time_limit_exceeded' = 'wrong_answer';

      if (!code || code === starter) {
        passedTestCases = 0;
        status = 'wrong_answer';
      } else {
        // Execute against all test cases (visible + hidden)
        const execResponse = await executeTestCases(
          code,
          language,
          testCases.map((tc) => ({
            input: tc.input,
            expectedOutput: tc.expectedOutput,
            isHidden: tc.isHidden,
            explanation: tc.explanation,
          })),
          problem.patternTag,
          starter
        );

        passedTestCases = execResponse.passedCount;

        const hasTle = execResponse.results.some((r) => r.statusId === 5);
        if (hasTle) {
          status = 'time_limit_exceeded';
        } else if (passedTestCases === totalTestCases && totalTestCases > 0) {
          status = 'accepted';
        } else if (passedTestCases > 0) {
          status = 'partial';
        } else {
          status = 'wrong_answer';
        }
      }

      const problemScore = Math.round((passedTestCases / Math.max(1, totalTestCases)) * (problem.score || 50));
      totalScore += problemScore;

      problemResults.push({
        problemId: problem.id,
        code,
        language,
        passedTestCases,
        totalTestCases,
        score: problemScore,
        timeSpentSeconds: timeSpent,
        status,
      });

      // Pattern Diagnostic recommendation
      if (passedTestCases === totalTestCases) {
        patternDiagnostics.push({
          patternTag: problem.patternTag,
          verdict: 'mastered',
          recommendation: `Solid execution of ${problem.patternTag}. All edge cases and boundary limits satisfied.`,
        });
      } else if (passedTestCases > 0) {
        patternDiagnostics.push({
          patternTag: problem.patternTag,
          verdict: 'needs_practice',
          recommendation: `Passed initial cases on ${problem.patternTag} but failed on hidden constraint bounds. Practice variation edge cases in the DSA section.`,
        });
      } else {
        patternDiagnostics.push({
          patternTag: problem.patternTag,
          verdict: 'failed',
          recommendation: `Could not formulate optimal approach for ${problem.patternTag}. Revisit the core template and variations on the BigO Roadmap.`,
        });
      }
    }

    // 2. Multi-Modal Proctor Integrity & Cheating Probability Calculation
    const tabSwitchCount = Number(telemetry.tabSwitchCount) || 0;
    const timeAwaySeconds = Number(telemetry.timeAwaySeconds) || 0;
    const pasteCount = Number(telemetry.pasteCount) || 0;
    const largePasteDetected = Boolean(telemetry.largePasteDetected);
    const pasteAttemptsBlocked = Number(telemetry.pasteAttemptsBlocked) || 0;
    const keystrokesCount = Number(telemetry.keystrokesCount) || 0;

    // Biometrics Telemetry
    const cameraEnabled = Boolean(telemetry.cameraEnabled);
    const micEnabled = Boolean(telemetry.micEnabled);
    const faceAbsenceCount = Number(telemetry.faceAbsenceCount) || 0;
    const multipleFacesCount = Number(telemetry.multipleFacesCount) || 0;
    const gazeDivertedCount = Number(telemetry.gazeDivertedCount) || 0;
    const voiceInterruptionCount = Number(telemetry.voiceInterruptionCount) || 0;

    // Multi-signal Cheating Risk Score formula
    let penalty = 0;
    penalty += tabSwitchCount * 12;                                          // Tab exits
    penalty += Math.round(timeAwaySeconds * 0.4);                             // Seconds outside test window
    penalty += pasteAttemptsBlocked * 10;                                    // Blocked clipboard attempts
    penalty += (largePasteDetected ? 35 : Math.max(0, pasteCount - 2) * 8); // Any unprevented pastes
    penalty += faceAbsenceCount * 15;                                        // Stepping away from camera
    penalty += multipleFacesCount * 25;                                      // Extra people detected in room
    penalty += gazeDivertedCount * 8;                                        // Looking away >3s (off-screen gaze)
    penalty += voiceInterruptionCount * 8;                                   // Speaking / conversational speech
    if (!cameraEnabled) penalty += 25;                                       // Refusing camera stream

    const cheatingRiskPercentage = Math.min(100, Math.max(0, Math.round(penalty)));

    let integrityVerdict: 'clean' | 'suspicious' | 'flagged' = 'clean';
    if (cheatingRiskPercentage >= 45) {
      integrityVerdict = 'flagged';
    } else if (cheatingRiskPercentage >= 15) {
      integrityVerdict = 'suspicious';
    }

    // Calculate Percentile Score against real completed cohort submissions when >= 3 exist
    const scoreRatio = totalScore / Math.max(1, maxScore);
    const peerScores = await AssessmentSubmission.find({
      assessmentId: assessment._id,
      status: 'completed',
      _id: { $ne: submission._id },
    })
      .select('totalScore')
      .lean<Array<{ totalScore: number }>>();

    const percentile =
      peerScores.length >= 2
        ? Math.min(
            99,
            Math.max(
              1,
              Math.round(
                (peerScores.filter((p) => p.totalScore <= totalScore).length /
                  (peerScores.length + 1)) *
                  100
              )
            )
          )
        : Math.min(
            99,
            Math.max(15, Math.round(scoreRatio * 85 + (totalScore >= assessment.passingScore ? 12 : 0)))
          );
    const passed = totalScore >= assessment.passingScore;

    const submittedAt = new Date();
    const timeSpentSeconds = Math.round((submittedAt.getTime() - new Date(submission.startedAt).getTime()) / 1000);

    // 3. Generate AI Forensic Activity Analysis Narrative
    let activityAnalysisNarrative = '';
    try {
      activityAnalysisNarrative = await generateActivityAnalysis({
        assessmentTitle: assessment.title,
        company: assessment.company,
        totalScore,
        maxScore,
        timeSpentSeconds,
        tabSwitchCount,
        timeAwaySeconds,
        pasteAttemptsBlocked,
        keystrokesCount,
        cameraEnabled,
        micEnabled,
        faceAbsenceCount,
        multipleFacesCount,
        gazeDivertedCount,
        voiceInterruptionCount,
        cheatingRiskPercentage,
        integrityVerdict,
        problems: problemResults.map((pr) => {
          const prob = problemsList.find((p) => p.id === pr.problemId);
          return {
            title: prob?.title || pr.problemId,
            patternTag: prob?.patternTag || 'DSA',
            score: pr.score,
            passedTestCases: pr.passedTestCases,
            totalTestCases: pr.totalTestCases,
            timeSpentSeconds: pr.timeSpentSeconds,
            status: pr.status,
          };
        }),
        timeline: Array.isArray(telemetry.timeline) ? telemetry.timeline : [],
      });
    } catch (analysisErr) {
      logger.error('Error generating activity analysis narrative', {
        error: analysisErr instanceof Error ? analysisErr.message : String(analysisErr),
      });
    }

    // 4. Persist submission
    submission.status = 'completed';
    submission.submittedAt = submittedAt;
    submission.timeSpentSeconds = timeSpentSeconds;
    submission.tabSwitchCount = tabSwitchCount;
    submission.timeAwaySeconds = timeAwaySeconds;
    submission.pasteCount = pasteCount;
    submission.largePasteDetected = largePasteDetected;
    submission.pasteAttemptsBlocked = pasteAttemptsBlocked;
    submission.keystrokesCount = keystrokesCount;
    submission.cameraEnabled = cameraEnabled;
    submission.micEnabled = micEnabled;
    submission.faceAbsenceCount = faceAbsenceCount;
    submission.multipleFacesCount = multipleFacesCount;
    submission.gazeDivertedCount = gazeDivertedCount;
    submission.voiceInterruptionCount = voiceInterruptionCount;
    submission.baselineSelfieUrl =
      (typeof telemetry.baselineSelfieUrl === 'string' ? telemetry.baselineSelfieUrl : '') ||
      submission.baselineSelfieUrl ||
      '';
    submission.cheatingRiskPercentage = cheatingRiskPercentage;
    submission.integrityVerdict = integrityVerdict;
    submission.activityAnalysisNarrative = activityAnalysisNarrative;
    submission.telemetryTimeline = Array.isArray(telemetry.timeline) ? telemetry.timeline : [];
    submission.totalScore = totalScore;
    submission.maxScore = maxScore;
    submission.passed = passed;
    submission.percentile = percentile;
    submission.problemResults = problemResults;
    submission.patternDiagnostic = patternDiagnostics;

    await submission.save();

    return NextResponse.json({
      success: true,
      submissionId: String(submission._id),
      totalScore,
      maxScore,
      passed,
      percentile,
      cheatingRiskPercentage,
      integrityVerdict,
      patternDiagnostics,
    });
  });
}
