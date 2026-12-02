'use client';

import Link from 'next/link';
import { motion } from 'motion/react';
import {
  AlertCircle,
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Clock,
  Cpu,
  ExternalLink,
  Mail,
  Scale,
  Shield,
  ShieldCheck,
  Terminal,
  UserCheck,
} from 'lucide-react';

export function TermsOfServiceContent() {
  return (
    <motion.div
      key="terms-body"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.22, ease: 'easeOut' }}
      className="space-y-8"
    >
      <section id="summary" className="scroll-mt-28 space-y-4">
        <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-emerald-500/10 via-card/70 to-card/40 border border-emerald-500/20 backdrop-blur-xl shadow-xs space-y-5">
          <div className="flex items-center gap-3">
            <div className="size-9 rounded-xl bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="size-5" />
            </div>
            <div>
              <h2 className="text-lg font-display font-bold text-foreground">
                Terms at a Glance (TL;DR)
              </h2>
              <p className="text-xs text-muted-foreground">
                Key principles governing your use of the BigO platform
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="p-3.5 rounded-2xl bg-background/80 dark:bg-black/30 border border-border/70 space-y-1">
              <div className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-emerald-500" />
                Individual Learning License
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Your account grants personal access to practice 90+ algorithmic patterns and test simulations. Reselling or bulk scraping content is strictly prohibited.
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-background/80 dark:bg-black/30 border border-border/70 space-y-1">
              <div className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-emerald-500" />
                Assessment Room Honor Code
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Candidates must complete diagnostic assessments without unauthorized external scripting or proctoring evasion techniques.
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-background/80 dark:bg-black/30 border border-border/70 space-y-1">
              <div className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-emerald-500" />
                Fair Sandbox Compute
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Code execution sandboxes are provided for legitimate algorithm testing. Infinite forks, crypto-mining, or DoS payloads trigger instant IP bans.
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-background/80 dark:bg-black/30 border border-border/70 space-y-1">
              <div className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-emerald-500" />
                Your Code Stays Yours
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                You retain full intellectual property ownership of all custom algorithm code, comments, and notes written within our editor.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section id="acceptance" className="scroll-mt-28 p-6 sm:p-8 rounded-3xl bg-card/60 dark:bg-[#0C101A]/60 border border-border/70 backdrop-blur-xl space-y-4">
        <div className="flex items-center gap-3 border-b border-border/50 pb-4">
          <div className="size-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
            <UserCheck className="size-4" />
          </div>
          <h2 className="text-xl font-display font-bold text-foreground">
            1. Acceptance of Terms & Eligibility
          </h2>
        </div>

        <div className="space-y-3 text-xs sm:text-sm text-muted-foreground leading-relaxed">
          <p>
            By creating an account, browsing our website, or launching an assessment in our sandbox environment, you legally agree to be bound by these Terms and our Privacy Policy.
          </p>
          <div className="p-4 rounded-2xl bg-muted/30 border border-border/60 space-y-1">
            <h3 className="text-sm font-semibold text-foreground">
              Age & Competency Requirements
            </h3>
            <p className="text-xs text-muted-foreground">
              You must be at least 13 years of age (or the minimum legal age for digital service consent in your jurisdiction). If you are accessing BigO on behalf of a university or enterprise recruitment partner, you confirm you possess the authority to bind that entity to these Terms.
            </p>
          </div>
        </div>
      </section>

      <section id="accounts" className="scroll-mt-28 p-6 sm:p-8 rounded-3xl bg-card/60 dark:bg-[#0C101A]/60 border border-border/70 backdrop-blur-xl space-y-4">
        <div className="flex items-center gap-3 border-b border-border/50 pb-4">
          <div className="size-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
            <ShieldCheck className="size-4" />
          </div>
          <h2 className="text-xl font-display font-bold text-foreground">
            2. Candidate Accounts & Credential Security
          </h2>
        </div>

        <ul className="space-y-2.5 text-xs sm:text-sm text-muted-foreground">
          <li className="flex items-start gap-2.5">
            <CheckCircle2 className="size-4 text-emerald-500 shrink-0 mt-0.5" />
            <span>
              <strong>Accurate Registration:</strong> You agree to provide current and authentic contact details. Impersonating other candidates or recruiters violates our service terms.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <CheckCircle2 className="size-4 text-emerald-500 shrink-0 mt-0.5" />
            <span>
              <strong>Account Confidentiality:</strong> You are solely responsible for maintaining the confidentiality of your session cookies and authentication credentials. Sharing logins across candidate pools is prohibited.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <CheckCircle2 className="size-4 text-emerald-500 shrink-0 mt-0.5" />
            <span>
              <strong>Compromise Reporting:</strong> If you suspect unauthorized access to your account or verified email, you must notify BigO support immediately.
            </span>
          </li>
        </ul>
      </section>

      <section id="license" className="scroll-mt-28 p-6 sm:p-8 rounded-3xl bg-card/60 dark:bg-[#0C101A]/60 border border-border/70 backdrop-blur-xl space-y-4">
        <div className="flex items-center gap-3 border-b border-border/50 pb-4">
          <div className="size-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
            <BookOpen className="size-4" />
          </div>
          <h2 className="text-xl font-display font-bold text-foreground">
            3. Platform License & Curriculum Intellectual Property
          </h2>
        </div>

        <div className="space-y-3 text-xs sm:text-sm text-muted-foreground leading-relaxed">
          <p>
            All software code, visual styling, algorithmic taxonomy, pattern breakdowns, proctoring architectures, test harnesses, and documentation on BigO are proprietary property of BigO.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="p-4 rounded-2xl bg-muted/30 border border-border/60 space-y-1">
              <span className="text-xs font-semibold text-foreground">What You Can Do</span>
              <p className="text-xs text-muted-foreground">
                Access, solve, test, and reference curricula for personal learning and technical placement preparation.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-muted/30 border border-border/60 space-y-1">
              <span className="text-xs font-semibold text-foreground">What Is Prohibited</span>
              <p className="text-xs text-muted-foreground">
                Automated scraping, bulk mirroring, commercial redistribution, or republishing proprietary problem explanations.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section id="assessments" className="scroll-mt-28 p-6 sm:p-8 rounded-3xl bg-card/60 dark:bg-[#0C101A]/60 border border-border/70 backdrop-blur-xl space-y-4">
        <div className="flex items-center gap-3 border-b border-border/50 pb-4">
          <div className="size-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
            <Terminal className="size-4" />
          </div>
          <h2 className="text-xl font-display font-bold text-foreground">
            4. Assessment Cockpit & Proctoring Rules
          </h2>
        </div>

        <p className="text-sm text-muted-foreground leading-relaxed">
          When entering an assessment room (`/oa/[slug]/test`), specific rules govern session integrity:
        </p>

        <div className="space-y-2.5 text-xs sm:text-sm text-muted-foreground">
          <div className="p-3.5 rounded-2xl bg-muted/30 border border-border/60 space-y-1">
            <span className="font-semibold text-foreground">A. Single-Session Locking</span>
            <p className="text-muted-foreground">
              Once launched, the timer runs continuously based on server timestamps. Browser overscroll gestures and history back actions are trapped to prevent accidental test departure.
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-muted/30 border border-border/60 space-y-1">
            <span className="font-semibold text-foreground">B. Forensic Audit Trail</span>
            <p className="text-muted-foreground">
              Tab blurs, window minimizes, and clipboard operations may be logged into your assessment report. Tampering with proctoring WebAssembly harnesses invalidates your submission scorecard.
            </p>
          </div>
        </div>
      </section>

      <section id="code-sandbox" className="scroll-mt-28 p-6 sm:p-8 rounded-3xl bg-card/60 dark:bg-[#0C101A]/60 border border-border/70 backdrop-blur-xl space-y-4">
        <div className="flex items-center gap-3 border-b border-border/50 pb-4">
          <div className="size-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
            <Cpu className="size-4" />
          </div>
          <h2 className="text-xl font-display font-bold text-foreground">
            5. Code Execution Sandbox & Fair Compute Policy
          </h2>
        </div>

        <p className="text-sm text-muted-foreground leading-relaxed">
          BigO provisions dedicated Linux sandbox runners (supporting C++20, Java, Python 3) for algorithmic verification:
        </p>

        <div className="p-4 rounded-2xl bg-emerald-500/5 border border-emerald-500/20 space-y-2 text-xs">
          <div className="font-semibold text-foreground flex items-center gap-2">
            <span className="size-2 rounded-full bg-emerald-500" />
            <span>Execution Limits per Run</span>
          </div>
          <ul className="list-disc pl-5 text-muted-foreground space-y-1">
            <li>Maximum CPU runtime: <strong>3,000 milliseconds</strong> (3 seconds)</li>
            <li>Maximum Memory cap: <strong>256 megabytes</strong> (cgroup isolated)</li>
            <li>Network socket access: <strong>Hard blocked</strong> (no external internet requests)</li>
            <li>Interactive rate limit: <strong>12 runs per minute</strong> per user</li>
          </ul>
        </div>
      </section>

      <section id="conduct" className="scroll-mt-28 p-6 sm:p-8 rounded-3xl bg-card/60 dark:bg-[#0C101A]/60 border border-border/70 backdrop-blur-xl space-y-4">
        <div className="flex items-center gap-3 border-b border-border/50 pb-4">
          <div className="size-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
            <AlertTriangle className="size-4" />
          </div>
          <h2 className="text-xl font-display font-bold text-foreground">
            6. Prohibited Activities & Abuse
          </h2>
        </div>

        <p className="text-sm text-muted-foreground leading-relaxed">
          You agree not to engage in any of the following activities:
        </p>

        <ul className="space-y-2 text-xs sm:text-sm text-muted-foreground">
          <li className="flex items-start gap-2.5">
            <AlertCircle className="size-4 text-rose-500 shrink-0 mt-0.5" />
            <span>
              Injecting memory fork-bombs, root exploits, or denial-of-service scripts into compiler harnesses.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <AlertCircle className="size-4 text-rose-500 shrink-0 mt-0.5" />
            <span>
              Spamming the automated feedback desk or bug report APIs beyond reasonable limits (max 5 submissions / 24 hrs).
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <AlertCircle className="size-4 text-rose-500 shrink-0 mt-0.5" />
            <span>
              Reverse-engineering, decompiling, or disassembling any portion of the proctoring or platform software.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <AlertCircle className="size-4 text-rose-500 shrink-0 mt-0.5" />
            <span>
              Using artificial intelligence bots or proxy test-takers during institutional assessment evaluations.
            </span>
          </li>
        </ul>
      </section>

      <section id="availability" className="scroll-mt-28 p-6 sm:p-8 rounded-3xl bg-card/60 dark:bg-[#0C101A]/60 border border-border/70 backdrop-blur-xl space-y-4">
        <div className="flex items-center gap-3 border-b border-border/50 pb-4">
          <div className="size-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
            <Clock className="size-4" />
          </div>
          <h2 className="text-xl font-display font-bold text-foreground">
            7. Service Availability & Maintenance
          </h2>
        </div>

        <p className="text-sm text-muted-foreground leading-relaxed">
          While we target 99.9% platform uptime, BigO does not guarantee uninterrupted operation. Periodic maintenance, compiler updates, and cloud infrastructure changes may cause brief maintenance windows. We are not liable for transient network disruptions originating from local candidate ISPs.
        </p>
      </section>

      <section id="liability" className="scroll-mt-28 p-6 sm:p-8 rounded-3xl bg-card/60 dark:bg-[#0C101A]/60 border border-border/70 backdrop-blur-xl space-y-4">
        <div className="flex items-center gap-3 border-b border-border/50 pb-4">
          <div className="size-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
            <Scale className="size-4" />
          </div>
          <h2 className="text-xl font-display font-bold text-foreground">
            8. Disclaimers & Limitation of Liability
          </h2>
        </div>

        <div className="p-4 rounded-2xl bg-muted/40 border border-border/60 text-xs sm:text-sm text-muted-foreground space-y-2 leading-relaxed">
          <p className="font-mono text-2xs uppercase text-foreground font-bold tracking-wider">
            Important Legal Notice
          </p>
          <p>
            THE BINGO PLATFORM AND ALL CURRICULA ARE PROVIDED &quot;AS IS&quot; AND &quot;AS AVAILABLE&quot; WITHOUT EXPRESS OR IMPLIED WARRANTIES OF ANY KIND. BINGO DOES NOT GUARANTEE EMPLOYMENT OR SUCCESSFUL PLACEMENT OUTCOMES AT ANY SPECIFIC TECH COMPANY.
          </p>
          <p>
            UNDER NO CIRCUMSTANCES SHALL BINGO BE LIABLE FOR INDIRECT, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES RESULTING FROM YOUR USE OF THE SERVICE.
          </p>
        </div>
      </section>

      <section id="termination" className="scroll-mt-28 p-6 sm:p-8 rounded-3xl bg-card/60 dark:bg-[#0C101A]/60 border border-border/70 backdrop-blur-xl space-y-4">
        <div className="flex items-center gap-3 border-b border-border/50 pb-4">
          <div className="size-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
            <Shield className="size-4" />
          </div>
          <h2 className="text-xl font-display font-bold text-foreground">
            9. Account Suspension and Termination
          </h2>
        </div>

        <p className="text-sm text-muted-foreground leading-relaxed">
          We reserve the right to suspend, rate-limit, or terminate access to any account that violates these Terms, initiates malicious sandbox attacks, or circumvents proctoring rules. You may delete your account at any time via your profile settings or by reaching out to support.
        </p>
      </section>

      <section id="contact" className="scroll-mt-28 p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-card/80 to-emerald-500/5 border border-border/80 backdrop-blur-xl space-y-4">
        <div className="flex items-center gap-3 border-b border-border/50 pb-4">
          <div className="size-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
            <Mail className="size-4" />
          </div>
          <h2 className="text-xl font-display font-bold text-foreground">
            10. Legal Inquiries & Contact
          </h2>
        </div>

        <p className="text-sm text-muted-foreground leading-relaxed">
          For questions regarding these Terms, institutional licensing agreements, or dispute inquiries:
        </p>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
          <a
            href="mailto:support@bigoprep.tech"
            className="flex-1 p-4 rounded-2xl bg-background/80 dark:bg-black/30 border border-border/70 hover:border-emerald-500/40 transition-colors flex items-center gap-3 group"
          >
            <div className="size-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
              <Mail className="size-4" />
            </div>
            <div>
              <div className="text-xs font-semibold text-foreground group-hover:text-emerald-500 transition-colors">
                Email Legal Team
              </div>
              <div className="text-2xs text-muted-foreground font-mono">
                support@bigoprep.tech
              </div>
            </div>
          </a>

          <Link
            href="/contact"
            className="flex-1 p-4 rounded-2xl bg-background/80 dark:bg-black/30 border border-border/70 hover:border-emerald-500/40 transition-colors flex items-center gap-3 group"
          >
            <div className="size-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
              <ExternalLink className="size-4" />
            </div>
            <div>
              <div className="text-xs font-semibold text-foreground group-hover:text-emerald-500 transition-colors">
                Help & Support Center
              </div>
              <div className="text-2xs text-muted-foreground">Submit feedback or inquiries</div>
            </div>
          </Link>
        </div>
      </section>
    </motion.div>
  );
}
