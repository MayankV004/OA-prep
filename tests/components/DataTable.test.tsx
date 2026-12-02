import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { DataTable, type Column } from '@/components/admin/DataTable';

interface Row {
  id: string;
  name: string;
}

const columns: Column<Row>[] = [
  {
    id: 'name',
    header: 'Name',
    primary: true,
    cell: (row) => <span>{row.name}</span>,
  },
];

function makeRows(count: number): Row[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `row-${i + 1}`,
    name: `Record ${i + 1}`,
  }));
}

describe('DataTable characterization', () => {
  it('resets to page 1 and clears bulk selection when search or data length changes', () => {
    const rows = makeRows(20);
    const bulkActions = vi.fn((selected: string[]) => (
      <span data-testid="selected-count">{selected.length}</span>
    ));

    const { rerender } = render(
      <DataTable
        data={rows}
        columns={columns}
        getRowId={(r) => r.id}
        pageSize={10}
        search=""
        onSearchChange={() => {}}
        bulkActions={bulkActions}
        exportable={false}
        columnVisibility={false}
      />
    );

    // Move to page 2
    fireEvent.click(screen.getByRole('button', { name: /next/i }));
    expect(screen.getAllByText('Record 11').length).toBeGreaterThan(0);

    // Select a row on page 2
    fireEvent.click(screen.getAllByRole('checkbox', { name: 'Select row row-11' })[0]);
    expect(screen.getByTestId('selected-count')).toHaveTextContent('1');

    // Change search -> resets page to 1 and clears selection
    rerender(
      <DataTable
        data={rows}
        columns={columns}
        getRowId={(r) => r.id}
        pageSize={10}
        search="Record"
        onSearchChange={() => {}}
        bulkActions={bulkActions}
        exportable={false}
        columnVisibility={false}
      />
    );

    expect(screen.getAllByText('Record 1').length).toBeGreaterThan(0);
    expect(screen.queryByTestId('selected-count')).not.toBeInTheDocument();

    // Move to page 2 again, select row, then shrink data length -> resets to page 1 & clears selection
    fireEvent.click(screen.getByRole('button', { name: /next/i }));
    expect(screen.getAllByText('Record 11').length).toBeGreaterThan(0);
    fireEvent.click(screen.getAllByRole('checkbox', { name: 'Select row row-11' })[0]);
    expect(screen.getByTestId('selected-count')).toHaveTextContent('1');

    rerender(
      <DataTable
        data={rows.slice(0, 15)}
        columns={columns}
        getRowId={(r) => r.id}
        pageSize={10}
        search="Record"
        onSearchChange={() => {}}
        bulkActions={bulkActions}
        exportable={false}
        columnVisibility={false}
      />
    );

    expect(screen.getAllByText('Record 1').length).toBeGreaterThan(0);
    expect(screen.queryByTestId('selected-count')).not.toBeInTheDocument();
  });
});
