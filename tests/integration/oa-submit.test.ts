import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockGetSession = vi.fn();
const mockDbConnect = vi.fn().mockResolvedValue({});
const mockAssessmentFindOne = vi.fn();
const mockSubmissionFindOne = vi.fn();
const mockExecuteTestCases = vi.fn();
const mockGenerateActivityAnalysis = vi.fn();

vi.mock('better-auth', () => ({
  APIError: class APIError extends Error {
    constructor(public status: string, public body?: { message?: string }) {
      super(body?.message ?? status);
    }
  },
  betterAuth: vi.fn(() => ({
    api: {
      getSession: (...args: any[]) => mockGetSession(...args),
    },
  })),
}));
vi.mock('better-auth/adapters/mongodb', () => ({ mongodbAdapter: vi.fn() }));
vi.mock('mongodb', () => ({
  MongoClient: class {
    db() {
      return {};
    }
  },
}));

vi.mock('@/lib/db', () => ({
  default: (...args: any[]) => mockDbConnect(...args),
  dbConnect: (...args: any[]) => mockDbConnect(...args),
}));

vi.mock('@/models', () => ({
  Assessment: {
    findOne: (...args: any[]) => mockAssessmentFindOne(...args),
  },
  AssessmentSubmission: {
    findOne: (...args: any[]) => mockSubmissionFindOne(...args),
    find: () => ({
      select: () => ({
        lean: vi.fn().mockResolvedValue([]),
      }),
    }),
  },
}));

vi.mock('@/lib/runner/judge0', () => ({
  executeTestCases: (...args: any[]) => mockExecuteTestCases(...args),
}));

vi.mock('@/lib/proctor/activity-analyzer', () => ({
  generateActivityAnalysis: (...args: any[]) => mockGenerateActivityAnalysis(...args),
}));

import { POST } from '@/app/api/oa/assessments/[slug]/submit/route';

function makeAssessment() {
  return {
    _id: 'assess_1',
    slug: 'amazon-sde-oa',
    title: 'Amazon SDE OA',
    company: 'Amazon',
    passingScore: 40,
    problems: [
      {
        id: 'prob_1',
        title: 'Two Sum',
        score: 50,
        patternTag: 'hashing',
        starterCode: { cpp: '// starter' },
        testCases: [
          { input: '1 2', expectedOutput: '3', isHidden: false },
          { input: '5 7', expectedOutput: '12', isHidden: true },
        ],
      },
    ],
  };
}

function makeSubmitRequest(body: string | object, cookie = 'session=tok_default') {
  return new Request('http://localhost:3000/api/oa/assessments/amazon-sde-oa/submit', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(cookie ? { cookie } : {}),
    },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

describe('POST /api/oa/assessments/[slug]/submit', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAssessmentFindOne.mockResolvedValue(makeAssessment());
    mockGenerateActivityAnalysis.mockResolvedValue('Clean proctoring session.');
    mockExecuteTestCases.mockResolvedValue({
      passedCount: 2,
      results: [{ statusId: 3 }, { statusId: 3 }],
    });
  });

  it('rejects unauthenticated requests with 401', async () => {
    mockGetSession.mockResolvedValue(null);

    const res = await POST(makeSubmitRequest({}, ''), {
      params: Promise.resolve({ slug: 'amazon-sde-oa' }),
    });

    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error.code).toBe('UNAUTHORIZED');
    expect(mockExecuteTestCases).not.toHaveBeenCalled();
  });

  it('rejects disabled accounts with 403 FORBIDDEN', async () => {
    mockGetSession.mockResolvedValue({
      user: { id: 'u_disabled', emailVerified: true, disabled: true, role: 'user' },
      session: { id: 's_1' },
    });

    const res = await POST(makeSubmitRequest({}, 'session=tok_disabled'), {
      params: Promise.resolve({ slug: 'amazon-sde-oa' }),
    });

    expect(res.status).toBe(403);
    expect((await res.json()).error.code).toBe('FORBIDDEN');
    expect(mockExecuteTestCases).not.toHaveBeenCalled();
  });

  it('rejects unverified email accounts with 403 EMAIL_NOT_VERIFIED', async () => {
    mockGetSession.mockResolvedValue({
      user: { id: 'u_unverified', emailVerified: false, disabled: false, role: 'user' },
      session: { id: 's_2' },
    });

    const res = await POST(makeSubmitRequest({}, 'session=tok_unverified'), {
      params: Promise.resolve({ slug: 'amazon-sde-oa' }),
    });

    expect(res.status).toBe(403);
    expect((await res.json()).error.code).toBe('EMAIL_NOT_VERIFIED');
  });

  it('grades solutions, computes risk score, and persists completed submission on happy path', async () => {
    mockGetSession.mockResolvedValue({
      user: { id: 'u_ok', emailVerified: true, disabled: false, role: 'user' },
      session: { id: 's_ok' },
    });

    const submissionDoc: any = {
      _id: 'sub_123',
      status: 'in_progress',
      startedAt: new Date(Date.now() - 60_000),
      save: vi.fn().mockResolvedValue(undefined),
    };
    mockSubmissionFindOne.mockResolvedValue(submissionDoc);

    const res = await POST(
      makeSubmitRequest(
        {
          submissionId: 'sub_123',
          solutions: [
            {
              problemId: 'prob_1',
              code: 'int main() { return 0; }',
              language: 'cpp',
              timeSpentSeconds: 45,
            },
          ],
          telemetry: {
            cameraEnabled: true,
            micEnabled: true,
            tabSwitchCount: 1,
            timeAwaySeconds: 5,
            keystrokesCount: 120,
          },
        },
        'session=tok_happy'
      ),
      { params: Promise.resolve({ slug: 'amazon-sde-oa' }) }
    );

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json).toMatchObject({
      success: true,
      submissionId: 'sub_123',
      totalScore: 50,
      maxScore: 50,
      passed: true,
      cheatingRiskPercentage: 14, // 1*12 + round(5*0.4)=2
      integrityVerdict: 'clean',
    });
    expect(mockExecuteTestCases).toHaveBeenCalledTimes(1);
    expect(mockGenerateActivityAnalysis).toHaveBeenCalledTimes(1);
    expect(submissionDoc.save).toHaveBeenCalledTimes(1);
    expect(submissionDoc.status).toBe('completed');
  });

  it('returns saved results idempotently when submission is already completed', async () => {
    mockGetSession.mockResolvedValue({
      user: { id: 'u_dup', emailVerified: true, disabled: false, role: 'user' },
      session: { id: 's_dup' },
    });

    const completedDoc = {
      _id: 'sub_done',
      status: 'completed',
      totalScore: 50,
      maxScore: 50,
      passed: true,
      percentile: 97,
      cheatingRiskPercentage: 0,
      integrityVerdict: 'clean',
      patternDiagnostic: [{ patternTag: 'hashing', verdict: 'mastered' }],
      save: vi.fn(),
    };
    mockSubmissionFindOne.mockResolvedValue(completedDoc);

    const res = await POST(
      makeSubmitRequest({ submissionId: 'sub_done', solutions: [] }, 'session=tok_dup'),
      { params: Promise.resolve({ slug: 'amazon-sde-oa' }) }
    );

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json).toMatchObject({
      success: true,
      submissionId: 'sub_done',
      totalScore: 50,
      passed: true,
    });
    expect(mockExecuteTestCases).not.toHaveBeenCalled();
    expect(mockGenerateActivityAnalysis).not.toHaveBeenCalled();
    expect(completedDoc.save).not.toHaveBeenCalled();
  });

  it('rejects malformed JSON and invalid payload shapes with 400', async () => {
    mockGetSession.mockResolvedValue({
      user: { id: 'u_bad', emailVerified: true, disabled: false, role: 'user' },
      session: { id: 's_bad' },
    });

    const badJsonRes = await POST(makeSubmitRequest('{not-json', 'session=tok_bad'), {
      params: Promise.resolve({ slug: 'amazon-sde-oa' }),
    });
    expect(badJsonRes.status).toBe(400);

    const badShapeRes = await POST(
      makeSubmitRequest({ solutions: 'not-an-array' }, 'session=tok_bad'),
      { params: Promise.resolve({ slug: 'amazon-sde-oa' }) }
    );
    expect(badShapeRes.status).toBe(400);
    expect(mockExecuteTestCases).not.toHaveBeenCalled();
  });

  it('returns 400 when no active assessment submission exists', async () => {
    mockGetSession.mockResolvedValue({
      user: { id: 'u_nosub', emailVerified: true, disabled: false, role: 'user' },
      session: { id: 's_nosub' },
    });
    mockSubmissionFindOne.mockReturnValueOnce({
      sort: vi.fn().mockResolvedValue(null),
    });

    const res = await POST(
      makeSubmitRequest({ solutions: [] }, 'session=tok_nosub'),
      { params: Promise.resolve({ slug: 'amazon-sde-oa' }) }
    );

    expect(res.status).toBe(400);
    expect((await res.json()).message).toMatch(/No active assessment session/i);
  });
});
