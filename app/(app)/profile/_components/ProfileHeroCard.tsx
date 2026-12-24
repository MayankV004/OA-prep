'use client';

import Image from 'next/image';
import Link from 'next/link';
import { format } from 'date-fns';
import {
  ArrowUpRight,
  Camera,
  Download,
  Edit3,
  Globe,
  GraduationCap,
  LogOut,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  formatExternalUrl,
  getCandidateTier,
  initialsOf,
  isGoogleAccountImage,
  type ProfileStats,
  type ProfileUser,
} from '../_types';
import { GithubIcon, LinkedinIcon } from './ProfileSocialIcons';

function ReadinessRing({ pct }: { pct: number }) {
  const size = 84;
  const stroke = 3.5;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(100, Math.max(0, pct));
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
      aria-label={`${clamped}% overall readiness`}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          className="stroke-emerald-500/15 dark:stroke-emerald-500/20"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          className="stroke-emerald-500 transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <span className="absolute font-mono text-lg font-bold tabular-nums text-foreground">
        {clamped}%
      </span>
    </div>
  );
}

interface ProfileHeroCardProps {
  user: ProfileUser;
  stats: ProfileStats;
  imgError: boolean;
  onImageError: () => void;
  onStartEdit: () => void;
  onSignOut: () => void;
}

export function ProfileHeroCard({
  user,
  stats,
  imgError,
  onImageError,
  onStartEdit,
  onSignOut,
}: ProfileHeroCardProps) {
  const memberSince = user.createdAt ? format(new Date(user.createdAt), 'MMM yyyy') : 'Recently';
  const hasAvatar = Boolean(user.image && isGoogleAccountImage(user.image) && !imgError);
  const candidateTier = getCandidateTier(stats.grandTotalCompleted);

  const socialLinks = [
    user.github
      ? {
          label: user.github.replace(/^https?:\/\/(www\.)?github\.com\/?/, '') || 'GitHub',
          kind: 'GitHub',
          href: formatExternalUrl(user.github),
          icon: <GithubIcon className="size-3.5 text-muted-foreground shrink-0" />,
        }
      : null,
    user.linkedin
      ? {
          label: user.linkedin.replace(/^https?:\/\/(www\.)?linkedin\.com\/in\/?/, '') || 'LinkedIn',
          kind: 'LinkedIn',
          href: formatExternalUrl(user.linkedin),
          icon: <LinkedinIcon className="size-3.5 text-muted-foreground shrink-0" />,
        }
      : null,
    user.portfolio
      ? {
          label: user.portfolio.replace(/^https?:\/\//, '') || 'Portfolio',
          kind: 'Web',
          href: formatExternalUrl(user.portfolio),
          icon: <Globe className="size-3.5 text-muted-foreground shrink-0" />,
        }
      : null,
  ].filter((item): item is NonNullable<typeof item> => Boolean(item));

  return (
    <aside className="py-6 lg:py-8 lg:pr-8 lg:border-r border-b lg:border-b-0 border-border lg:sticky lg:top-20 space-y-6">
      {/* Top Dossier Metadata Line */}
      <div className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground">
        <span>Joined · {memberSince}</span>
        <span
          className={cn(
            'px-1.5 py-0.5 border border-border rounded text-[10px] font-semibold',
            user.role === 'admin'
              ? 'border-emerald-500/40 text-emerald-600 dark:text-emerald-400'
              : 'text-foreground'
          )}
        >
          {user.role === 'admin' ? 'Admin' : 'Candidate Pro'}
        </span>
      </div>

      {/* Portrait & Identity */}
      <div className="flex items-center gap-4">
        <div className="relative group shrink-0">
          <div className="size-[72px] rounded-full p-0.5 ring-1 ring-emerald-500/40 bg-background">
            {hasAvatar ? (
              <Image
                src={user.image!}
                alt={user.name}
                width={72}
                height={72}
                referrerPolicy="no-referrer"
                onError={onImageError}
                className="size-full rounded-full object-cover bg-surface-sunken"
              />
            ) : (
              <div className="grid size-full place-items-center rounded-full bg-emerald-600 text-xl font-mono font-bold text-white select-none">
                {initialsOf(user.name, user.email)}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onStartEdit}
            title="Change Avatar"
            aria-label="Change Avatar"
            className="absolute inset-0 rounded-full bg-black/65 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white cursor-pointer"
          >
            <Camera className="size-4" />
          </button>
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-foreground leading-tight truncate">
            {user.name}
          </h2>
          <p className="text-[11px] font-mono text-muted-foreground break-all">{user.email}</p>
        </div>
      </div>

      {/* Rank Readout */}
      <div className="flex items-center gap-2 text-xs font-mono">
        <span className="size-1.5 rounded-full bg-emerald-500 shrink-0" />
        <span className="font-semibold text-emerald-600 dark:text-emerald-400">
          {candidateTier.label}
        </span>
      </div>

      {/* Bio Headline & Institution */}
      <div className="space-y-3">
        {user.bio ? (
          <p className="text-xs text-muted-foreground leading-relaxed pl-3 border-l-2 border-emerald-500/60">
            {user.bio}
          </p>
        ) : (
          <button
            type="button"
            onClick={onStartEdit}
            className="text-xs font-mono text-emerald-600 dark:text-emerald-400 hover:underline block cursor-pointer text-left"
          >
            + Add candidate bio headline
          </button>
        )}

        {user.college && (
          <div className="flex items-center gap-2 text-xs text-foreground/90">
            <GraduationCap className="size-3.5 text-muted-foreground shrink-0" />
            <span className="truncate">{user.college}</span>
          </div>
        )}
      </div>

      {/* Signature Readiness Readout */}
      <div className="pt-5 border-t border-border flex items-center gap-4">
        <ReadinessRing pct={stats.grandPct} />
        <div className="min-w-0 space-y-1">
          <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground block">
            Overall Readiness
          </span>
          <div className="font-mono text-xl font-bold tabular-nums text-foreground leading-none">
            {stats.grandTotalCompleted}
            <span className="text-sm font-normal text-muted-foreground">
              {' '}
              / {stats.grandTotalProblems}
            </span>
          </div>
          <span className="text-[11px] text-muted-foreground block">Problems mastered</span>
        </div>
      </div>

      {/* Compact Two-Cell Stat Ledger */}
      <div className="grid grid-cols-2 border-y border-border divide-x divide-border">
        <Link
          href="/dsa"
          className="py-3 pr-3 group flex flex-col justify-between hover:bg-surface-sunken/40 transition-colors"
        >
          <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
            Starred
          </span>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span className="font-mono text-lg font-bold tabular-nums text-foreground">
              {stats.revisionCount}
            </span>
            <ArrowUpRight className="size-3.5 text-muted-foreground group-hover:text-emerald-500 transition-colors" />
          </div>
        </Link>

        <div className="py-3 pl-4 flex flex-col justify-between">
          <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
            Notes
          </span>
          <span className="mt-1 font-mono text-lg font-bold tabular-nums text-foreground">
            {stats.notesCount}
          </span>
        </div>
      </div>

      {/* External Links Ledger */}
      <div className="space-y-1">
        <div className="flex items-center justify-between pb-1.5">
          <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground">
            Public Links
          </span>
          <button
            type="button"
            onClick={onStartEdit}
            className="text-[10px] font-mono text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
          >
            Edit Links
          </button>
        </div>

        {socialLinks.length > 0 ? (
          <ul className="divide-y divide-border/70 border-y border-border/70">
            {socialLinks.map((item) => (
              <li key={item.kind}>
                <a
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2 flex items-center justify-between gap-2 text-xs text-foreground hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors group"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    {item.icon}
                    <span className="font-mono text-[11px] truncate">{item.label}</span>
                  </span>
                  <ArrowUpRight className="size-3 text-muted-foreground group-hover:text-emerald-500 shrink-0" />
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <button
            type="button"
            onClick={onStartEdit}
            className="w-full py-2.5 text-left text-[11px] font-mono text-muted-foreground border-y border-dashed border-border hover:text-foreground transition-colors cursor-pointer"
          >
            + Connect GitHub, LinkedIn, or portfolio
          </button>
        )}
      </div>

      {/* Dossier Actions */}
      <div className="pt-1 flex flex-col gap-2">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onStartEdit}
            className="h-9 px-3 rounded-md border border-border bg-card hover:bg-surface-sunken/60 text-xs font-medium text-foreground inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Edit3 className="size-3.5" />
            <span>Edit</span>
          </button>

          <a
            href="/api/export"
            download
            title="Download full candidate report JSON"
            className="h-9 px-3 rounded-md border border-border bg-card hover:bg-surface-sunken/60 text-xs font-medium text-foreground inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <Download className="size-3.5" />
            <span>Export</span>
          </a>
        </div>

        <button
          type="button"
          onClick={onSignOut}
          className="h-8 px-2 text-[11px] font-mono text-muted-foreground hover:text-destructive inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <LogOut className="size-3" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
