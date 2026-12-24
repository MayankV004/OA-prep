'use client';

import React, { useState, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowUpRight, Check, Loader2, Lock } from 'lucide-react';

import { PaywallModal } from '@/components/pricing/PaywallModal';
import { ProBadge } from '@/components/pricing/ProBadge';
import { cn } from '@/lib/utils';
import { ApiError } from '@/lib/api/client';
import { oaApi } from '@/lib/api/oa';
import { oaQueries } from '@/lib/queries/oa';
import { logger } from '@/lib/telemetry/logger';

interface BriefingAssessment {
  id: string;
  title: string;
  slug: string;
  company: string;
  role?: string;
  description?: string;
  durationMinutes: number;
  passingScore: number;
  isProOnly?: boolean;
  isLocked?: boolean;
  difficulty?: string;
  problems?: Array<{
    id: string;
    title: string;
    difficulty?: string;
    score?: number;
    patternTag?: string;
  }>;
  companyInstructions?: string[];
}

interface LatestCompletedSubmission {
  submissionId: string;
  totalScore: number;
  maxScore: number;
  passed: boolean;
}

interface AssessmentBriefingResponse {
  success: boolean;
  assessment?: BriefingAssessment;
  latestCompletedSubmission?: LatestCompletedSubmission | null;
}

const PROCTOR_PILLARS = [
  {
    index: '01',
    title: 'Camera & face tracking',
    desc: 'Monitors continuous facial presence. Absences or multiple faces create audit flags.',
  },
  {
    index: '02',
    title: 'Gaze & head pose',
    desc: 'Detects sustained off-screen glances (>3s) indicating external screens or notes.',
  },
  {
    index: '03',
    title: 'Microphone audio',
    desc: 'Ambient acoustic checks flag conversational speech spikes during the session.',
  },
  {
    index: '04',
    title: 'Paste lockdown',
    desc: 'External clipboard pastes are blocked and logged; solutions must be typed directly.',
  },
];

export default function AssessmentBriefingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const router = useRouter();

  const [starting, setStarting] = useState(false);
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [agreedToProctor, setAgreedToProctor] = useState(true);

  const { data: briefingData, isLoading: loading } = useQuery(
    oaQueries.detail<AssessmentBriefingResponse>(slug)
  );
  const assessment = briefingData?.success ? briefingData.assessment : null;
  const latestSubmission = briefingData?.success ? briefingData.latestCompletedSubmission : null;

  const handleStart = async () => {
    if (assessment?.isLocked) {
      setPaywallOpen(true);
      return;
    }

    setStarting(true);
    try {
      const data = await oaApi.startAssessment<{
        success: boolean;
        code?: string;
        message?: string;
      }>(slug);

      if (data.success) {
        router.push(`/oa/${slug}/test`);
      } else if (data.code === 'UPGRADE_REQUIRED') {
        setPaywallOpen(true);
      } else {
        alert(data.message || 'Failed to start assessment. Please ensure you are logged in.');
      }
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === 'UPGRADE_REQUIRED') {
          setPaywallOpen(true);
        } else {
          alert(err.message || 'Failed to start assessment. Please ensure you are logged in.');
        }
      } else {
        logger.error('Failed to start test', {
          error: err instanceof Error ? err.message : String(err),
        });
      }
    } finally {
      setStarting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-8">
        <Loader2 className="size-6 animate-spin text-emerald-500" aria-label="Loading assessment" />
      </div>
    );
  }

  if (!assessment) {
    return (
      <div className="w-full py-20 space-y-4">
        <h2 className="font-display text-2xl font-bold text-foreground">Assessment not found</h2>
        <Link
          href="/oa"
          className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-emerald-500 text-black text-xs font-semibold hover:bg-emerald-400 transition-colors"
        >
          <ArrowLeft className="size-3.5" />
          <span>Back to OA catalog</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full pb-24 space-y-10">
      {/* ── Header band ─────────────────────────────────────────────── */}
      <header className="pt-2 pb-8 border-b border-border space-y-5">
        <Link
          href="/oa"
          className="inline-flex items-center gap-1.5 text-xs font-mono text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
        >
          <ArrowLeft className="size-3.5" />
          <span>Online assessments</span>
        </Link>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono">
              <span className="inline-flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-semibold">
                <span className="size-1.5 rounded-full bg-emerald-500" />
                <span>{assessment.company}</span>
              </span>
              {assessment.role && (
                <>
                  <span className="text-border">·</span>
                  <span className="text-muted-foreground">{assessment.role}</span>
                </>
              )}
              {assessment.isProOnly && <ProBadge />}
            </div>

            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.03em] leading-[1.06] text-foreground">
              {assessment.title}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-6 font-mono text-xs lg:border-l lg:border-border/70 lg:pl-8">
            <div>
              <span className="block text-[10px] text-muted-foreground">Duration</span>
              <span className="text-lg font-bold text-foreground tabular-nums">
                {assessment.durationMinutes}m
              </span>
            </div>
            <div>
              <span className="block text-[10px] text-muted-foreground">Cutoff</span>
              <span className="text-lg font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {assessment.passingScore}%
              </span>
            </div>
            <div>
              <span className="block text-[10px] text-muted-foreground">Challenges</span>
              <span className="text-lg font-bold text-foreground tabular-nums">
                {assessment.problems?.length || 2}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* ── Previous attempt notice ─────────────────────────────────── */}
      {latestSubmission && (
        <div
          className={cn(
            'border-l-2 pl-5 py-3 flex flex-wrap items-center justify-between gap-4 bg-surface-sunken/35 pr-5',
            latestSubmission.passed ? 'border-emerald-500' : 'border-amber-500'
          )}
        >
          <div className="space-y-0.5">
            <span className="text-[11px] font-mono text-muted-foreground">Previous attempt</span>
            <div className="flex items-center gap-3 font-mono">
              <span className="text-base font-bold text-foreground tabular-nums">
                {latestSubmission.totalScore}%
              </span>
              <span
                className={cn(
                  'text-xs font-semibold',
                  latestSubmission.passed
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-amber-600 dark:text-amber-400'
                )}
              >
                {latestSubmission.passed ? 'Passed cutoff' : 'Below cutoff'}
              </span>
            </div>
          </div>

          <Link
            href={`/oa/${slug}/report/${latestSubmission.submissionId}`}
            className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-foreground hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
          >
            <span>View scorecard</span>
            <ArrowUpRight className="size-3.5" />
          </Link>
        </div>
      )}

      {/* ── Proctoring pillars (4-col hairline row) ─────────────────── */}
      <section className="space-y-4">
        <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
          Proctoring telemetry
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-border border-t border-b border-border">
          {PROCTOR_PILLARS.map((item) => (
            <div key={item.index} className="py-6 sm:px-6 first:sm:pl-0 last:sm:pr-0 space-y-2">
              <span className="text-[11px] font-mono text-muted-foreground/70">{item.index}</span>
              <h2 className="text-sm font-semibold text-foreground">{item.title}</h2>
              <p className="text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Constraints & protocol (2-col hairline split) ───────────── */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-10 pb-10 border-b border-border">
        <div className="space-y-4">
          <h2 className="text-sm font-semibold text-foreground">Structure &amp; constraints</h2>
          <ul className="space-y-3 text-sm text-muted-foreground">
            {[
              {
                label: 'Blind assessment',
                text: 'Problems stay hidden until the timer starts, matching real screening rounds.',
              },
              {
                label: 'Forensic report',
                text: 'Post-test summary correlates keystrokes, gaze events, and pacing per question.',
              },
              {
                label: 'Execution limits',
                text: '2.0s timeout per testcase and 512 MB memory limit.',
              },
              {
                label: 'Supported runtimes',
                text: 'C++20, Python 3, and Java 21 inside a fullscreen editor.',
              },
            ].map((item) => (
              <li key={item.label} className="flex items-start gap-2.5">
                <Check className="size-4 text-emerald-500 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-foreground font-medium">{item.label}:</strong> {item.text}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-4 lg:border-l lg:border-border/70 lg:pl-10">
          <h2 className="text-sm font-semibold text-foreground">
            {assessment.company} candidate protocol
          </h2>
          <ul className="space-y-3 text-sm text-muted-foreground">
            {(assessment.companyInstructions || []).map((inst, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <Check className="size-4 text-emerald-500 shrink-0 mt-0.5" />
                <span>{inst}</span>
              </li>
            ))}
            <li className="flex items-start gap-2.5">
              <Check className="size-4 text-emerald-500 shrink-0 mt-0.5" />
              <span>
                Keep your camera and microphone unblocked. Switching tabs or windows raises your risk score.
              </span>
            </li>
          </ul>
        </div>
      </section>

      {/* ── Consent & launch ────────────────────────────────────────── */}
      <div className="flex flex-col gap-6">
        <label
          htmlFor="proctor-agree"
          className="flex items-start gap-3 text-sm text-foreground cursor-pointer max-w-[72ch]"
        >
          <input
            type="checkbox"
            id="proctor-agree"
            checked={agreedToProctor}
            onChange={(e) => setAgreedToProctor(e.target.checked)}
            className="mt-1 size-4 rounded accent-emerald-500 cursor-pointer shrink-0"
          />
          <span className="leading-relaxed">
            I acknowledge that this assessment enforces proctoring telemetry (camera, microphone, gaze tracking, tab switches, blocked pastes) and generates a behavioral integrity report.
          </span>
        </label>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/oa"
            className="inline-flex items-center gap-1.5 h-10 px-5 rounded-full border border-border text-xs font-medium text-muted-foreground hover:text-foreground hover:border-foreground/30 transition-colors"
          >
            <ArrowLeft className="size-3.5" />
            <span>Back to catalog</span>
          </Link>

          {assessment.isLocked ? (
            <button
              type="button"
              onClick={() => setPaywallOpen(true)}
              className="inline-flex items-center gap-2 h-10 px-6 rounded-full bg-emerald-500 text-black text-xs font-semibold hover:bg-emerald-400 transition-colors cursor-pointer"
            >
              <Lock className="size-3.5" />
              <span>Unlock with BigO Pro</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleStart}
              disabled={!agreedToProctor || starting}
              className={cn(
                'inline-flex items-center gap-2 h-10 px-6 rounded-full text-xs font-semibold transition-colors',
                agreedToProctor && !starting
                  ? 'bg-emerald-500 text-black hover:bg-emerald-400 cursor-pointer'
                  : 'bg-surface-sunken text-muted-foreground border border-border cursor-not-allowed'
              )}
            >
              <span>{starting ? 'Initializing...' : 'Start assessment'}</span>
              <ArrowUpRight className="size-3.5" />
            </button>
          )}
        </div>
      </div>

      <PaywallModal open={paywallOpen} onOpenChange={setPaywallOpen} />
    </div>
  );
}
