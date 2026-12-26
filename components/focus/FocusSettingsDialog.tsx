'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, Download, KeyRound, Plus, ShieldBan, Trash2, X } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { fieldClassName, labelClassName } from '@/components/ui/form-styles';
import { focusApi } from '@/lib/api/focus';
import { queryKeys } from '@/lib/query-keys';
import { useToast } from '@/components/ui/toast';
import { cn } from '@/lib/utils';

interface FocusSettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function FocusSettingsDialog({ open, onOpenChange }: FocusSettingsDialogProps) {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [domainInput, setDomainInput] = useState('');
  const [issuedToken, setIssuedToken] = useState<string | null>(null);

  const { data } = useQuery({
    queryKey: queryKeys.focus.settings(),
    queryFn: () => focusApi.getSettings(),
    enabled: open,
  });

  const settings = data?.settings;
  const blockedDomains = settings?.blockedDomains ?? [];

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.focus.settings() });
    queryClient.invalidateQueries({ queryKey: queryKeys.focus.summary() });
  };

  const saveMutation = useMutation({
    mutationFn: focusApi.saveSettings,
    onSuccess: () => invalidate(),
    onError: (err: Error) =>
      toast.add('Could not save settings', { description: err.message, type: 'error' }),
  });

  const tokenCreate = useMutation({
    mutationFn: () => focusApi.createExtensionToken(),
    onSuccess: (res) => {
      setIssuedToken(res.token);
      toast.add('Pairing token generated', {
        description: 'Copy it now—it is shown only once.',
        type: 'success',
      });
      invalidate();
    },
    onError: (err: Error) =>
      toast.add('Could not generate token', { description: err.message, type: 'error' }),
  });

  const tokenRevoke = useMutation({
    mutationFn: () => focusApi.revokeExtensionToken(),
    onSuccess: () => {
      setIssuedToken(null);
      toast.add('Extension token revoked', { type: 'success' });
      invalidate();
    },
  });

  const addDomain = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = domainInput.trim();
    if (!cleaned) return;
    saveMutation.mutate({ blockedDomains: [...blockedDomains, cleaned] });
    setDomainInput('');
  };

  const removeDomain = (domain: string) => {
    saveMutation.mutate({ blockedDomains: blockedDomains.filter((d) => d !== domain) });
  };

  const copyText = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.add(`${label} copied`, { type: 'success' });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg p-0 gap-0 overflow-hidden">
        <DialogHeader className="px-6 py-4 border-b border-border space-y-1">
          <DialogTitle className="font-display text-base font-bold tracking-tight">
            Focus Shield &amp; Site Blocking
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Manage distraction rules and install the companion browser extension.
          </DialogDescription>
        </DialogHeader>

        <div className="p-6 space-y-6 max-h-[78vh] overflow-y-auto">
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-foreground">Strict Tab Shield</p>
              <p className="text-[11px] text-muted-foreground">
                Automatically pause the timer if you switch browser tabs during a focus block.
              </p>
            </div>
            <Switch
              checked={Boolean(settings?.strictTabShield)}
              onCheckedChange={(checked) => saveMutation.mutate({ strictTabShield: checked })}
            />
          </div>

          <div className="space-y-2 pt-3 border-t border-border">
            <label className={labelClassName}>Blocked Domains (Chrome / Brave / Edge)</label>
            <form onSubmit={addDomain} className="flex items-center gap-2">
              <input
                value={domainInput}
                onChange={(e) => setDomainInput(e.target.value)}
                placeholder="e.g. youtube.com"
                className={cn(fieldClassName, 'font-mono')}
              />
              <button
                type="submit"
                className="h-9 px-3 rounded-md bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <Plus className="size-3.5" />
                Add
              </button>
            </form>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {blockedDomains.map((d) => (
                <span
                  key={d}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-border bg-surface-sunken/40 text-[11px] font-mono text-foreground"
                >
                  <ShieldBan className="size-3 text-muted-foreground" />
                  <span>{d}</span>
                  <button
                    type="button"
                    onClick={() => removeDomain(d)}
                    aria-label={`Remove ${d}`}
                    className="text-muted-foreground hover:text-rose-500 cursor-pointer"
                  >
                    <X className="size-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* ── Pairing Token ────────────────────────────────────────── */}
          <div className="space-y-3 pt-3 border-t border-border">
            <div className="flex items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-xs font-semibold text-foreground inline-flex items-center gap-1.5">
                  <KeyRound className="size-3.5 text-emerald-500" />
                  <span>Pairing Token</span>
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {settings?.hasExtensionToken
                    ? 'Active token stored hashed.'
                    : 'No extension paired yet.'}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => tokenCreate.mutate()}
                  disabled={tokenCreate.isPending}
                  className="h-8 px-3 rounded-md border border-border hover:border-emerald-500/40 text-xs font-semibold text-foreground cursor-pointer"
                >
                  {settings?.hasExtensionToken ? 'Regenerate' : 'Generate'}
                </button>
                {settings?.hasExtensionToken && (
                  <button
                    type="button"
                    onClick={() => tokenRevoke.mutate()}
                    aria-label="Revoke token"
                    className="size-8 rounded-md inline-flex items-center justify-center text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                )}
              </div>
            </div>

            {issuedToken && (
              <div className="p-3 rounded-md border border-emerald-500/40 bg-emerald-500/10 flex items-center justify-between gap-2">
                <code className="text-[11px] font-mono text-foreground truncate">{issuedToken}</code>
                <button
                  type="button"
                  onClick={() => copyText(issuedToken, 'Token')}
                  className="h-7 px-2.5 rounded bg-emerald-500 text-black text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <Copy className="size-3" /> Copy
                </button>
              </div>
            )}
          </div>

          {/* ── Download & Install Guide ─────────────────────────────── */}
          <div className="space-y-3 pt-3 border-t border-border">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-xs font-semibold text-foreground">
                  Download Companion Extension
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Works on Chrome, Brave, Edge, and Arc (no store wait).
                </p>
              </div>

              <a
                href="/downloads/bigo-focus-blocker.zip"
                download="bigo-focus-blocker.zip"
                className="h-8 px-3.5 rounded-md bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors"
              >
                <Download className="size-3.5" />
                <span>Download .zip</span>
              </a>
            </div>

            <ol className="space-y-2 rounded-md border border-border bg-surface-sunken/30 p-3.5 text-[11px] text-muted-foreground leading-relaxed list-decimal list-inside">
              <li>
                Download and <span className="text-foreground font-medium">unzip</span>{' '}
                <code className="font-mono text-foreground">bigo-focus-blocker.zip</code> to a permanent folder.
              </li>
              <li>
                Open{' '}
                <button
                  type="button"
                  onClick={() => copyText('chrome://extensions', 'chrome://extensions')}
                  className="font-mono text-emerald-600 dark:text-emerald-400 hover:underline underline-offset-2 cursor-pointer"
                >
                  chrome://extensions
                </button>{' '}
                in a new tab (click to copy).
              </li>
              <li>
                Enable <span className="text-foreground font-medium">Developer mode</span> in the top-right corner.
              </li>
              <li>
                Click <span className="text-foreground font-medium">Load unpacked</span>, select the unzipped folder, then paste your Pairing Token in the extension popup and click{' '}
                <span className="text-foreground font-medium">Save &amp; Sync</span>.
              </li>
            </ol>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
