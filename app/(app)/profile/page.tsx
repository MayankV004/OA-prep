'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { useProfile } from './_hooks/useProfile';
import { ProfileHeroCard } from './_components/ProfileHeroCard';
import { ProfileOverviewTab } from './_components/ProfileOverviewTab';
import { ProfileCpTab } from './_components/ProfileCpTab';
import { ProfileSettingsTab } from './_components/ProfileSettingsTab';
import { EditProfileModal } from './_components/EditProfileModal';

type ProfileTab = 'overview' | 'cp' | 'settings';

export default function ProfilePage() {
  const [activeTab, setActiveTab] = useState<ProfileTab>('overview');
  const profile = useProfile();

  if (profile.isLoading) {
    return (
      <div className="w-full pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-[320px_minmax(0,1fr)] xl:grid-cols-[352px_minmax(0,1fr)] border-t border-border">
          <div className="py-8 lg:pr-8 lg:border-r border-b lg:border-b-0 border-border space-y-6">
            <Skeleton className="h-3.5 w-36 rounded" />
            <div className="flex items-center gap-4">
              <Skeleton className="size-20 rounded-full shrink-0" />
              <div className="space-y-2 flex-1">
                <Skeleton className="h-6 w-36 rounded" />
                <Skeleton className="h-3.5 w-44 rounded" />
              </div>
            </div>
            <Skeleton className="h-12 w-full rounded" />
            <Skeleton className="h-28 w-full rounded" />
            <Skeleton className="h-24 w-full rounded" />
          </div>
          <div className="py-8 lg:pl-10 space-y-6">
            <Skeleton className="h-9 w-72 rounded" />
            <Skeleton className="h-10 w-full rounded" />
            <Skeleton className="h-64 w-full rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (profile.error || !profile.data) {
    return (
      <div className="w-full min-h-[50vh] flex flex-col items-center justify-center border border-border rounded-xl bg-card p-12 text-center">
        <span className="font-mono text-[11px] uppercase tracking-widest text-destructive mb-2">
          Error · Profile Sync
        </span>
        <h2 className="text-xl font-bold font-display tracking-tight text-foreground">
          Failed to load candidate dossier
        </h2>
        <p className="mt-1.5 text-xs text-muted-foreground font-mono max-w-md">
          Please check your connection and try refreshing the page.
        </p>
        <button
          type="button"
          onClick={profile.retryLoad}
          className="mt-5 px-4 py-2 rounded-md text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-500 transition-colors cursor-pointer"
        >
          Retry Loading
        </button>
      </div>
    );
  }

  const { user, stats, recentActivity } = profile.data;

  const tabs: { id: ProfileTab; label: string }[] = [
    { id: 'overview', label: 'Intelligence Radar' },
    { id: 'cp', label: 'Competitive Handles & Tracks' },
    { id: 'settings', label: 'Contest Radar & Alerts' },
  ];

  return (
    <div className="w-full pb-20">
      <div className="grid grid-cols-1 lg:grid-cols-[316px_minmax(0,1fr)] xl:grid-cols-[348px_minmax(0,1fr)] items-start border-t border-border">
        {/* Persistent Left Dossier Spine */}
        <ProfileHeroCard
          user={user}
          stats={stats}
          imgError={profile.imgError}
          onImageError={() => profile.setImgError(true)}
          onStartEdit={profile.handleStartEdit}
          onSignOut={profile.handleSignOut}
        />

        {/* Right Full-Width Workspace */}
        <main className="min-w-0 py-6 lg:py-8 lg:pl-9 xl:pl-12 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] leading-[1.06] text-foreground">
              Profile &amp; <span className="text-emerald-600 dark:text-emerald-400">Mastery</span>
            </h1>

            <div className="flex items-center gap-2 shrink-0">
              <Link
                href="/dsa"
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-md text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition-colors"
              >
                <span>Drill DSA Patterns</span>
                <ArrowUpRight className="size-3.5" />
              </Link>
            </div>
          </div>

          {/* Hairline Gliding Underline Tab Rail */}
          <nav
            aria-label="Profile sections"
            className="flex items-center gap-6 overflow-x-auto border-b border-border no-scrollbar"
          >
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'relative pb-3 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer shrink-0',
                    isActive
                      ? 'text-foreground font-semibold'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  <span>{tab.label}</span>
                  {isActive && (
                    <motion.span
                      layoutId="profile-active-tab"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute inset-x-0 -bottom-px h-[2px] bg-emerald-500"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Active Workspace Pane */}
          <div className="min-w-0">
            {activeTab === 'overview' && (
              <ProfileOverviewTab stats={stats} recentActivity={recentActivity} />
            )}
            {activeTab === 'cp' && <ProfileCpTab stats={stats} />}
            {activeTab === 'settings' && <ProfileSettingsTab />}
          </div>
        </main>
      </div>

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
