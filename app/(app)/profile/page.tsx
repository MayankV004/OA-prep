'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Activity as ActivityIcon,
  ArrowRight,
  Download,
  Globe,
  Layers,
  Settings,
  User as UserIcon,
} from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { useProfile } from './_hooks/useProfile';
import { ProfileHeroCard } from './_components/ProfileHeroCard';
import { ProfileOverviewTab } from './_components/ProfileOverviewTab';
import { ProfilePatternsTab } from './_components/ProfilePatternsTab';
import { ProfileCpTab } from './_components/ProfileCpTab';
import { ProfileSettingsTab } from './_components/ProfileSettingsTab';
import { EditProfileModal } from './_components/EditProfileModal';

type ProfileTab = 'overview' | 'patterns' | 'cp' | 'settings';

export default function ProfilePage() {
  const [activeTab, setActiveTab] = useState<ProfileTab>('overview');
  const profile = useProfile();

  if (profile.isLoading) {
    return (
      <div className="space-y-8 pb-16">
        <div className="pt-1">
          <div className="space-y-2.5 max-w-3xl">
            <Skeleton className="h-12 w-80 sm:w-96 rounded-2xl" />
            <Skeleton className="h-4 w-full max-w-xl rounded-md" />
          </div>
        </div>
        <Skeleton className="h-72 w-full rounded-[32px]" />
        <Skeleton className="h-96 w-full rounded-[32px]" />
      </div>
    );
  }

  if (profile.error || !profile.data) {
    return (
      <div className="flex flex-col items-center justify-center rounded-[32px] bg-card dark:bg-card/40 p-12 text-center shadow-e1">
        <div className="size-12 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center mb-3">
          <UserIcon className="size-6" />
        </div>
        <h2 className="text-xl font-bold font-display text-foreground">
          Failed to load candidate dossier
        </h2>
        <p className="mt-1 text-xs text-muted-foreground font-mono">
          Please check your connection and try refreshing the page.
        </p>
        <button
          onClick={profile.retryLoad}
          className="mt-4 px-4 py-2 rounded-full text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary-hover transition-all cursor-pointer shadow-xs"
        >
          Retry Loading
        </button>
      </div>
    );
  }

  const { user, stats, heatmap, recentActivity } = profile.data;

  const tabs: { id: ProfileTab; label: string; icon: typeof ActivityIcon }[] = [
    { id: 'overview', label: 'Intelligence Radar', icon: ActivityIcon },
    {
      id: 'patterns',
      label: `Algorithmic Blueprints (${stats.completedPatternProblems}/${stats.totalPatternProblems})`,
      icon: Layers,
    },
    { id: 'cp', label: 'Competitive Handles & Tracks', icon: Globe },
    { id: 'settings', label: 'Contest Radar & Alerts', icon: Settings },
  ];

  return (
    <div className="space-y-7 pb-16">
      <div className="pt-1 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-foreground leading-[1.08]">
            Profile & <span className="text-emerald-600 dark:text-emerald-400">Mastery</span>
          </h1>

          <p className="text-xs sm:text-sm text-muted-foreground max-w-xl font-normal leading-relaxed">
            Your personal interview intelligence hub: track algorithmic blueprint fluency, 365-day practice velocity, and competitive handles.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Link href="/dsa">
            <button className="px-4 py-2 rounded-full text-xs font-bold bg-primary text-primary-foreground hover:bg-primary-hover shadow-xs transition-all active:scale-95 cursor-pointer flex items-center gap-1.5">
              <span>Drill DSA Patterns</span>
              <ArrowRight className="size-3.5" />
            </button>
          </Link>
          <a href="/api/export" download>
            <button
              type="button"
              className="px-3.5 py-2 rounded-full text-xs font-semibold bg-surface-sunken dark:bg-white/[0.04] hover:bg-surface-sunken/80 text-muted-foreground hover:text-foreground transition-all cursor-pointer flex items-center gap-1.5 shadow-2xs"
              title="Download full candidate report JSON"
            >
              <Download className="size-3.5" />
              <span className="hidden sm:inline">Export</span>
            </button>
          </a>
        </div>
      </div>

      <ProfileHeroCard
        user={user}
        stats={stats}
        imgError={profile.imgError}
        onImageError={() => profile.setImgError(true)}
        onStartEdit={profile.handleStartEdit}
        onSignOut={profile.handleSignOut}
      />

      <div className="p-1.5 rounded-2xl bg-surface-sunken/80 dark:bg-card/50 shadow-e1 flex items-center gap-1.5 overflow-x-auto">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={cn(
              'inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer',
              activeTab === id
                ? 'bg-card dark:bg-card/80 text-foreground font-bold shadow-e1'
                : 'text-muted-foreground hover:text-foreground hover:bg-card/30'
            )}
          >
            <Icon className="size-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <ProfileOverviewTab stats={stats} heatmap={heatmap} recentActivity={recentActivity} />
      )}
      {activeTab === 'patterns' && <ProfilePatternsTab patterns={stats.patternBreakdown} />}
      {activeTab === 'cp' && <ProfileCpTab stats={stats} />}
      {activeTab === 'settings' && <ProfileSettingsTab />}

      {profile.isEditing && (
        <EditProfileModal
          user={user}
          form={profile.editForm}
          errorMessage={profile.errorMessage}
          isSaving={profile.isSaving}
          onChangeField={profile.setEditField}
          onClose={profile.handleCloseEdit}
          onSubmit={profile.handleSaveProfile}
        />
      )}
    </div>
  );
}
