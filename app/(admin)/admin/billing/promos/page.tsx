'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { ArrowLeft, Copy, Edit, Percent, Plus, Trash2 } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { DataTable, type Column } from '@/components/admin/DataTable';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { adminApi } from '@/lib/api/admin';
import { adminQueries } from '@/lib/queries/admin';
import { queryKeys } from '@/lib/query-keys';

interface PromoCodeRow {
  _id: string;
  code: string;
  description: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  applicablePlans: string[];
  maxRedemptions: number | null;
  redemptionCount: number;
  expiresAt: string | null;
  isActive: boolean;
  createdAt: string;
}

const fieldClassName =
  'w-full h-9 px-3 rounded-md bg-surface-sunken/40 border border-border text-xs text-foreground placeholder:text-muted-foreground/65 outline-none focus:border-emerald-500/70 transition-colors';

const labelClassName =
  'text-[11px] font-mono uppercase tracking-wider text-muted-foreground block';

export default function AdminPromosPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingPromo, setEditingPromo] = useState<PromoCodeRow | null>(null);
  const [newCode, setNewCode] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed'>('percentage');
  const [discountValue, setDiscountValue] = useState<number>(20);
  const [applicablePlans, setApplicablePlans] = useState<string[]>(['all']);
  const [maxRedemptions, setMaxRedemptions] = useState<string>('');
  const [expiresAt, setExpiresAt] = useState<string>('');

  const { data, isLoading, error } = useQuery(
    adminQueries.promos<{ data: PromoCodeRow[] }>({ search, status: statusFilter })
  );

  const resetForm = () => {
    setEditingPromo(null);
    setNewCode('');
    setNewDesc('');
    setDiscountType('percentage');
    setDiscountValue(20);
    setApplicablePlans(['all']);
    setMaxRedemptions('');
    setExpiresAt('');
  };

  const openCreate = () => {
    resetForm();
    setIsDialogOpen(true);
  };

  const openEdit = (promo: PromoCodeRow) => {
    setEditingPromo(promo);
    setNewCode(promo.code);
    setNewDesc(promo.description || '');
    setDiscountType(promo.discountType);
    setDiscountValue(promo.discountValue);
    setApplicablePlans(promo.applicablePlans?.length ? promo.applicablePlans : ['all']);
    setMaxRedemptions(promo.maxRedemptions !== null ? String(promo.maxRedemptions) : '');
    setExpiresAt(promo.expiresAt ? promo.expiresAt.slice(0, 10) : '');
    setIsDialogOpen(true);
  };

  const saveMutation = useMutation({
    mutationFn: () => {
      const base = {
        description: newDesc,
        discountType,
        discountValue: Number(discountValue),
        applicablePlans,
        maxRedemptions: maxRedemptions ? Number(maxRedemptions) : null,
        expiresAt: expiresAt || null,
      };
      return editingPromo
        ? adminApi.updatePromo(editingPromo._id, base)
        : adminApi.createPromo({ ...base, code: newCode, isActive: true });
    },
    onSuccess: () => {
      toast.success(editingPromo ? 'Promo code updated' : 'Promo code created');
      setIsDialogOpen(false);
      resetForm();
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.promos() });
    },
    onError: (err: Error) => {
      toast.error(`Failed to ${editingPromo ? 'update' : 'create'} promo code`, {
        description: err.message,
      });
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      adminApi.togglePromo(id, isActive),
    onSuccess: (_, variables) => {
      toast.success(variables.isActive ? 'Promo code activated' : 'Promo code paused');
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.promos() });
    },
    onError: (err: Error) => {
      toast.error('Failed to update promo status', { description: err.message });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminApi.deletePromo(id),
    onSuccess: () => {
      toast.success('Promo code deleted');
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.promos() });
    },
    onError: (err: Error) => {
      toast.error('Failed to delete promo code', { description: err.message });
    },
  });

  const handleGenerateRandomCode = () => {
    const prefixes = ['PROMO', 'CAMPUS', 'OFFER', 'SPRINT', 'TECH'];
    const randomPrefix = prefixes[Math.floor(Math.random() * prefixes.length)];
    const randomNum = Math.floor(100 + Math.random() * 900);
    setNewCode(`${randomPrefix}${randomNum}`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPromo && !newCode.trim()) {
      toast.error('Please enter a promo code');
      return;
    }
    saveMutation.mutate();
  };

  const promoList = data?.data || [];
  const activeCount = promoList.filter((p) => p.isActive).length;
  const totalRedemptions = promoList.reduce((sum, p) => sum + (p.redemptionCount || 0), 0);

  const columns: Column<PromoCodeRow>[] = [
    {
      id: 'code',
      header: 'Code',
      primary: true,
      sortValue: (row) => row.code,
      cell: (row) => (
        <div className="flex items-center gap-2 min-w-0">
          <div className="min-w-0">
            <span className="font-mono text-xs font-bold tracking-wider text-foreground block">
              {row.code}
            </span>
            {row.description && (
              <span className="text-[11px] text-muted-foreground block truncate max-w-[220px]">
                {row.description}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(row.code);
              toast.success(`Copied ${row.code}`);
            }}
            title="Copy promo code"
            className="p-1 text-muted-foreground hover:text-emerald-500 transition-colors cursor-pointer shrink-0"
          >
            <Copy className="size-3.5" />
          </button>
        </div>
      ),
    },
    {
      id: 'discount',
      header: 'Discount',
      sortValue: (row) => row.discountValue,
      cell: (row) => (
        <span className="font-mono text-xs font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
          {row.discountType === 'percentage'
            ? `${row.discountValue}% OFF`
            : `${row.discountValue} flat off`}
        </span>
      ),
    },
    {
      id: 'plans',
      header: 'Plans',
      hideBelow: 'md',
      sortValue: (row) => row.applicablePlans.join(','),
      cell: (row) => (
        <span className="text-[11px] font-mono text-muted-foreground">
          {row.applicablePlans.includes('all') ? 'All plans' : row.applicablePlans.join(', ')}
        </span>
      ),
    },
    {
      id: 'redemptions',
      header: 'Redemptions',
      sortValue: (row) => row.redemptionCount,
      cell: (row) => (
        <span className="font-mono text-xs tabular-nums text-foreground">
          {row.redemptionCount}
          <span className="text-muted-foreground">
            {row.maxRedemptions !== null ? ` / ${row.maxRedemptions}` : ' / ∞'}
          </span>
        </span>
      ),
    },
    {
      id: 'expiresAt',
      header: 'Expiry',
      hideBelow: 'lg',
      sortValue: (row) => row.expiresAt || '',
      cell: (row) => {
        if (!row.expiresAt) {
          return <span className="text-[11px] font-mono text-muted-foreground">Never</span>;
        }
        const isExpired = new Date(row.expiresAt).getTime() < Date.now();
        return (
          <span
            className={cn(
              'text-[11px] font-mono tabular-nums',
              isExpired ? 'text-rose-500 font-semibold' : 'text-muted-foreground'
            )}
          >
            {format(parseISO(row.expiresAt), 'MMM dd, yyyy')}
            {isExpired ? ' · expired' : ''}
          </span>
        );
      },
    },
    {
      id: 'status',
      header: 'Active',
      sortValue: (row) => (row.isActive ? 1 : 0),
      cell: (row) => (
        <Switch
          checked={row.isActive}
          onCheckedChange={(checked) => toggleMutation.mutate({ id: row._id, isActive: checked })}
        />
      ),
    },
  ];

  return (
    <div className="w-full pb-20 space-y-6">
      <header className="pt-1 pb-6 border-b border-border flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <Link
            href="/admin/billing"
            className="inline-flex items-center gap-1.5 text-xs font-mono text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
          >
            <ArrowLeft className="size-3.5" />
            <span>Subscriptions &amp; Revenue</span>
          </Link>
          <h1 className="font-display text-3xl font-bold tracking-[-0.03em] text-foreground">
            Promo Codes
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Create, edit, pause, and track redemption caps for discount vouchers.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="h-9 px-4 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
        >
          <Plus className="size-3.5" />
          <span>Create Promo Code</span>
        </button>
      </header>

      <section className="grid grid-cols-3 gap-px bg-border border border-border rounded-lg overflow-hidden">
        {[
          { label: 'Total Codes', value: promoList.length },
          { label: 'Active', value: activeCount, accent: true },
          { label: 'Redemptions', value: totalRedemptions },
        ].map((kpi) => (
          <div key={kpi.label} className="bg-card p-5 space-y-1">
            <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground block">
              {kpi.label}
            </span>
            <span
              className={cn(
                'font-mono text-2xl font-bold tabular-nums',
                kpi.accent ? 'text-emerald-600 dark:text-emerald-400' : 'text-foreground'
              )}
            >
              {kpi.value}
            </span>
          </div>
        ))}
      </section>

      <DataTable
        data={promoList}
        columns={columns}
        getRowId={(row) => row._id}
        loading={isLoading}
        error={error}
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search code or campaign memo…"
        exportFilename="admin-promo-codes"
        emptyTitle="No promo codes created"
        emptyDescription="Create your first voucher for placement drives or launch campaigns."
        emptyIcon={Percent}
        filters={
          <div className="inline-flex items-center rounded-md border border-border overflow-hidden text-xs font-mono">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'active', label: 'Active' },
                { id: 'inactive', label: 'Paused' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStatusFilter(opt.id)}
                className={cn(
                  'px-2.5 py-1.5 transition-colors cursor-pointer',
                  statusFilter === opt.id
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-semibold'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        }
        rowActions={(row) => (
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              aria-label={`Edit ${row.code}`}
              onClick={() => openEdit(row)}
              className="size-8 rounded-md text-muted-foreground hover:text-foreground hover:bg-surface-sunken inline-flex items-center justify-center transition-colors cursor-pointer"
            >
              <Edit className="size-3.5" />
            </button>
            <button
              type="button"
              aria-label={`Delete ${row.code}`}
              className="size-8 rounded-md text-muted-foreground hover:text-rose-500 hover:bg-surface-sunken inline-flex items-center justify-center transition-colors cursor-pointer"
              onClick={() => {
                if (confirm(`Delete promo code "${row.code}"?`)) {
                  deleteMutation.mutate(row._id);
                }
              }}
            >
              <Trash2 className="size-3.5" />
            </button>
          </div>
        )}
        pageSize={15}
      />

      <Dialog
        open={isDialogOpen}
        onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) resetForm();
        }}
      >
        <DialogContent className="sm:max-w-lg p-0 gap-0 overflow-hidden">
          <DialogHeader className="px-6 py-4 border-b border-border space-y-1">
            <DialogTitle className="font-display text-base font-bold">
              {editingPromo ? `Edit Promo: ${editingPromo.code}` : 'Create Promo Code'}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Configure discount value, applicable plans, and redemption limits.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit}>
            <div className="p-6 space-y-4">
              {!editingPromo && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className={labelClassName}>Promo Code *</label>
                    <button
                      type="button"
                      onClick={handleGenerateRandomCode}
                      className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                    >
                      Generate random
                    </button>
                  </div>
                  <input
                    placeholder="e.g. CAMPUS50"
                    value={newCode}
                    onChange={(e) => setNewCode(e.target.value.toUpperCase())}
                    required
                    className={`${fieldClassName} font-mono uppercase font-bold tracking-wider`}
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label className={labelClassName}>Campaign Memo</label>
                <input
                  placeholder="e.g. IIT Delhi Placement Drive 2026"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className={fieldClassName}
                />
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <label className={labelClassName}>Discount Type</label>
                  <select
                    value={discountType}
                    onChange={(e) => setDiscountType(e.target.value as 'percentage' | 'fixed')}
                    className={`${fieldClassName} cursor-pointer`}
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed Amount (active currency)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className={labelClassName}>
                    {discountType === 'percentage' ? 'Percent Off (%)' : 'Flat Amount Off'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={discountType === 'percentage' ? 100 : 100000}
                    value={discountValue}
                    onChange={(e) => setDiscountValue(Number(e.target.value))}
                    required
                    className={`${fieldClassName} font-mono tabular-nums`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <label className={labelClassName}>Max Uses (Optional)</label>
                  <input
                    type="number"
                    min={1}
                    placeholder="Unlimited"
                    value={maxRedemptions}
                    onChange={(e) => setMaxRedemptions(e.target.value)}
                    className={`${fieldClassName} font-mono tabular-nums`}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className={labelClassName}>Expiry Date (Optional)</label>
                  <input
                    type="date"
                    value={expiresAt}
                    onChange={(e) => setExpiresAt(e.target.value)}
                    className={`${fieldClassName} font-mono`}
                  />
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-border">
                <span className={labelClassName}>Applicable Plans</span>
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: 'all', label: 'All Plans' },
                    { id: 'pro_monthly', label: 'Pro Monthly' },
                    { id: 'pro_annual', label: 'Pro Annual' },
                    { id: 'oa_pass', label: 'OA Pass' },
                  ].map((p) => {
                    const isSelected = applicablePlans.includes(p.id);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          if (p.id === 'all') {
                            setApplicablePlans(['all']);
                          } else {
                            const withoutAll = applicablePlans.filter((x) => x !== 'all');
                            if (isSelected) {
                              const remaining = withoutAll.filter((x) => x !== p.id);
                              setApplicablePlans(remaining.length ? remaining : ['all']);
                            } else {
                              setApplicablePlans([...withoutAll, p.id]);
                            }
                          }
                        }}
                        className={cn(
                          'px-3 py-1.5 rounded-md border text-xs font-medium transition-colors cursor-pointer',
                          isSelected
                            ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold'
                            : 'border-border bg-surface-sunken/30 text-muted-foreground hover:text-foreground'
                        )}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-border bg-surface-sunken/25 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsDialogOpen(false)}
                className="h-9 px-4 rounded-md border border-border text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saveMutation.isPending}
                className="h-9 px-4 rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
              >
                {saveMutation.isPending
                  ? 'Saving...'
                  : editingPromo
                    ? 'Save Changes'
                    : 'Create Code'}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
