'use client';

import Image from 'next/image';
import { Check, Globe, Loader2, X } from 'lucide-react';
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

const inputClassName =
  'w-full h-9 px-3 text-xs bg-surface-sunken/40 border border-border rounded-md text-foreground placeholder:text-muted-foreground/65 focus:outline-none focus:border-emerald-500/70 transition-colors';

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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-profile-heading"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[90vh] flex flex-col bg-card border border-border rounded-xl shadow-e4 overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-border shrink-0">
          <div className="space-y-0.5">
            <h3
              id="edit-profile-heading"
              className="font-display text-base font-bold tracking-tight text-foreground"
            >
              Edit Candidate Profile
            </h3>
            <p className="text-xs text-muted-foreground">
              Update your headline, institution, avatar, and public links.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="size-8 rounded-md border border-border hover:bg-surface-sunken text-muted-foreground hover:text-foreground flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto">
          <form onSubmit={onSubmit} className="space-y-5">
            {errorMessage && (
              <div className="p-3 rounded-md border border-destructive/40 bg-destructive/10 text-destructive text-xs font-mono">
                {errorMessage}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground block">
                  Full Name
                </label>
                <input
                  value={form.name}
                  onChange={(e) => onChangeField('name', e.target.value)}
                  placeholder="e.g. Mayank V"
                  required
                  className={inputClassName}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground block">
                  Phone Number
                </label>
                <input
                  value={form.phone}
                  onChange={(e) => onChangeField('phone', e.target.value)}
                  placeholder="e.g. +919876543210"
                  inputMode="tel"
                  className={inputClassName}
                />
                <p className="text-[10px] font-mono text-muted-foreground">
                  Used for Cashfree checkout and recurring payment verification.
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground flex justify-between">
                <span>Bio / Headline</span>
                <span className="tabular-nums">{form.bio.length}/300</span>
              </label>
              <textarea
                value={form.bio}
                onChange={(e) => onChangeField('bio', e.target.value)}
                placeholder="e.g. Aspiring Software Engineer | Problem Solver | CP enthusiast"
                maxLength={300}
                rows={2}
                className="w-full p-3 rounded-md bg-surface-sunken/40 border border-border text-xs text-foreground placeholder:text-muted-foreground/65 focus:outline-none focus:border-emerald-500/70 resize-none transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground block">
                College / University
              </label>
              <input
                value={form.college}
                onChange={(e) => onChangeField('college', e.target.value)}
                placeholder="e.g. Indian Institute of Technology Bombay"
                className={inputClassName}
              />
            </div>

            <div className="space-y-2.5 pt-2 border-t border-border">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                  Avatar Option
                </span>
                <span className="text-[10px] font-mono text-muted-foreground">
                  Initials or synced Google photo
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => onChangeField('image', '')}
                  className={cn(
                    'flex items-center gap-3 p-3 rounded-md border transition-colors text-left cursor-pointer',
                    !form.image
                      ? 'border-emerald-500/60 bg-emerald-500/10'
                      : 'border-border bg-surface-sunken/30 hover:bg-surface-sunken/60'
                  )}
                >
                  <div className="grid size-9 place-items-center rounded-full bg-emerald-600 text-xs font-mono font-bold text-white shrink-0">
                    {initialsOf(form.name || user.name, user.email)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-foreground">Name Initials</p>
                    <p className="text-[10px] text-muted-foreground">Monogram badge</p>
                  </div>
                  {!form.image && <Check className="size-4 text-emerald-500 shrink-0" />}
                </button>

                {user.image && isGoogleAccountImage(user.image) && (
                  <button
                    type="button"
                    onClick={() => onChangeField('image', user.image || '')}
                    className={cn(
                      'flex items-center gap-3 p-3 rounded-md border transition-colors text-left cursor-pointer',
                      form.image === user.image
                        ? 'border-emerald-500/60 bg-emerald-500/10'
                        : 'border-border bg-surface-sunken/30 hover:bg-surface-sunken/60'
                    )}
                  >
                    <Image
                      src={user.image}
                      alt="Google Account"
                      width={36}
                      height={36}
                      referrerPolicy="no-referrer"
                      className="size-9 rounded-full object-cover shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-foreground">Google Account</p>
                      <p className="text-[10px] text-muted-foreground">Synced photo</p>
                    </div>
                    {form.image === user.image && (
                      <Check className="size-4 text-emerald-500 shrink-0" />
                    )}
                  </button>
                )}
              </div>

              <div className="space-y-1 pt-1">
                <label className="text-[10px] font-mono text-muted-foreground block">
                  Google Photo URL (Optional — googleusercontent.com only)
                </label>
                <input
                  value={form.image}
                  onChange={(e) => onChangeField('image', e.target.value)}
                  placeholder="https://lh3.googleusercontent.com/..."
                  className={cn(inputClassName, 'font-mono text-[11px]')}
                />
              </div>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-border">
              <span className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground block">
                Public Links &amp; Profiles
              </span>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1">
                  <label className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                    <GithubIcon className="size-3" /> GitHub
                  </label>
                  <input
                    value={form.github}
                    onChange={(e) => onChangeField('github', e.target.value)}
                    placeholder="username or URL"
                    className={inputClassName}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                    <LinkedinIcon className="size-3" /> LinkedIn
                  </label>
                  <input
                    value={form.linkedin}
                    onChange={(e) => onChangeField('linkedin', e.target.value)}
                    placeholder="in/username or URL"
                    className={inputClassName}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                    <Globe className="size-3" /> Portfolio
                  </label>
                  <input
                    value={form.portfolio}
                    onChange={(e) => onChangeField('portfolio', e.target.value)}
                    placeholder="https://yourportfolio.dev"
                    className={inputClassName}
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-border">
              <button
                type="button"
                onClick={onClose}
                className="h-9 px-4 rounded-md border border-border text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-surface-sunken/50 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="h-9 px-4 rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                {isSaving ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Check className="size-3.5" />
                )}
                <span>Save Profile</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
