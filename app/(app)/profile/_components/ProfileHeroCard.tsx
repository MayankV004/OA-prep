'use client';

import Image from 'next/image';
import Link from 'next/link';
import { format } from 'date-fns';
import {
  Calendar,
  Camera,
  Edit3,
  ExternalLink,
  FileText,
  Globe,
  GraduationCap,
  LogOut,
  Shield,
  Star,
  Zap,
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

function LargeRadialReadinessGauge({
  completed,
  total,
  pct,
}: {
  completed: number;
  total: number;
  pct: number;
}) {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (pct / 100) * circumference;

  return (
    <div className="relative size-36 sm:size-40 flex items-center justify-center shrink-0">
      <svg className="size-full -rotate-90" viewBox="0 0 130 130" aria-hidden="true">
        <circle
          cx="65"
          cy="65"
          r={radius}
          className="stroke-surface-sunken dark:stroke-white/[0.06] fill-none"
          strokeWidth="6"
        />
        <circle
          cx="65"
          cy="65"
          r={radius}
          className="stroke-primary fill-none transition-all duration-1000 ease-out"
          strokeWidth="6"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-2">
        <span className="font-mono text-2xl sm:text-3xl font-black text-foreground tracking-tight leading-none">
          {pct}%
        </span>
        <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider mt-1">
          Readiness
        </span>
        <span className="text-2xs font-mono font-semibold text-primary mt-0.5">
          {completed}/{total}
        </span>
      </div>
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
  const memberSince = user.createdAt ? format(new Date(user.createdAt), 'MMMM yyyy') : 'Recently';
  const hasAvatar = Boolean(user.image && isGoogleAccountImage(user.image) && !imgError);
  const candidateTier = getCandidateTier(stats.grandTotalCompleted);

  return (
    <div
      className={cn(
        'p-6 sm:p-8 rounded-[32px] sm:rounded-[36px] transition-all duration-300 relative',
        'bg-card dark:bg-card/50 shadow-e1 hover:shadow-e2'
      )}
    >
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 sm:gap-6 flex-1 min-w-0">
          <div className="relative group shrink-0">
            <div className="relative size-24 sm:size-28 rounded-full p-1 bg-surface-sunken dark:bg-white/[0.06] shadow-xs">
              {hasAvatar ? (
                <Image
                  src={user.image!}
                  alt={user.name}
                  width={112}
                  height={112}
                  referrerPolicy="no-referrer"
                  onError={onImageError}
                  className="size-full rounded-full object-cover bg-background"
                />
              ) : (
                <div className="grid size-full place-items-center rounded-full bg-emerald-600 text-3xl font-mono font-black text-white select-none">
                  {initialsOf(user.name, user.email)}
                </div>
              )}

              <button
                type="button"
                onClick={onStartEdit}
                title="Change Avatar"
                className="absolute inset-1 rounded-full bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white text-[10px] font-semibold gap-1 backdrop-blur-xs cursor-pointer"
              >
                <Camera className="size-4" />
                <span>Change</span>
              </button>
            </div>

            <span
              className="absolute bottom-1 right-1 size-3.5 rounded-full bg-emerald-500 ring-4 ring-card shadow-xs"
              title="Active Candidate"
            />
          </div>

          <div className="space-y-2 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  'px-3 py-0.5 rounded-full text-xs font-semibold font-mono',
                  user.role === 'admin'
                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold'
                    : 'bg-surface-sunken dark:bg-white/[0.06] text-muted-foreground'
                )}
              >
                {user.role === 'admin' ? (
                  <span className="flex items-center gap-1">
                    <Shield className="size-3 text-emerald-500" /> Admin
                  </span>
                ) : (
                  <span>Candidate Pro</span>
                )}
              </span>

              <span
                className={cn(
                  'px-2.5 py-0.5 rounded-full text-xs font-semibold font-mono flex items-center gap-1',
                  candidateTier.badgeClass
                )}
              >
                <Zap className="size-3 text-emerald-500" />
                <span>{candidateTier.label}</span>
              </span>
            </div>

            <div>
              <h2 className="text-2xl sm:text-3xl font-black font-display text-foreground tracking-tight">
                {user.name}
              </h2>
              <p className="text-xs font-mono text-muted-foreground break-all">{user.email}</p>
            </div>

            <div className="space-y-1.5 pt-0.5">
              {user.bio ? (
                <p className="text-xs text-muted-foreground leading-relaxed italic bg-surface-sunken/60 dark:bg-white/[0.03] px-3 py-2 rounded-xl">
                  &ldquo;{user.bio}&rdquo;
                </p>
              ) : (
                <button
                  type="button"
                  onClick={onStartEdit}
                  className="text-xs text-primary hover:underline block cursor-pointer font-medium"
                >
                  + Add candidate bio headline
                </button>
              )}

              {user.college && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-surface-sunken dark:bg-white/[0.04] text-xs text-foreground font-medium">
                  <GraduationCap className="size-3.5 text-primary shrink-0" />
                  <span className="truncate">{user.college}</span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-1.5">
              {user.github && (
                <a
                  href={formatExternalUrl(user.github)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface-sunken/80 dark:bg-white/[0.04] hover:bg-surface-sunken text-xs font-mono text-foreground transition-all group"
                >
                  <GithubIcon className="size-3 text-muted-foreground group-hover:text-foreground shrink-0" />
                  <span>{user.github.replace(/^https?:\/\/(www\.)?github\.com\/?/, '')}</span>
                  <ExternalLink className="size-2.5 text-muted-foreground group-hover:text-primary" />
                </a>
              )}

              {user.linkedin && (
                <a
                  href={formatExternalUrl(user.linkedin)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface-sunken/80 dark:bg-white/[0.04] hover:bg-surface-sunken text-xs font-mono text-foreground transition-all group"
                >
                  <LinkedinIcon className="size-3 text-blue-500 shrink-0" />
                  <span>{user.linkedin.replace(/^https?:\/\/(www\.)?linkedin\.com\/in\/?/, '')}</span>
                  <ExternalLink className="size-2.5 text-muted-foreground group-hover:text-primary" />
                </a>
              )}

              {user.portfolio && (
                <a
                  href={formatExternalUrl(user.portfolio)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface-sunken/80 dark:bg-white/[0.04] hover:bg-surface-sunken text-xs font-mono text-foreground transition-all group"
                >
                  <Globe className="size-3 text-emerald-500 shrink-0" />
                  <span>{user.portfolio.replace(/^https?:\/\//, '')}</span>
                  <ExternalLink className="size-2.5 text-muted-foreground group-hover:text-primary" />
                </a>
              )}

              <button
                type="button"
                onClick={onStartEdit}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface-sunken/60 dark:bg-white/[0.04] hover:bg-surface-sunken text-2xs text-muted-foreground hover:text-primary transition-colors cursor-pointer"
              >
                <Edit3 className="size-2.5" />
                <span>Edit Links</span>
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-6 sm:gap-8 shrink-0 lg:pl-8">
          <LargeRadialReadinessGauge
            completed={stats.grandTotalCompleted}
            total={stats.grandTotalProblems}
            pct={stats.grandPct}
          />

          <div className="flex flex-col gap-2 w-full sm:w-44">
            <Link href="/dsa" className="group">
              <div className="p-3 rounded-2xl bg-surface-sunken/70 dark:bg-white/[0.04] hover:bg-surface-sunken transition-colors">
                <div className="flex items-center justify-between text-2xs font-mono text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Star className="size-3 text-amber-500 fill-amber-500" /> Starred
                  </span>
                  <strong className="text-foreground">{stats.revisionCount}</strong>
                </div>
                <span className="text-[10px] text-primary group-hover:underline block mt-0.5">
                  Drill marked →
                </span>
              </div>
            </Link>

            <div className="p-3 rounded-2xl bg-surface-sunken/70 dark:bg-white/[0.04]">
              <div className="flex items-center justify-between text-2xs font-mono text-muted-foreground">
                <span className="flex items-center gap-1">
                  <FileText className="size-3 text-teal-500" /> Notes
                </span>
                <strong className="text-foreground">{stats.notesCount}</strong>
              </div>
              <span className="text-[10px] text-muted-foreground block mt-0.5">
                Solution blueprints
              </span>
            </div>

            <div className="flex items-center justify-between px-2 pt-1 text-[11px] font-mono text-muted-foreground">
              <span className="flex items-center gap-1">
                <Calendar className="size-3 text-primary" /> Member
              </span>
              <span>{memberSince}</span>
            </div>

            <button
              type="button"
              onClick={onSignOut}
              className="mt-1 text-2xs text-destructive hover:underline font-mono text-left px-2 cursor-pointer flex items-center gap-1"
            >
              <LogOut className="size-2.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
