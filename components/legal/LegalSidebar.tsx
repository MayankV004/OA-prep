'use client';

import Link from 'next/link';
import { ChevronRight, ShieldCheck } from 'lucide-react';
import type { LegalDocKind, LegalSectionMeta } from './legal-sections';

interface LegalSidebarProps {
  activeDoc: LegalDocKind;
  activeSection: string;
  sections: LegalSectionMeta[];
}

export function LegalSidebar({ activeDoc, activeSection, sections }: LegalSidebarProps) {
  return (
    <aside className="hidden lg:block sticky top-28 space-y-3">
      <div className="p-4 rounded-2xl bg-card/60 dark:bg-[#0E131F]/60 border border-border/70 backdrop-blur-xl space-y-1">
        <div className="px-3 py-2 text-2xs font-mono font-bold uppercase tracking-wider text-muted-foreground">
          {activeDoc === 'privacy' ? 'Privacy Sections' : 'Terms Sections'}
        </div>
        <nav className="space-y-0.5">
          {sections.map((sec) => {
            const Icon = sec.icon;
            const isActive = activeSection === sec.id;
            return (
              <a
                key={sec.id}
                href={`#${sec.id}`}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-semibold border border-emerald-500/30'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/50 border border-transparent'
                }`}
              >
                <Icon
                  className={`size-3.5 shrink-0 ${
                    isActive ? 'text-emerald-500' : 'text-muted-foreground'
                  }`}
                />
                <span className="truncate">{sec.label}</span>
              </a>
            );
          })}
        </nav>
      </div>

      <div className="p-4 rounded-2xl bg-emerald-500/5 border border-emerald-500/20 text-xs space-y-2">
        <div className="font-semibold text-foreground flex items-center gap-1.5">
          <ShieldCheck className="size-3.5 text-emerald-500" />
          <span>{activeDoc === 'privacy' ? 'Data Privacy Pledge' : 'Fair Play Promise'}</span>
        </div>
        <p className="text-muted-foreground text-[11px] leading-relaxed">
          {activeDoc === 'privacy'
            ? 'We never monetize your code submissions, sell candidate lists to third parties, or run invasive ad trackers.'
            : 'BigO is built to legitimately boost your engineering skills. Honor code enforcement protects honest candidate scorecards.'}
        </p>
        <Link
          href={activeDoc === 'privacy' ? '/contact' : '/oa'}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
        >
          {activeDoc === 'privacy' ? 'Contact Privacy Desk' : 'View OA Library'}{' '}
          <ChevronRight className="size-3" />
        </Link>
      </div>
    </aside>
  );
}
