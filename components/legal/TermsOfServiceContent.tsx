'use client';

import Link from 'next/link';
import { motion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';

export function TermsOfServiceContent() {
  return (
    <motion.div
      key="terms-body"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className="max-w-[72ch] divide-y divide-border/70"
    >
      <section id="summary" className="scroll-mt-28 pb-10 space-y-6">
        <div className="space-y-1.5">
          <h2 className="text-xl sm:text-2xl font-display font-bold tracking-tight text-foreground">
            Terms at a Glance (TL;DR)
          </h2>
          <p className="text-sm text-muted-foreground">
            Key principles governing your use of the BigO platform.
          </p>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-6 pt-1">
          <div className="space-y-1 border-l-2 border-emerald-500/60 pl-4">
            <dt className="text-sm font-semibold text-foreground">Individual Learning License</dt>
            <dd className="text-sm text-muted-foreground leading-relaxed">
              Your account grants personal access to practice algorithmic patterns and simulations. Reselling or bulk scraping content is prohibited.
            </dd>
          </div>
          <div className="space-y-1 border-l-2 border-emerald-500/60 pl-4">
            <dt className="text-sm font-semibold text-foreground">Assessment Honor Code</dt>
            <dd className="text-sm text-muted-foreground leading-relaxed">
              Complete assessments without unauthorized scripting or proctoring evasion techniques.
            </dd>
          </div>
          <div className="space-y-1 border-l-2 border-emerald-500/60 pl-4">
            <dt className="text-sm font-semibold text-foreground">Fair Sandbox Compute</dt>
            <dd className="text-sm text-muted-foreground leading-relaxed">
              Sandboxes exist for legitimate algorithm testing. Fork bombs, crypto-mining, or DoS payloads trigger instant bans.
            </dd>
          </div>
          <div className="space-y-1 border-l-2 border-emerald-500/60 pl-4">
            <dt className="text-sm font-semibold text-foreground">Your Code Stays Yours</dt>
            <dd className="text-sm text-muted-foreground leading-relaxed">
              You retain ownership of all custom code, comments, and notes you write in our editor.
            </dd>
          </div>
        </dl>
      </section>

      <section id="acceptance" className="scroll-mt-28 py-10 space-y-4">
        <h2 className="text-xl sm:text-2xl font-display font-bold tracking-tight text-foreground">
          1. Acceptance of Terms &amp; Eligibility
        </h2>
        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
          By creating an account, browsing the site, or launching an assessment in our sandbox, you agree to these Terms and our Privacy Policy. You must be at least 13 years old (or the minimum legal age for digital consent in your jurisdiction). If using BigO on behalf of an organization, you confirm authority to bind that entity.
        </p>
      </section>

      <section id="accounts" className="scroll-mt-28 py-10 space-y-4">
        <h2 className="text-xl sm:text-2xl font-display font-bold tracking-tight text-foreground">
          2. Candidate Accounts &amp; Credential Security
        </h2>
        <ul className="space-y-3 text-sm text-muted-foreground leading-relaxed list-disc pl-5 marker:text-emerald-500">
          <li>
            <strong className="text-foreground">Accurate registration:</strong> Provide authentic contact details and do not impersonate others.
          </li>
          <li>
            <strong className="text-foreground">Account confidentiality:</strong> You are responsible for keeping your credentials and session cookies secure. Sharing logins is prohibited.
          </li>
          <li>
            <strong className="text-foreground">Compromise reporting:</strong> Notify BigO support immediately if you suspect unauthorized access.
          </li>
        </ul>
      </section>

      <section id="license" className="scroll-mt-28 py-10 space-y-5">
        <h2 className="text-xl sm:text-2xl font-display font-bold tracking-tight text-foreground">
          3. Platform License &amp; Curriculum IP
        </h2>
        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
          All software, design, taxonomy, pattern breakdowns, test harnesses, and documentation on BigO are proprietary property of BigO.
        </p>
        <dl className="divide-y divide-border/50 border-y border-border/50 text-sm">
          <div className="py-3.5 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4">
            <dt className="sm:col-span-4 font-semibold text-foreground">Permitted</dt>
            <dd className="sm:col-span-8 text-muted-foreground">Personal learning, coding practice, and interview preparation.</dd>
          </div>
          <div className="py-3.5 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4">
            <dt className="sm:col-span-4 font-semibold text-foreground">Prohibited</dt>
            <dd className="sm:col-span-8 text-muted-foreground">Automated scraping, bulk mirroring, commercial redistribution, or republishing proprietary explanations.</dd>
          </div>
        </dl>
      </section>

      <section id="assessments" className="scroll-mt-28 py-10 space-y-5">
        <h2 className="text-xl sm:text-2xl font-display font-bold tracking-tight text-foreground">
          4. Assessment Cockpit &amp; Proctoring Rules
        </h2>
        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
          When entering an assessment room (<code className="font-mono text-xs text-muted-foreground">/oa/[slug]/test</code>):
        </p>
        <div className="space-y-4">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-foreground">A. Single-Session Locking</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Once launched, the timer runs continuously based on server timestamps. Navigation gestures are guarded to prevent accidental departure.
            </p>
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-foreground">B. Forensic Audit Trail</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Tab blurs, window minimizes, and clipboard actions may be logged into your assessment report. Tampering with proctoring checks invalidates the scorecard.
            </p>
          </div>
        </div>
      </section>

      <section id="code-sandbox" className="scroll-mt-28 py-10 space-y-5">
        <h2 className="text-xl sm:text-2xl font-display font-bold tracking-tight text-foreground">
          5. Code Execution Sandbox &amp; Fair Compute
        </h2>
        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
          Execution limits apply to every sandbox run (C++20, Java, Python 3):
        </p>
        <dl className="divide-y divide-border/50 border-y border-border/50 text-sm">
          <div className="py-3 flex justify-between gap-4">
            <dt className="text-muted-foreground">Maximum CPU runtime</dt>
            <dd className="font-mono font-semibold text-foreground">3,000 ms</dd>
          </div>
          <div className="py-3 flex justify-between gap-4">
            <dt className="text-muted-foreground">Memory limit (cgroup)</dt>
            <dd className="font-mono font-semibold text-foreground">256 MB</dd>
          </div>
          <div className="py-3 flex justify-between gap-4">
            <dt className="text-muted-foreground">Network access</dt>
            <dd className="font-mono font-semibold text-foreground">Blocked</dd>
          </div>
          <div className="py-3 flex justify-between gap-4">
            <dt className="text-muted-foreground">Rate limit</dt>
            <dd className="font-mono font-semibold text-foreground">12 runs / min</dd>
          </div>
        </dl>
      </section>

      <section id="conduct" className="scroll-mt-28 py-10 space-y-4">
        <h2 className="text-xl sm:text-2xl font-display font-bold tracking-tight text-foreground">
          6. Prohibited Activities &amp; Abuse
        </h2>
        <ul className="space-y-2.5 text-sm text-muted-foreground leading-relaxed list-disc pl-5 marker:text-rose-500/80">
          <li>Injecting fork-bombs, root exploits, or denial-of-service scripts into compiler harnesses.</li>
          <li>Spamming feedback or bug report APIs beyond reasonable limits (5 submissions / 24 hrs).</li>
          <li>Reverse-engineering, decompiling, or disassembling proctoring or platform software.</li>
          <li>Using bots or proxy test-takers during institutional assessment evaluations.</li>
        </ul>
      </section>

      <section id="availability" className="scroll-mt-28 py-10 space-y-4">
        <h2 className="text-xl sm:text-2xl font-display font-bold tracking-tight text-foreground">
          7. Service Availability &amp; Maintenance
        </h2>
        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
          While we target 99.9% uptime, BigO does not guarantee uninterrupted operation. Periodic maintenance, compiler updates, and cloud changes may cause brief windows of downtime. We are not liable for transient network disruptions on your local connection.
        </p>
      </section>

      <section id="liability" className="scroll-mt-28 py-10 space-y-4">
        <h2 className="text-xl sm:text-2xl font-display font-bold tracking-tight text-foreground">
          8. Disclaimers &amp; Limitation of Liability
        </h2>
        <div className="border-l-2 border-border pl-4 space-y-3 text-xs sm:text-sm text-muted-foreground leading-relaxed">
          <p className="font-mono text-[11px] uppercase tracking-wider text-foreground font-semibold">
            Important Legal Notice
          </p>
          <p>
            THE BIGO PLATFORM AND ALL CURRICULA ARE PROVIDED &quot;AS IS&quot; AND &quot;AS AVAILABLE&quot; WITHOUT EXPRESS OR IMPLIED WARRANTIES OF ANY KIND. BIGO DOES NOT GUARANTEE EMPLOYMENT OR SUCCESSFUL PLACEMENT OUTCOMES AT ANY SPECIFIC TECH COMPANY.
          </p>
          <p>
            UNDER NO CIRCUMSTANCES SHALL BIGO BE LIABLE FOR INDIRECT, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES RESULTING FROM YOUR USE OF THE SERVICE.
          </p>
        </div>
      </section>

      <section id="termination" className="scroll-mt-28 py-10 space-y-4">
        <h2 className="text-xl sm:text-2xl font-display font-bold tracking-tight text-foreground">
          9. Account Suspension and Termination
        </h2>
        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
          We may suspend, rate-limit, or terminate accounts that violate these Terms, attack sandbox runners, or evade proctoring rules. You may delete your account anytime from profile settings or by contacting support.
        </p>
      </section>

      <section id="contact" className="scroll-mt-28 pt-10 space-y-4">
        <h2 className="text-xl sm:text-2xl font-display font-bold tracking-tight text-foreground">
          10. Legal Inquiries &amp; Contact
        </h2>
        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
          For questions about these Terms, institutional licensing, or dispute inquiries:
        </p>
        <div className="flex flex-wrap items-center gap-6 pt-1 text-sm">
          <a
            href="mailto:support@bigoprep.tech"
            className="font-mono font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
          >
            support@bigoprep.tech
          </a>
          <Link
            href="/contact"
            className="group inline-flex items-center gap-1 font-semibold text-foreground hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
          >
            <span>Open contact page</span>
            <ArrowUpRight className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        </div>
      </section>
    </motion.div>
  );
}
