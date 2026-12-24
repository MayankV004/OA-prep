'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Loader2 } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast';
import { adminApi } from '@/lib/api/admin';
import { adminQueries } from '@/lib/queries/admin';
import { queryKeys } from '@/lib/query-keys';
import { cn } from '@/lib/utils';

interface SiteSettingsData {
  siteName: string;
  tagline: string;
  supportEmail: string;
  announcementEnabled: boolean;
  announcementTone: 'info' | 'warning' | 'success';
  announcementMessage: string;
  signupsOpen: boolean;
  inviteOnly: boolean;
  exportEnabled: boolean;
  updatedAt?: string;
}

const DEFAULTS: SiteSettingsData = {
  siteName: 'BigO',
  tagline: 'Master DSA Patterns & Core CS',
  supportEmail: '',
  announcementEnabled: false,
  announcementTone: 'info',
  announcementMessage: '',
  signupsOpen: true,
  inviteOnly: false,
  exportEnabled: true,
};

const fieldClassName =
  'w-full h-9 px-3 rounded-md bg-surface-sunken/40 border border-border text-xs text-foreground placeholder:text-muted-foreground/65 outline-none focus:border-emerald-500/70 transition-colors';

const labelClassName =
  'text-[11px] font-mono uppercase tracking-wider text-muted-foreground block';

type SettingsTab = 'branding' | 'access' | 'announcement';

export default function AdminSettingsPage() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<SettingsTab>('branding');
  const [draft, setDraft] = useState<SiteSettingsData | null>(null);

  const { data, isLoading } = useQuery(
    adminQueries.settings<{ data: SiteSettingsData }>()
  );

  const serverValues: SiteSettingsData = { ...DEFAULTS, ...(data?.data ?? {}) };
  const values = draft ?? serverValues;
  const isDirty = draft !== null;

  const saveMutation = useMutation({
    mutationFn: (payload: SiteSettingsData) =>
      adminApi.saveSettings<{ success: boolean; data: SiteSettingsData }>({
        siteName: payload.siteName,
        tagline: payload.tagline,
        supportEmail: payload.supportEmail,
        announcementEnabled: payload.announcementEnabled,
        announcementTone: payload.announcementTone,
        announcementMessage: payload.announcementMessage,
        signupsOpen: payload.signupsOpen,
        inviteOnly: payload.inviteOnly,
        exportEnabled: payload.exportEnabled,
      }),
    onSuccess: (res) => {
      if (res?.data) {
        queryClient.setQueryData(queryKeys.admin.settings(), { data: res.data });
      }
      setDraft(null);
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.settings() });
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.overview() });
      toast.add('Settings saved', {
        description: 'Global configuration persisted to MongoDB.',
        type: 'success',
      });
    },
    onError: (err: Error) => {
      toast.add('Failed to save settings', {
        description: err.message,
        type: 'error',
      });
    },
  });

  const set = <K extends keyof SiteSettingsData>(key: K, value: SiteSettingsData[K]) => {
    setDraft((prev) => ({ ...(prev ?? serverValues), [key]: value }));
  };

  if (isLoading) {
    return (
      <div className="w-full space-y-6 pb-20">
        <Skeleton className="h-12 w-64 rounded" />
        <Skeleton className="h-72 w-full max-w-3xl rounded-lg" />
      </div>
    );
  }

  return (
    <div className="w-full pb-20 space-y-8">
      <header className="pt-1 pb-6 border-b border-border flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl font-bold tracking-[-0.03em] text-foreground">
            Platform Settings
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Global branding, signup gating, feature toggles, and announcement banner persisted in MongoDB.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {isDirty && (
            <span className="text-[11px] font-mono text-amber-600 dark:text-amber-400">
              Unsaved changes
            </span>
          )}
          <button
            type="button"
            disabled={saveMutation.isPending || !isDirty}
            onClick={() => saveMutation.mutate(values)}
            className="h-9 px-4 rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            {saveMutation.isPending ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Check className="size-3.5" />
            )}
            <span>Save Changes</span>
          </button>
        </div>
      </header>

      {/* Hairline Tabs */}
      <nav className="flex items-center gap-6 border-b border-border overflow-x-auto">
        {(
          [
            { id: 'branding', label: 'Branding' },
            { id: 'access', label: 'Access & Flags' },
            { id: 'announcement', label: 'Announcement Banner' },
          ] as const
        ).map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'relative pb-3 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer',
                isActive
                  ? 'text-foreground font-semibold'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {tab.label}
              {isActive && (
                <span className="absolute inset-x-0 -bottom-px h-[2px] bg-emerald-500" />
              )}
            </button>
          );
        })}
      </nav>

      <div className="max-w-3xl">
        {activeTab === 'branding' && (
          <section className="border border-border rounded-lg bg-card divide-y divide-border">
            <div className="p-6 space-y-4">
              <div className="space-y-1">
                <h2 className="font-display text-sm font-bold text-foreground">Identity</h2>
                <p className="text-xs text-muted-foreground">
                  How the product names itself across the interface and system emails.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="siteName" className={labelClassName}>
                    Site Name
                  </label>
                  <input
                    id="siteName"
                    value={values.siteName}
                    onChange={(e) => set('siteName', e.target.value)}
                    className={fieldClassName}
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="supportEmail" className={labelClassName}>
                    Support Email
                  </label>
                  <input
                    id="supportEmail"
                    type="email"
                    placeholder="support@example.com"
                    value={values.supportEmail}
                    onChange={(e) => set('supportEmail', e.target.value)}
                    className={fieldClassName}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="tagline" className={labelClassName}>
                  Tagline
                </label>
                <input
                  id="tagline"
                  value={values.tagline}
                  onChange={(e) => set('tagline', e.target.value)}
                  className={fieldClassName}
                />
              </div>
            </div>
          </section>
        )}

        {activeTab === 'access' && (
          <section className="border border-border rounded-lg bg-card divide-y divide-border">
            {[
              {
                key: 'signupsOpen' as const,
                title: 'Signups Open',
                desc: 'Allow new users to register directly from the sign-up page.',
              },
              {
                key: 'inviteOnly' as const,
                title: 'Invite Only Mode',
                desc: 'Restrict registration strictly to holders of valid invite tokens.',
              },
              {
                key: 'exportEnabled' as const,
                title: 'Candidate Data Export',
                desc: 'Allow users to download their JSON activity/progress report from Profile.',
              },
            ].map((row) => (
              <div key={row.key} className="p-5 sm:p-6 flex items-center justify-between gap-6">
                <div className="space-y-0.5 min-w-0">
                  <span className="text-sm font-semibold text-foreground block">{row.title}</span>
                  <span className="text-xs text-muted-foreground block">{row.desc}</span>
                </div>
                <Switch
                  checked={values[row.key]}
                  onCheckedChange={(v) => set(row.key, v)}
                />
              </div>
            ))}
          </section>
        )}

        {activeTab === 'announcement' && (
          <section className="border border-border rounded-lg bg-card divide-y divide-border">
            <div className="p-5 sm:p-6 flex items-center justify-between gap-6">
              <div className="space-y-0.5">
                <span className="text-sm font-semibold text-foreground block">
                  Display Announcement Banner
                </span>
                <span className="text-xs text-muted-foreground block">
                  Show a concise status strip across authenticated screens.
                </span>
              </div>
              <Switch
                checked={values.announcementEnabled}
                onCheckedChange={(v) => set('announcementEnabled', v)}
              />
            </div>

            <div className="p-6 space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="announcementMessage" className={labelClassName}>
                    Message
                  </label>
                  <span className="text-[10px] font-mono tabular-nums text-muted-foreground">
                    {values.announcementMessage.length}/280
                  </span>
                </div>
                <textarea
                  id="announcementMessage"
                  rows={3}
                  maxLength={280}
                  placeholder="Scheduled maintenance this Sunday at 02:00 IST."
                  value={values.announcementMessage}
                  onChange={(e) => set('announcementMessage', e.target.value)}
                  className="w-full p-3 rounded-md bg-surface-sunken/40 border border-border text-xs text-foreground placeholder:text-muted-foreground/65 outline-none focus:border-emerald-500/70 resize-none transition-colors"
                />
              </div>

              <div className="space-y-1.5 max-w-xs">
                <label htmlFor="announcementTone" className={labelClassName}>
                  Tone
                </label>
                <select
                  id="announcementTone"
                  value={values.announcementTone}
                  onChange={(e) =>
                    set('announcementTone', e.target.value as SiteSettingsData['announcementTone'])
                  }
                  className={cn(fieldClassName, 'cursor-pointer')}
                >
                  <option value="info">Info</option>
                  <option value="warning">Warning</option>
                  <option value="success">Success</option>
                </select>
              </div>

              {values.announcementMessage.trim() && (
                <div className="pt-2 space-y-1.5">
                  <span className={labelClassName}>Live Preview</span>
                  <div
                    className={cn(
                      'px-4 py-2.5 rounded-md border text-xs font-medium',
                      values.announcementTone === 'warning'
                        ? 'border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-300'
                        : values.announcementTone === 'success'
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300'
                          : 'border-border bg-surface-sunken/60 text-foreground'
                    )}
                  >
                    {values.announcementMessage}
                  </div>
                </div>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
