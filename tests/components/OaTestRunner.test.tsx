import React, { Suspense } from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AssessmentTestRunnerPage from '@/app/(app)/oa/[slug]/test/page';
import type { ProctorViolationEvent } from '@/components/oa/ProctorCameraPip';

if (typeof globalThis.localStorage === 'undefined' || typeof globalThis.localStorage.clear !== 'function') {
  const store = new Map<string, string>();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => { store.set(key, String(value)); },
      removeItem: (key: string) => { store.delete(key); },
      clear: () => { store.clear(); },
      get length() { return store.size; },
      key: (index: number) => [...store.keys()][index] ?? null,
    },
  });
}

const mockReplace = vi.fn();
const mockStartAssessment = vi.fn();
const mockExecuteCode = vi.fn();
const mockSubmitAssessment = vi.fn();

let latestEditorMount: ((editor: any) => void) | null = null;
let latestOnViolation: ((event: ProctorViolationEvent) => void) | null = null;
let latestOnMediaStateChange: ((state: { camera: boolean; mic: boolean }) => void) | null = null;

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mockReplace }),
}));

vi.mock('next/dynamic', () => ({
  default: () => {
    return function MockMonacoEditor(props: {
      value?: string;
      onChange?: (val: string) => void;
      onMount?: (editor: any) => void;
    }) {
      latestEditorMount = props.onMount ?? null;
      return (
        <textarea
          data-testid="monaco-editor"
          value={props.value ?? ''}
          onChange={(e) => props.onChange?.(e.target.value)}
        />
      );
    };
  },
}));

vi.mock('@/components/markdown/View', () => ({
  MarkdownView: ({ content }: { content: string }) => <div data-testid="markdown-view">{content}</div>,
}));

vi.mock('@/components/oa/ProctorCameraPip', () => ({
  ProctorCameraPip: (props: {
    onViolation?: (event: ProctorViolationEvent) => void;
    onMediaStateChange?: (state: { camera: boolean; mic: boolean }) => void;
  }) => {
    latestOnViolation = props.onViolation ?? null;
    latestOnMediaStateChange = props.onMediaStateChange ?? null;
    return <div data-testid="proctor-camera-pip" />;
  },
}));

vi.mock('@/lib/api/oa', () => ({
  oaApi: {
    startAssessment: (...args: unknown[]) => mockStartAssessment(...args),
    executeCode: (...args: unknown[]) => mockExecuteCode(...args),
    submitAssessment: (...args: unknown[]) => mockSubmitAssessment(...args),
  },
}));

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}));

function makeFulfilledParams<T>(value: T): Promise<T> {
  const promise = Promise.resolve(value) as Promise<T> & {
    status?: string;
    value?: T;
  };
  promise.status = 'fulfilled';
  promise.value = value;
  return promise;
}

function buildStartResponse(overrides: Record<string, unknown> = {}) {
  return {
    success: true,
    submissionId: 'sub-123',
    startedAt: new Date(Date.now() - 10 * 1000).toISOString(),
    durationMinutes: 60,
    savedCodes: {},
    assessment: {
      id: 'oa-1',
      title: 'Google SWE OA',
      slug: 'google-oa',
      company: 'Google',
      role: 'SWE Intern',
      durationMinutes: 60,
      passingScore: 70,
      problems: [
        {
          id: 'prob-1',
          title: 'Two Sum Variants',
          description: 'Find indices that sum to target.',
          difficulty: 'Medium',
          score: 100,
          patternTag: 'HashMap',
          starterCode: {
            cpp: '// cpp starter',
            python: '# py starter',
            java: '// java starter',
          },
          visibleTestCases: [
            { input: '4\n2 7 11 15\n9', expectedOutput: '0 1' },
          ],
          totalTestCaseCount: 5,
        },
      ],
    },
    ...overrides,
  };
}

describe('AssessmentTestRunnerPage characterization', () => {
  let hiddenValue = false;

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    latestEditorMount = null;
    latestOnViolation = null;
    latestOnMediaStateChange = null;
    hiddenValue = false;

    Object.defineProperty(document, 'hidden', {
      configurable: true,
      get: () => hiddenValue,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('redirects immediately when the assessment was already completed', async () => {
    mockStartAssessment.mockResolvedValue({
      alreadyCompleted: true,
      submissionId: 'sub-done-99',
    });

    render(
      <Suspense fallback={<div>loading</div>}>
        <AssessmentTestRunnerPage params={makeFulfilledParams({ slug: 'google-oa' })} />
      </Suspense>
    );

    await waitFor(() => {
      expect(mockStartAssessment).toHaveBeenCalledWith('google-oa');
      expect(mockReplace).toHaveBeenCalledWith('/oa/google-oa/report/sub-done-99');
    });
  });

  it('wires proctor tab visibility and biometric violations into submission telemetry and clears drafts on submit', async () => {
    localStorage.setItem('oa_draft_google-oa_prob-1_cpp', '// restored local draft');
    mockStartAssessment.mockResolvedValue(buildStartResponse());
    mockSubmitAssessment.mockResolvedValue({ success: true, submissionId: 'sub-123' });

    render(
      <Suspense fallback={<div>loading</div>}>
        <AssessmentTestRunnerPage params={makeFulfilledParams({ slug: 'google-oa' })} />
      </Suspense>
    );

    await screen.findByText('Two Sum Variants');

    // Draft restored into Monaco editor
    expect((screen.getByTestId('monaco-editor') as HTMLTextAreaElement).value).toBe(
      '// restored local draft'
    );

    // Edit code -> saves draft and increments keystrokesCount
    fireEvent.change(screen.getByTestId('monaco-editor'), {
      target: { value: '// updated code' },
    });
    expect(localStorage.getItem('oa_draft_google-oa_prob-1_cpp')).toBe('// updated code');

    // Simulate tab switch away & back
    act(() => {
      hiddenValue = true;
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(screen.getByText('Violations: 1')).toBeInTheDocument();

    act(() => {
      hiddenValue = false;
      document.dispatchEvent(new Event('visibilitychange'));
    });

    // Simulate biometric & media state callbacks from ProctorCameraPip
    act(() => {
      latestOnMediaStateChange?.({ camera: true, mic: false });
      latestOnViolation?.({ type: 'no_face_detected', details: 'No face visible' });
      latestOnViolation?.({ type: 'gaze_diverted', details: 'Looking off-screen' });
      latestOnViolation?.({ type: 'voice_detected', details: 'Speech detected' });
    });

    // Simulate paste attempt blocked on Monaco mount
    const preventDefault = vi.fn();
    const stopPropagation = vi.fn();
    let keyDownHandler: ((e: any) => void) | undefined;
    act(() => {
      latestEditorMount?.({
        onKeyDown: (cb: (e: any) => void) => {
          keyDownHandler = cb;
        },
        onDidPaste: vi.fn(),
        trigger: vi.fn(),
      });
      keyDownHandler?.({ ctrlKey: true, keyCode: 52, preventDefault, stopPropagation });
    });
    expect(preventDefault).toHaveBeenCalled();

    // Open confirm modal and submit
    fireEvent.click(screen.getByRole('button', { name: /Finish Test/i }));
    expect(screen.getByText('Submit Online Assessment?')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Confirm Submission/i }));

    await waitFor(() => {
      expect(mockSubmitAssessment).toHaveBeenCalledTimes(1);
    });

    const [submittedSlug, payload] = mockSubmitAssessment.mock.calls[0];
    expect(submittedSlug).toBe('google-oa');
    expect(payload.submissionId).toBe('sub-123');
    expect(payload.solutions).toEqual([
      expect.objectContaining({
        problemId: 'prob-1',
        code: '// updated code',
        language: 'cpp',
      }),
    ]);
    expect(payload.telemetry).toMatchObject({
      tabSwitchCount: 1,
      pasteAttemptsBlocked: 1,
      keystrokesCount: 1,
      cameraEnabled: true,
      micEnabled: false,
      faceAbsenceCount: 1,
      gazeDivertedCount: 1,
      voiceInterruptionCount: 1,
    });
    expect(payload.telemetry.timeline).toHaveLength(5);
    expect(localStorage.getItem('oa_draft_google-oa_prob-1_cpp')).toBeNull();
    expect(mockReplace).toHaveBeenCalledWith('/oa/google-oa/report/sub-123');
  });

  it('counts down and auto-submits when timer reaches zero', async () => {
    mockStartAssessment.mockResolvedValue(
      buildStartResponse({
        // 1 minute duration, started ~58.2s ago -> 1-2 seconds remaining
        durationMinutes: 1,
        startedAt: new Date(Date.now() - 58_200).toISOString(),
      })
    );
    mockSubmitAssessment.mockResolvedValue({ success: true, submissionId: 'sub-timeout' });

    render(
      <Suspense fallback={<div>loading</div>}>
        <AssessmentTestRunnerPage params={makeFulfilledParams({ slug: 'google-oa' })} />
      </Suspense>
    );

    await screen.findByText(/^00:00:0[12]$/);

    await waitFor(
      () => {
        expect(mockSubmitAssessment).toHaveBeenCalledTimes(1);
      },
      { timeout: 3500 }
    );
    expect(mockReplace).toHaveBeenCalledWith('/oa/google-oa/report/sub-timeout');
  });
});
