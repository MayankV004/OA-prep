import React, { Suspense } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import InterviewSubjectPage from '@/app/(app)/interview/[subject]/page';

const mockByKind = vi.fn();
const mockBySubject = vi.fn();
const mockUpdateProgress = vi.fn();
const mockCreateQuestion = vi.fn();
const mockToastSuccess = vi.fn();
const mockToastError = vi.fn();

let mockSearchParams = new URLSearchParams('');

vi.mock('next/navigation', () => ({
  useSearchParams: () => mockSearchParams,
}));

vi.mock('@/components/markdown/View', () => ({
  MarkdownView: ({ content }: { content: string }) => <div data-testid="markdown-view">{content}</div>,
}));

vi.mock('@/components/interview/FlashcardDeck', () => ({
  FlashcardDeck: ({
    subjectName,
    onSwitchToListMode,
  }: {
    subjectName: string;
    onSwitchToListMode: () => void;
  }) => (
    <div data-testid="flashcard-deck">
      <span>{subjectName}</span>
      <button type="button" onClick={onSwitchToListMode}>
        Switch To List
      </button>
    </div>
  ),
}));

vi.mock('@/lib/api/content', () => ({
  groupsApi: {
    listByKind: (...args: unknown[]) => mockByKind(...args),
  },
  questionsApi: {
    listBySubject: (...args: unknown[]) => mockBySubject(...args),
    updateProgress: (...args: unknown[]) => mockUpdateProgress(...args),
    create: (...args: unknown[]) => mockCreateQuestion(...args),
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

const GROUPS = [{ _id: 'grp-os', name: 'Operating Systems', slug: 'os' }];
const QUESTIONS = [
  {
    _id: 'q1',
    question: 'What is virtual memory?',
    answer: 'Abstraction over physical RAM.',
    subjectId: 'grp-os',
    difficulty: 'Medium' as const,
    status: 'mastered' as const,
    bookmarked: true,
    tags: ['paging'],
    companyTags: ['Google'],
    keyPoints: ['Page tables'],
  },
  {
    _id: 'q2',
    question: 'Explain mutex vs semaphore.',
    answer: 'Ownership vs signaling.',
    subjectId: 'grp-os',
    difficulty: 'Easy' as const,
    status: 'unseen' as const,
    bookmarked: false,
    tags: ['concurrency'],
    companyTags: ['Amazon'],
    keyPoints: [],
  },
];

describe('InterviewSubjectPage characterization', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSearchParams = new URLSearchParams('');
    mockByKind.mockResolvedValue(GROUPS);
    mockBySubject.mockResolvedValue(QUESTIONS);
    mockUpdateProgress.mockResolvedValue({ success: true });
    mockCreateQuestion.mockResolvedValue({ _id: 'q3' });
  });

  it('switches from deck mode to list mode, toggles self-test drill, and updates progress', async () => {
    renderWithQuery(<InterviewSubjectPage params={makeFulfilledParams({ subject: 'os' })} />);

    await screen.findByTestId('flashcard-deck');
    expect(screen.getByText('Operating Systems Questions')).toBeInTheDocument();
    expect(screen.getByText(/2 high-frequency questions · 1 mastered \(50%\)/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /List Mode/i }));

    expect(screen.getByText('What is virtual memory?')).toBeInTheDocument();
    expect(screen.getByText('Explain mutex vs semaphore.')).toBeInTheDocument();

    // Filter by Starred
    fireEvent.click(screen.getByRole('button', { name: 'Starred' }));
    expect(screen.getByText('What is virtual memory?')).toBeInTheDocument();
    expect(screen.queryByText('Explain mutex vs semaphore.')).not.toBeInTheDocument();

    // Enable Self-Test Mode and expand Q1
    fireEvent.click(screen.getByRole('button', { name: /Self-Test Mode: OFF/i }));
    fireEvent.click(screen.getByText('What is virtual memory?'));
    expect(screen.getByText('Self-Test Drill Active')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Reveal Model Answer/i }));
    expect(screen.getByText('Abstraction over physical RAM.')).toBeInTheDocument();

    // Quick status update
    fireEvent.click(screen.getByRole('button', { name: 'Learning' }));
    await waitFor(() => {
      expect(mockUpdateProgress).toHaveBeenCalledWith('q1', {
        confidence: 2,
        status: 'learning',
      });
    });
  });

  it('adds a custom interview question via Add Card dialog', async () => {
    mockSearchParams = new URLSearchParams('mode=list');
    renderWithQuery(<InterviewSubjectPage params={makeFulfilledParams({ subject: 'os' })} />);

    await screen.findByText('What is virtual memory?');
    fireEvent.click(screen.getByRole('button', { name: /Add Card/i }));

    fireEvent.change(screen.getByPlaceholderText(/Explain how virtual memory/i), {
      target: { value: 'What is thrashing?' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Bullet 1/i), {
      target: { value: 'High paging rate\nLow CPU utilization' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Write clear, structured explanation/i), {
      target: { value: 'Excessive paging activity.' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Google, Amazon/i), {
      target: { value: 'Meta, Uber' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Memory, Linux, Paging/i), {
      target: { value: 'os, memory' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Save Question/i }));

    await waitFor(() => {
      expect(mockCreateQuestion).toHaveBeenCalledWith({
        subjectId: 'grp-os',
        question: 'What is thrashing?',
        answer: 'Excessive paging activity.',
        difficulty: 'Medium',
        companyTags: ['Meta', 'Uber'],
        tags: ['os', 'memory'],
        keyPoints: ['High paging rate', 'Low CPU utilization'],
      });
    });
  });
});
