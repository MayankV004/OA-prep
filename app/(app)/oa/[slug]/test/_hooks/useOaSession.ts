'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ApiError } from '@/lib/api/client';
import { oaApi } from '@/lib/api/oa';
import { logger } from '@/lib/telemetry/logger';
import type {
  AssessmentData,
  AssessmentProblem,
  OALanguage,
  ProctorTelemetryPayload,
  StartAssessmentResponse,
  SubmitAssessmentResponse,
} from '../_types';

interface UseOaSessionOptions {
  slug: string;
  telemetryPayload: ProctorTelemetryPayload;
  onNavigationWarning: (message: string) => void;
  onKeystroke: () => void;
}

export function useOaSession({
  slug,
  telemetryPayload,
  onNavigationWarning,
  onKeystroke,
}: UseOaSessionOptions) {
  const router = useRouter();

  const [assessment, setAssessment] = useState<AssessmentData | null>(null);
  const [submissionId, setSubmissionId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeProblemIdx, setActiveProblemIdx] = useState(0);

  const [userCodes, setUserCodes] = useState<Record<string, Record<OALanguage, string>>>({});
  const [languages, setLanguages] = useState<Record<string, OALanguage>>({});
  const [secondsRemaining, setSecondsRemaining] = useState<number>(60 * 60);

  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isSubmittedRef = useRef(false);
  const triggerFinalSubmitRef = useRef<(isAutoTimeout?: boolean) => Promise<void>>(async () => {});
  const onNavigationWarningRef = useRef(onNavigationWarning);
  useEffect(() => {
    onNavigationWarningRef.current = onNavigationWarning;
  }, [onNavigationWarning]);

  // 1. Initialize assessment session & restore local drafts
  useEffect(() => {
    oaApi
      .startAssessment<StartAssessmentResponse>(slug)
      .then((data) => {
        if (data.alreadyCompleted && data.submissionId) {
          isSubmittedRef.current = true;
          router.replace(`/oa/${slug}/report/${data.submissionId}`);
          return;
        }

        if (data.success && data.assessment) {
          setAssessment(data.assessment);
          setSubmissionId(data.submissionId ?? null);

          const durationMins = data.durationMinutes ?? data.assessment.durationMinutes;
          const startTime = data.startedAt ? new Date(data.startedAt).getTime() : Date.now();
          const elapsedSecs = Math.max(0, Math.floor((Date.now() - startTime) / 1000));
          const remaining = Math.max(0, durationMins * 60 - elapsedSecs);
          setSecondsRemaining(remaining);

          const initialCodes: Record<string, Record<OALanguage, string>> = {};
          const initialLangs: Record<string, OALanguage> = {};

          data.assessment.problems.forEach((p: AssessmentProblem) => {
            let draftCpp: string | null = null;
            let draftPy: string | null = null;
            let draftJava: string | null = null;
            try {
              draftCpp = localStorage.getItem(`oa_draft_${slug}_${p.id}_cpp`);
              draftPy = localStorage.getItem(`oa_draft_${slug}_${p.id}_python`);
              draftJava = localStorage.getItem(`oa_draft_${slug}_${p.id}_java`);
            } catch {}

            const serverSaved = data.savedCodes?.[p.id];

            initialCodes[p.id] = {
              cpp:
                draftCpp ??
                (serverSaved?.language === 'cpp'
                  ? serverSaved.code ?? ''
                  : p.starterCode?.cpp || ''),
              python:
                draftPy ??
                (serverSaved?.language === 'python'
                  ? serverSaved.code ?? ''
                  : p.starterCode?.python || ''),
              java:
                draftJava ??
                (serverSaved?.language === 'java'
                  ? serverSaved.code ?? ''
                  : p.starterCode?.java || ''),
            };
            initialLangs[p.id] = (serverSaved?.language as OALanguage) || 'cpp';
          });

          setUserCodes(initialCodes);
          setLanguages(initialLangs);
        } else {
          router.replace(`/oa/${slug}`);
        }
      })
      .catch((err) => {
        logger.error('Failed to init test runner', {
          error: err instanceof Error ? err.message : String(err),
        });
        router.replace(`/oa/${slug}`);
      })
      .finally(() => setLoading(false));
  }, [slug, router]);

  // 2. Navigation & gesture lock
  useEffect(() => {
    if (loading) return;

    window.history.pushState({ assessmentSession: slug }, '', window.location.href);

    const handlePopState = () => {
      if (isSubmittedRef.current) return;
      window.history.pushState({ assessmentSession: slug }, '', window.location.href);
      onNavigationWarningRef.current(
        'Navigation Locked: Leaving the test room during an active assessment is strictly prohibited.'
      );
    };

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!isSubmittedRef.current) {
        e.preventDefault();
        e.returnValue = '';
        return '';
      }
    };

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [loading, slug]);

  const hasAutoSubmittedRef = useRef(false);

  // 3. Countdown timer with auto-submit on timeout
  useEffect(() => {
    if (loading || !assessment) return;

    const timer = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [loading, assessment]);

  useEffect(() => {
    if (loading || !assessment || secondsRemaining > 0) return;
    if (isSubmittedRef.current || hasAutoSubmittedRef.current) return;
    hasAutoSubmittedRef.current = true;
    void triggerFinalSubmitRef.current(true);
  }, [loading, assessment, secondsRemaining]);

  const currentProblem = assessment?.problems[activeProblemIdx];
  const currentLanguage: OALanguage = currentProblem
    ? languages[currentProblem.id] || 'cpp'
    : 'cpp';
  const currentCode = currentProblem
    ? userCodes[currentProblem.id]?.[currentLanguage] || ''
    : '';

  const handleCodeChange = useCallback(
    (newCode: string) => {
      if (!currentProblem) return;
      onKeystroke();
      setUserCodes((prev) => ({
        ...prev,
        [currentProblem.id]: {
          ...prev[currentProblem.id],
          [currentLanguage]: newCode,
        },
      }));

      try {
        localStorage.setItem(`oa_draft_${slug}_${currentProblem.id}_${currentLanguage}`, newCode);
      } catch {}
    },
    [currentLanguage, currentProblem, onKeystroke, slug]
  );

  const handleLanguageChange = useCallback(
    (langKey: OALanguage) => {
      if (!currentProblem) return;
      setLanguages((prev) => ({ ...prev, [currentProblem.id]: langKey }));
    },
    [currentProblem]
  );

  const triggerFinalSubmit = async (_isAutoTimeout = false) => {
    if (isSubmitting || !assessment) return;
    setIsSubmitting(true);

    try {
      const solutions = assessment.problems.map((prob) => {
        const lang = languages[prob.id] || 'cpp';
        return {
          problemId: prob.id,
          code: userCodes[prob.id]?.[lang] || '',
          language: lang,
          timeSpentSeconds: Math.round(assessment.durationMinutes * 60 - secondsRemaining),
        };
      });

      const data = await oaApi.submitAssessment<SubmitAssessmentResponse>(slug, {
        submissionId,
        solutions,
        telemetry: telemetryPayload,
      });

      if (data.success) {
        isSubmittedRef.current = true;
        try {
          assessment.problems.forEach((p) => {
            (['cpp', 'python', 'java'] as const).forEach((l) => {
              localStorage.removeItem(`oa_draft_${slug}_${p.id}_${l}`);
            });
          });
        } catch {}

        router.replace(`/oa/${slug}/report/${data.submissionId}`);
      } else {
        alert(data.message || 'Submission failed');
        setIsSubmitting(false);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        alert(err.message || 'Submission failed');
      } else {
        logger.error('Error submitting assessment', {
          error: err instanceof Error ? err.message : String(err),
        });
      }
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    triggerFinalSubmitRef.current = triggerFinalSubmit;
  });

  return {
    assessment,
    loading,
    activeProblemIdx,
    setActiveProblemIdx,
    currentProblem,
    currentLanguage,
    currentCode,
    secondsRemaining,
    isSubmitModalOpen,
    setIsSubmitModalOpen,
    isSubmitting,
    handleCodeChange,
    handleLanguageChange,
    triggerFinalSubmit,
  };
}
