import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ProfilePage from '@/app/(app)/profile/page';

const mockPush = vi.fn();
const mockGetProfile = vi.fn();
const mockUpdateProfile = vi.fn();
const mockSignOut = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}));

vi.mock('next/image', () => ({
  default: (props: Record<string, unknown>) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={String(props.src ?? '')} alt={String(props.alt ?? '')} />
  ),
}));

vi.mock('@/lib/api/profile', () => ({
  profileApi: {
    get: (...args: unknown[]) => mockGetProfile(...args),
    update: (...args: unknown[]) => mockUpdateProfile(...args),
  },
}));

vi.mock('@/lib/auth-client', () => ({
  authClient: {
    signOut: (...args: unknown[]) => mockSignOut(...args),
  },
}));

vi.mock('@/components/dashboard/ActivityHeatmap', () => ({
  ActivityHeatmap: () => <div data-testid="activity-heatmap" />,
}));

vi.mock('@/components/cp/LinkedHandlesCard', () => ({
  LinkedHandlesCard: () => <div data-testid="linked-handles-card" />,
}));

vi.mock('@/components/contests/ContestAlertPreferencesModal', () => ({
  ContestAlertPreferencesModal: ({ trigger }: { trigger?: React.ReactNode }) => (
    <div data-testid="contest-alert-modal">{trigger}</div>
  ),
}));

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

const SAMPLE_PROFILE = {
  user: {
    id: 'user-1',
    name: 'Ada Lovelace',
    email: 'ada@example.com',
    phone: '+919999999999',
    image: null,
    role: 'user',
    bio: '',
    college: 'IIT Bombay',
    github: 'https://github.com/ada',
    linkedin: 'https://linkedin.com/in/ada',
    portfolio: 'https://ada.dev',
    createdAt: '2026-01-15T00:00:00.000Z',
  },
  stats: {
    grandTotalProblems: 100,
    grandTotalCompleted: 30,
    grandPct: 30,
    totalPatternProblems: 80,
    completedPatternProblems: 25,
    difficultyMix: {
      Easy: { total: 40, completed: 15 },
      Medium: { total: 40, completed: 12 },
      Hard: { total: 20, completed: 3 },
    },
    patternBreakdown: [
      { title: 'Sliding Window', slug: 'sliding-window', total: 10, completed: 10, pct: 100 },
      { title: 'Binary Search', slug: 'binary-search', total: 10, completed: 4, pct: 40 },
      { title: 'Dynamic Programming', slug: 'dp', total: 20, completed: 0, pct: 0 },
    ],
    nonStandard: { total: 10, completed: 3 },
    cp: { total: 10, completed: 2 },
    revisionCount: 7,
    notesCount: 4,
  },
  heatmap: [{ date: '2026-12-01', count: 3 }],
  recentActivity: [
    {
      _id: 'act-1',
      kind: 'problem.completed',
      entity: { title: 'Longest Substring Without Repeating Characters' },
      createdAt: '2026-12-02T10:00:00.000Z',
    },
  ],
};

describe('ProfilePage characterization', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders error fallback when profile load fails', async () => {
    mockGetProfile.mockRejectedValue(new Error('Network fail'));
    renderWithQuery(<ProfilePage />);

    expect(await screen.findByText('Failed to load candidate dossier')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Retry Loading' })).toBeInTheDocument();
  });

  it('switches workspace tabs and filters algorithmic blueprint cards', async () => {
    mockGetProfile.mockResolvedValue(SAMPLE_PROFILE);
    renderWithQuery(<ProfilePage />);

    await screen.findByText('Ada Lovelace');
    expect(screen.getByText('Pattern Specialist')).toBeInTheDocument();
    expect(screen.getByTestId('activity-heatmap')).toBeInTheDocument();

    // Switch to Patterns tab
    fireEvent.click(screen.getByRole('button', { name: /Algorithmic Blueprints/i }));
    expect(screen.getByText('Sliding Window')).toBeInTheDocument();
    expect(screen.getByText('Binary Search')).toBeInTheDocument();
    expect(screen.getByText('Dynamic Programming')).toBeInTheDocument();

    // Filter to Mastered
    fireEvent.click(screen.getByRole('button', { name: 'Mastered' }));
    expect(screen.getByText('Sliding Window')).toBeInTheDocument();
    expect(screen.queryByText('Binary Search')).not.toBeInTheDocument();

    // Search miss + Reset Filters
    fireEvent.change(screen.getByPlaceholderText(/Search pattern blueprints/i), {
      target: { value: 'nonexistent' },
    });
    expect(screen.getByText(/No algorithmic patterns matched/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Reset Filters' }));
    expect(screen.getByText('Binary Search')).toBeInTheDocument();

    // Switch to CP and Settings tabs
    fireEvent.click(screen.getByRole('button', { name: /Competitive Handles/i }));
    expect(screen.getByTestId('linked-handles-card')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Contest Radar & Alerts/i }));
    expect(screen.getByTestId('contest-alert-modal')).toBeInTheDocument();
  });

  it('opens Edit Profile modal, submits PATCH via profileApi.update, and closes on success', async () => {
    mockGetProfile.mockResolvedValue(SAMPLE_PROFILE);
    mockUpdateProfile.mockResolvedValue({
      user: { ...SAMPLE_PROFILE.user, bio: 'Systems & Algorithms' },
    });

    renderWithQuery(<ProfilePage />);
    await screen.findByText('Ada Lovelace');

    fireEvent.click(screen.getByRole('button', { name: '+ Add candidate bio headline' }));
    expect(screen.getByText('Edit Candidate Profile')).toBeInTheDocument();

    const bioTextarea = screen.getByPlaceholderText(/Aspiring Software Engineer/i);
    fireEvent.change(bioTextarea, { target: { value: 'Systems & Algorithms' } });

    fireEvent.click(screen.getByRole('button', { name: /Save Profile/i }));

    await waitFor(() => {
      expect(mockUpdateProfile).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Ada Lovelace',
          bio: 'Systems & Algorithms',
          college: 'IIT Bombay',
        })
      );
    });

    await waitFor(() => {
      expect(screen.queryByText('Edit Candidate Profile')).not.toBeInTheDocument();
    });
  });
});
