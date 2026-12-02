import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CommandPalette } from '@/components/shell/CommandPalette';

const mockPush = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}));

vi.mock('next-themes', () => ({
  useTheme: () => ({ setTheme: vi.fn() }),
}));

describe('CommandPalette characterization', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Element.prototype.scrollIntoView = vi.fn();
  });

  it('resets active option on query change and resets query + active when reopened', () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(
      <CommandPalette open={true} onOpenChange={onOpenChange} />
    );

    const input = screen.getByRole('combobox');
    fireEvent.change(input, { target: { value: 'dark' } });
    expect(input).toHaveValue('dark');

    // First option ('Search all content for “dark”') should be active
    const options = screen.getAllByRole('option');
    expect(options[0]).toHaveAttribute('aria-selected', 'true');

    // Move active down to second option
    fireEvent.keyDown(window, { key: 'ArrowDown' });
    expect(screen.getAllByRole('option')[1]).toHaveAttribute('aria-selected', 'true');

    // Typing resets active back to index 0
    fireEvent.change(input, { target: { value: 'theme' } });
    expect(screen.getAllByRole('option')[0]).toHaveAttribute('aria-selected', 'true');

    // Close and reopen -> clears query and resets active
    rerender(<CommandPalette open={false} onOpenChange={onOpenChange} />);
    rerender(<CommandPalette open={true} onOpenChange={onOpenChange} />);

    expect(screen.getByRole('combobox')).toHaveValue('');
    expect(screen.getAllByRole('option')[0]).toHaveAttribute('aria-selected', 'true');
  });
});
