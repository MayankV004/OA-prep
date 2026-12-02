import React, { Suspense } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AdminAssessmentEditorPage from '@/app/(admin)/admin/content/assessments/[id]/page';

const mockPush = vi.fn();
const mockGetAssessment = vi.fn();
const mockSaveAssessment = vi.fn();
const mockToastSuccess = vi.fn();
const mockToastError = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}));

vi.mock('@/lib/api/admin', () => ({
  adminApi: {
    getAssessment: (...args: unknown[]) => mockGetAssessment(...args),
    saveAssessment: (...args: unknown[]) => mockSaveAssessment(...args),
  },
}));

vi.mock('sonner', () => ({
  toast: {
    success: (...args: unknown[]) => mockToastSuccess(...args),
    error: (...args: unknown[]) => mockToastError(...args),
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

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <Suspense fallback={<div>loading</div>}>{ui}</Suspense>
    </QueryClientProvider>
  );
}

describe('AdminAssessmentEditorPage characterization', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('creates a new assessment with auto-generated slug and submits via adminApi.saveAssessment', async () => {
    mockSaveAssessment.mockResolvedValue({ success: true });

    renderWithQuery(<AdminAssessmentEditorPage params={makeFulfilledParams({ id: 'new' })} />);

    expect(await screen.findByText('Create Company Assessment')).toBeInTheDocument();
    expect(mockGetAssessment).not.toHaveBeenCalled();

    fireEvent.change(screen.getByPlaceholderText(/Amazon, Google, Uber/i), {
      target: { value: 'Google' },
    });
    fireEvent.change(screen.getByPlaceholderText(/SDE-1 Campus/i), {
      target: { value: 'SWE Intern' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Amazon SDE-1 Online Assessment/i), {
      target: { value: 'SWE Coding OA' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Generate Slug' }));
    expect((screen.getByPlaceholderText('e.g. amazon-sde1-oa') as HTMLInputElement).value).toBe(
      'google-swe-coding-oa'
    );

    fireEvent.click(screen.getByRole('button', { name: /Save Assessment/i }));

    await waitFor(() => {
      expect(mockSaveAssessment).toHaveBeenCalledWith(
        null,
        expect.objectContaining({
          company: 'Google',
          role: 'SWE Intern',
          title: 'SWE Coding OA',
          slug: 'google-swe-coding-oa',
        })
      );
    });
    expect(mockPush).toHaveBeenCalledWith('/admin/content/assessments');
  });

  it('loads existing assessment, adds problems/rules, syncs raw txt test cases, and updates via adminApi.saveAssessment', async () => {
    mockGetAssessment.mockResolvedValue({
      assessment: {
        title: 'Existing OA',
        slug: 'existing-oa',
        company: 'Stripe',
        role: 'Backend',
        description: 'Existing desc',
        durationMinutes: 90,
        passingScore: 75,
        isProOnly: false,
        difficulty: 'Hard',
        companyInstructions: ['Rule 1'],
        problems: [
          {
            id: 'p1',
            title: 'Rate Limiter',
            description: 'Build rate limiter',
            difficulty: 'Hard',
            score: 100,
            patternTag: 'design',
            starterCode: { cpp: '// c', python: '# p', java: '// j' },
            testCases: [{ input: '1', expectedOutput: '1', isHidden: false }],
          },
        ],
      },
    });
    mockSaveAssessment.mockResolvedValue({ success: true });

    renderWithQuery(<AdminAssessmentEditorPage params={makeFulfilledParams({ id: 'oa-42' })} />);

    expect(await screen.findByText('Edit: Existing OA')).toBeInTheDocument();

    // Add instruction & inject CP templates
    fireEvent.click(screen.getByRole('button', { name: /Add Rule/i }));
    expect(
      screen.getByDisplayValue('New assessment instruction or proctoring guideline.')
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Load CP Standard I\/O/i }));
    expect(mockToastSuccess).toHaveBeenCalled();

    // Switch to CP Raw Text mode, parse & sync 2 cases
    fireEvent.click(screen.getByRole('button', { name: /CP Raw Text/i }));
    const rawEditor = screen.getByPlaceholderText(/=== CASE 1 ===/i);
    fireEvent.change(rawEditor, {
      target: {
        value:
          '=== CASE 1 ===\n[SAMPLE]\n--- INPUT ---\n2\n--- OUTPUT ---\n4\n\n=== CASE 2 ===\n[HIDDEN]\n--- INPUT ---\n3\n--- OUTPUT ---\n9',
      },
    });
    fireEvent.click(screen.getByRole('button', { name: /Parse & Sync into Problem Cases/i }));
    expect(screen.getByText('Test Suite (2 Cases)')).toBeInTheDocument();

    // Add a second problem
    fireEvent.click(screen.getByRole('button', { name: /Add Another Problem/i }));
    expect(screen.getByText('Problem Suite (2 tasks)')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Save Assessment/i }));

    await waitFor(() => {
      expect(mockSaveAssessment).toHaveBeenCalledWith(
        'oa-42',
        expect.objectContaining({
          company: 'Stripe',
          problems: expect.arrayContaining([
            expect.objectContaining({ id: 'p1', testCases: expect.any(Array) }),
            expect.objectContaining({ title: 'New Problem Title' }),
          ]),
        })
      );
    });
  });
});
