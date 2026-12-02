export type OALanguage = 'cpp' | 'python' | 'java';

export interface TestCase {
  input: string;
  expectedOutput: string;
  explanation?: string;
}

export interface AssessmentProblem {
  id: string;
  title: string;
  description: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  score: number;
  patternTag: string;
  starterCode: {
    cpp: string;
    python: string;
    java: string;
  };
  visibleTestCases: TestCase[];
  totalTestCaseCount: number;
}

export interface AssessmentData {
  id: string;
  title: string;
  slug: string;
  company: string;
  role: string;
  durationMinutes: number;
  passingScore: number;
  problems: AssessmentProblem[];
}

export interface StartAssessmentResponse {
  success?: boolean;
  alreadyCompleted?: boolean;
  submissionId?: string;
  startedAt?: string;
  durationMinutes?: number;
  assessment?: AssessmentData;
  savedCodes?: Record<string, { language?: string; code?: string }>;
}

export interface CodeExecutionResult {
  index?: number;
  input?: string;
  actual?: string;
  expected?: string;
  passed?: boolean;
  status?: string;
  stderr?: string;
  timeMs?: number;
  memoryKb?: number;
}

export interface ExecuteCodeResponse {
  compileError?: string;
  results?: CodeExecutionResult[];
  message?: string;
}

export interface SubmitAssessmentResponse {
  success: boolean;
  submissionId?: string;
  message?: string;
}

export interface TelemetryEvent {
  timestamp: Date;
  type: string;
  details: string;
}

export interface ProctorTelemetryPayload {
  tabSwitchCount: number;
  timeAwaySeconds: number;
  pasteCount: number;
  largePasteDetected: boolean;
  pasteAttemptsBlocked: number;
  keystrokesCount: number;
  cameraEnabled: boolean;
  micEnabled: boolean;
  faceAbsenceCount: number;
  multipleFacesCount: number;
  gazeDivertedCount: number;
  voiceInterruptionCount: number;
  timeline: TelemetryEvent[];
}

export interface MonacoKeyDownEvent {
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  keyCode: number;
  preventDefault: () => void;
  stopPropagation: () => void;
}

export interface MonacoEditorLike {
  onKeyDown: (cb: (e: MonacoKeyDownEvent) => void) => void;
  onDidPaste: (cb: () => void) => void;
  trigger: (source: string, handlerId: string, payload: unknown) => void;
}

export function formatTime(secs: number): string {
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}
