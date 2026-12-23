'use client';

import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import type { LegalDocKind, LegalSectionMeta } from './legal-sections';
import { cn } from '@/lib/utils';

interface LegalSidebarProps {
  activeDoc: LegalDocKind;
  activeSection: string;
  sections: LegalSectionMeta[];
}

export function LegalSidebar({ activeDoc, activeSection, sections }: LegalSidebarProps) {
  return (
    <aside className="hidden lg:block sticky top-24 space-y-8">
      <div className="space-y-3">
        <div className="text-xs font-mono font-semibold text-muted-foreground">
          {activeDoc === 'privacy' ? 'Privacy Sections' : 'Terms Sections'}
        </div>
        <nav className="border-l border-border space-y-0.5">
          {sections.map((sec) => {
            const isActive = activeSection === sec.id;
            return (
              <a
                key={sec.id}
                href={`#${sec.id}`}
                className={cn(
                  '-ml-px block pl-4 py-1.5 text-xs transition-colors border-l-2 truncate',
                  isActive
                    ? 'border-emerald-500 text-foreground font-semibold'
                    : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'
                )}
              >
                {sec.label}
              </a>
            );
          })}
        </nav>
      </div>

      <div className="pt-6 border-t border-border/70 text-xs space-y-2">
        <p className="font-semibold text-foreground">
          {activeDoc === 'privacy' ? 'Data pledge' : 'Fair play'}
        </p>
        <p className="text-muted-foreground leading-relaxed">
          {activeDoc === 'privacy'
            ? 'No ad trackers, no data sales, and no monetizing your code submissions.'
            : 'Honor-code enforcement keeps practice scorecards trustworthy for everyone.'}
        </p>
        <Link
          href={activeDoc === 'privacy' ? '/contact' : '/oa'}
          className="group inline-flex items-center gap-1 pt-1 font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
        >
          <span>{activeDoc === 'privacy' ? 'Contact support' : 'Browse mock OAs'}</span>
          <ArrowUpRight className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </Link>
      </div>
    </aside>
  );
}
