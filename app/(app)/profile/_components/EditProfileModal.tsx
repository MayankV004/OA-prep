'use client';

import Image from 'next/image';
import { Check, Globe, Loader2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import {
  initialsOf,
  isGoogleAccountImage,
  type ProfileEditForm,
  type ProfileUser,
} from '../_types';
import { GithubIcon, LinkedinIcon } from './ProfileSocialIcons';

interface EditProfileModalProps {
  user: ProfileUser;
  form: ProfileEditForm;
  errorMessage: string | null;
  isSaving: boolean;
  onChangeField: (field: keyof ProfileEditForm, value: string) => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function EditProfileModal({
  user,
  form,
  errorMessage,
  isSaving,
  onChangeField,
  onClose,
  onSubmit,
}: EditProfileModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 dark:bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div
        className={cn(
          'w-full max-w-2xl relative max-h-[90vh] flex flex-col',
          'bg-card dark:bg-card/95 shadow-e4',
          'rounded-[28px] sm:rounded-3xl'
        )}
      >
        <div className="flex items-center justify-between p-5 sm:p-6 bg-surface-sunken/50 dark:bg-white/[0.02] shrink-0 rounded-t-[28px] sm:rounded-t-3xl">
          <div>
            <h3 className="font-display text-base font-bold text-foreground">
              Edit Candidate Profile
            </h3>
            <p className="text-xs text-muted-foreground font-normal">
              Update your candidate headline, university affiliation, avatar, and public links.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="size-8 rounded-full bg-surface-sunken dark:bg-white/[0.06] hover:bg-surface-sunken/80 text-muted-foreground hover:text-foreground flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto">
          <form onSubmit={onSubmit} className="space-y-4">
            {errorMessage && (
              <div className="p-3 rounded-2xl bg-destructive/10 text-destructive text-xs font-medium">
                {errorMessage}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">Full Name</label>
              <Input
                value={form.name}
                onChange={(e) => onChangeField('name', e.target.value)}
                placeholder="e.g. Mayank V"
                required
                className="bg-surface-sunken dark:bg-white/[0.04] text-xs rounded-xl focus:ring-2 focus:ring-primary/20 border-0"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">Phone Number</label>
              <Input
                value={form.phone}
                onChange={(e) => onChangeField('phone', e.target.value)}
                placeholder="e.g. +919876543210"
                inputMode="tel"
                className="bg-surface-sunken dark:bg-white/[0.04] text-xs rounded-xl focus:ring-2 focus:ring-primary/20 border-0"
              />
              <p className="text-[10px] text-muted-foreground">
                Required for Cashfree checkout and recurring payment authorisation.
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground flex justify-between">
                <span>Bio / Headline</span>
                <span className="text-[10px] text-muted-foreground font-mono">
                  {form.bio.length}/300
                </span>
              </label>
              <textarea
                value={form.bio}
                onChange={(e) => onChangeField('bio', e.target.value)}
                placeholder="e.g. Aspiring Software Engineer | Problem Solver | CP enthusiast"
                maxLength={300}
                rows={2}
                className="w-full p-2.5 rounded-xl bg-surface-sunken dark:bg-white/[0.04] text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none font-sans"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">College / University</label>
              <Input
                value={form.college}
                onChange={(e) => onChangeField('college', e.target.value)}
                placeholder="e.g. Indian Institute of Technology Bombay"
                className="bg-surface-sunken dark:bg-white/[0.04] text-xs rounded-xl focus:ring-2 focus:ring-primary/20 border-0"
              />
            </div>

            <div className="space-y-2.5">
              <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                <span>Avatar Option</span>
                <span className="text-[10px] text-muted-foreground">
                  Initials badge or synced Google photo
                </span>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => onChangeField('image', '')}
                  className={cn(
                    'flex items-center gap-3 p-3 rounded-2xl transition-all text-left cursor-pointer',
                    !form.image
                      ? 'bg-primary/10 ring-2 ring-primary/30'
                      : 'bg-surface-sunken dark:bg-white/[0.04] hover:bg-surface-sunken/80'
                  )}
                >
                  <div className="grid size-10 place-items-center rounded-full bg-emerald-600 text-xs font-mono font-bold text-white shrink-0 shadow-xs">
                    {initialsOf(form.name || user.name, user.email)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-foreground">Name Initials</p>
                    <p className="text-[10px] text-muted-foreground">Clean typography badge</p>
                  </div>
                  {!form.image && <Check className="size-4 text-primary shrink-0" />}
                </button>

                {user.image && isGoogleAccountImage(user.image) ? (
                  <button
                    type="button"
                    onClick={() => onChangeField('image', user.image || '')}
                    className={cn(
                      'flex items-center gap-3 p-3 rounded-2xl transition-all text-left cursor-pointer',
                      form.image === user.image
                        ? 'bg-primary/10 ring-2 ring-primary/30'
                        : 'bg-surface-sunken dark:bg-white/[0.04] hover:bg-surface-sunken/80'
                    )}
                  >
                    <Image
                      src={user.image}
                      alt="Google Account"
                      width={40}
                      height={40}
                      referrerPolicy="no-referrer"
                      className="size-10 rounded-full object-cover shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-foreground">Google Account</p>
                      <p className="text-[10px] text-muted-foreground">Synced profile picture</p>
                    </div>
                    {form.image === user.image && <Check className="size-4 text-primary shrink-0" />}
                  </button>
                ) : null}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Google Photo URL (Optional)
              </label>
              <Input
                value={form.image}
                onChange={(e) => onChangeField('image', e.target.value)}
                placeholder="https://lh3.googleusercontent.com/..."
                className="bg-surface-sunken dark:bg-white/[0.04] text-xs rounded-xl focus:ring-2 focus:ring-primary/20 font-mono text-[11px] border-0"
              />
              <p className="text-[10px] text-muted-foreground">
                Only Google account photos (e.g. googleusercontent.com) are accepted, or leave blank for initials.
              </p>
            </div>

            <div className="space-y-3 pt-2">
              <span className="text-xs font-bold text-foreground block">
                Public Links & Profiles
              </span>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1">
                  <label className="text-2xs font-semibold text-muted-foreground flex items-center gap-1">
                    <GithubIcon className="size-3 text-muted-foreground" /> GitHub
                  </label>
                  <Input
                    value={form.github}
                    onChange={(e) => onChangeField('github', e.target.value)}
                    placeholder="username or URL"
                    className="bg-surface-sunken dark:bg-white/[0.04] text-xs rounded-xl h-8 focus:ring-2 focus:ring-primary/20 border-0"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-2xs font-semibold text-muted-foreground flex items-center gap-1">
                    <LinkedinIcon className="size-3 text-blue-500" /> LinkedIn
                  </label>
                  <Input
                    value={form.linkedin}
                    onChange={(e) => onChangeField('linkedin', e.target.value)}
                    placeholder="in/username or URL"
                    className="bg-surface-sunken dark:bg-white/[0.04] text-xs rounded-xl h-8 focus:ring-2 focus:ring-primary/20 border-0"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-2xs font-semibold text-muted-foreground flex items-center gap-1">
                    <Globe className="size-3 text-emerald-500" /> Portfolio
                  </label>
                  <Input
                    value={form.portfolio}
                    onChange={(e) => onChangeField('portfolio', e.target.value)}
                    placeholder="https://yourportfolio.dev"
                    className="bg-surface-sunken dark:bg-white/[0.04] text-xs rounded-xl h-8 focus:ring-2 focus:ring-primary/20 border-0"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onClose}
                className="text-xs rounded-full cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isSaving}
                className="gap-1.5 bg-primary hover:bg-primary-hover text-primary-foreground font-semibold text-xs rounded-full shadow-xs cursor-pointer"
              >
                {isSaving ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Check className="size-3.5" />
                )}
                Save Profile
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
