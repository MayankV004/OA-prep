'use client';

import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, Clock, FileText, Shield } from 'lucide-react';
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

interface LegalDocumentViewerProps {
  initialDoc?: LegalDocKind;
}

export function LegalDocumentViewer({ initialDoc = 'privacy' }: LegalDocumentViewerProps) {
  const { activeDoc, activeSection, currentSections, handleDocSwitch } =
    useLegalDocument(initialDoc);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col selection:bg-emerald-500/20 selection:text-emerald-400">
      <Navbar />

      <div className="pointer-events-none fixed inset-x-0 top-0 h-96 bg-gradient-to-b from-emerald-500/[0.07] via-emerald-500/[0.02] to-transparent blur-3xl z-0" />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 sm:pt-32 pb-20 relative z-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-8 border-b border-border/60">
          <Link
            href="/"
            className="group inline-flex items-center gap-2 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors w-fit"
          >
            <ArrowLeft className="size-3.5 group-hover:-translate-x-0.5 transition-transform" />
            <span>Back to Home</span>
          </Link>

          <div className="inline-flex p-1 rounded-full bg-muted/70 dark:bg-white/[0.05] border border-border/80 dark:border-white/10 relative items-center self-start sm:self-auto shadow-inner">
            <button
              type="button"
              onClick={() => handleDocSwitch('privacy')}
              className={`relative z-10 inline-flex items-center gap-1.5 px-4 sm:px-5 py-1.5 rounded-full text-xs font-semibold transition-colors duration-200 cursor-pointer select-none outline-none ${
                activeDoc === 'privacy'
                  ? 'text-black'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {activeDoc === 'privacy' && (
                <motion.div
                  layoutId="legal-active-pill"
                  transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                  className="absolute inset-0 rounded-full bg-emerald-400 shadow-sm -z-10"
                />
              )}
              <Shield className="size-3.5" />
              <span>Privacy Policy</span>
            </button>

            <button
              type="button"
              onClick={() => handleDocSwitch('terms')}
              className={`relative z-10 inline-flex items-center gap-1.5 px-4 sm:px-5 py-1.5 rounded-full text-xs font-semibold transition-colors duration-200 cursor-pointer select-none outline-none ${
                activeDoc === 'terms'
                  ? 'text-black'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {activeDoc === 'terms' && (
                <motion.div
                  layoutId="legal-active-pill"
                  transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                  className="absolute inset-0 rounded-full bg-emerald-400 shadow-sm -z-10"
                />
              )}
              <FileText className="size-3.5" />
              <span>Terms of Service</span>
            </button>
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeDoc + '-header'}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="py-10 sm:py-12 space-y-4 max-w-3xl"
          >
            {activeDoc === 'privacy' ? (
              <>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-medium">
                  <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span>Data Protection & Privacy Architecture</span>
                </div>

                <h1 className="text-4xl sm:text-5xl font-display font-black tracking-tight text-foreground">
                  Privacy Policy
                </h1>

                <p className="text-base sm:text-lg text-muted-foreground leading-relaxed font-normal">
                  At BigO, we believe your interview preparation data, algorithmic practice, and written code belong solely to you. We do not sell your personal data or run intrusive third-party advertising trackers.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-muted/60 border border-border/60 font-mono">
                    <Clock className="size-3.5 text-emerald-500" />
                    Last updated: {PRIVACY_LAST_UPDATED}
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-muted/60 border border-border/60 font-mono">
                    Version: 2.4 Enterprise
                  </span>
                </div>
              </>
            ) : (
              <>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-medium">
                  <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span>Candidate Agreement & Terms of Service</span>
                </div>

                <h1 className="text-4xl sm:text-5xl font-display font-black tracking-tight text-foreground">
                  Terms and Conditions
                </h1>

                <p className="text-base sm:text-lg text-muted-foreground leading-relaxed font-normal">
                  Welcome to BigO. These Terms and Conditions govern your access to and use of our assessment simulations, algorithmic curriculum, code execution sandboxes, and learning tools.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-muted/60 border border-border/60 font-mono">
                    <Clock className="size-3.5 text-emerald-500" />
                    Last updated: {TERMS_LAST_UPDATED}
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-muted/60 border border-border/60 font-mono">
                    Contract Version: 2.4
                  </span>
                </div>
              </>
            )}
          </motion.div>
        </AnimatePresence>

        <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-10 items-start">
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
