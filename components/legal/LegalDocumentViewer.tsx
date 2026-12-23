'use client';

import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft } from 'lucide-react';
import { Navbar } from '@/components/ui/navbar';
import { Footer } from '@/components/shell/Footer';
import {
  PRIVACY_LAST_UPDATED,
  TERMS_LAST_UPDATED,
  type LegalDocKind,
} from './legal-sections';
import { useLegalDocument } from './useLegalDocument';
import { LegalSidebar } from './LegalSidebar';
import { PrivacyPolicyContent } from './PrivacyPolicyContent';
import { TermsOfServiceContent } from './TermsOfServiceContent';
import { cn } from '@/lib/utils';

interface LegalDocumentViewerProps {
  initialDoc?: LegalDocKind;
}

export function LegalDocumentViewer({ initialDoc = 'privacy' }: LegalDocumentViewerProps) {
  const { activeDoc, activeSection, currentSections, handleDocSwitch } =
    useLegalDocument(initialDoc);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col selection:bg-emerald-500/20 selection:text-emerald-400">
      <Navbar />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 sm:pt-28 pb-20">
        {/* Top bar: back link + flat hairline tab switcher */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border">
          <Link
            href="/"
            className="group inline-flex items-center gap-2 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors pb-4 w-fit"
          >
            <ArrowLeft className="size-3.5 group-hover:-translate-x-0.5 transition-transform" />
            <span>Back to Home</span>
          </Link>

          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => handleDocSwitch('privacy')}
              className={cn(
                'relative pb-4 text-sm font-medium transition-colors cursor-pointer outline-none',
                activeDoc === 'privacy'
                  ? 'text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <span>Privacy Policy</span>
              {activeDoc === 'privacy' && (
                <motion.span
                  layoutId="legal-active-rule"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  className="absolute bottom-0 inset-x-0 h-[2px] bg-emerald-500"
                />
              )}
            </button>

            <button
              type="button"
              onClick={() => handleDocSwitch('terms')}
              className={cn(
                'relative pb-4 text-sm font-medium transition-colors cursor-pointer outline-none',
                activeDoc === 'terms'
                  ? 'text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <span>Terms of Service</span>
              {activeDoc === 'terms' && (
                <motion.span
                  layoutId="legal-active-rule"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  className="absolute bottom-0 inset-x-0 h-[2px] bg-emerald-500"
                />
              )}
            </button>
          </div>
        </div>

        {/* Clean editorial document header */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeDoc + '-header'}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="py-10 sm:py-14 border-b border-border/70 grid grid-cols-1 lg:grid-cols-12 gap-6 items-end"
          >
            <div className="lg:col-span-8 space-y-3">
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-display font-bold tracking-[-0.035em] leading-[1.04] text-foreground">
                {activeDoc === 'privacy' ? 'Privacy Policy' : 'Terms and Conditions'}
              </h1>
              <p className="text-base sm:text-lg text-muted-foreground leading-relaxed max-w-[58ch]">
                {activeDoc === 'privacy'
                  ? 'Your prep data, progress, and code belong to you. We never sell personal data or run third-party ad trackers.'
                  : 'The agreement governing access to BigO assessments, curriculum, code runners, and study tools.'}
              </p>
            </div>

            <div className="lg:col-span-4 lg:text-right text-xs font-mono text-muted-foreground space-y-1">
              <p>
                Last updated:{' '}
                <span className="text-foreground">
                  {activeDoc === 'privacy' ? PRIVACY_LAST_UPDATED : TERMS_LAST_UPDATED}
                </span>
              </p>
              <p>Version 2.4</p>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Body: minimal sticky rail + document content */}
        <div className="pt-10 sm:pt-12 grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-10 lg:gap-16 items-start">
          <LegalSidebar
            activeDoc={activeDoc}
            activeSection={activeSection}
            sections={currentSections}
          />

          <div className="min-w-0">
            <AnimatePresence mode="wait">
              {activeDoc === 'privacy' ? <PrivacyPolicyContent /> : <TermsOfServiceContent />}
            </AnimatePresence>
          </div>
        </div>
      </main>

      <Footer variant="public" />
    </div>
  );
}
