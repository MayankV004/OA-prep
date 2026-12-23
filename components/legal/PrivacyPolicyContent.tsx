'use client';

import Link from 'next/link';
import { motion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';

export function PrivacyPolicyContent() {
  return (
    <motion.div
      key="privacy-body"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className="max-w-[72ch] divide-y divide-border/70"
    >
      <section id="summary" className="scroll-mt-28 pb-10 space-y-6">
        <div className="space-y-1.5">
          <h2 className="text-xl sm:text-2xl font-display font-bold tracking-tight text-foreground">
            Privacy at a Glance (TL;DR)
          </h2>
          <p className="text-sm text-muted-foreground">
            Key commitments on how we safeguard candidate information.
          </p>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-6 pt-1">
          <div className="space-y-1 border-l-2 border-emerald-500/60 pl-4">
            <dt className="text-sm font-semibold text-foreground">Zero Data Brokerage</dt>
            <dd className="text-sm text-muted-foreground leading-relaxed">
              We never sell, rent, or trade your email, code submissions, or metrics to advertisers.
            </dd>
          </div>
          <div className="space-y-1 border-l-2 border-emerald-500/60 pl-4">
            <dt className="text-sm font-semibold text-foreground">Ephemeral Code Runtimes</dt>
            <dd className="text-sm text-muted-foreground leading-relaxed">
              Your code runs in isolated, short-lived sandboxes and is not fed into external LLM training pools.
            </dd>
          </div>
          <div className="space-y-1 border-l-2 border-emerald-500/60 pl-4">
            <dt className="text-sm font-semibold text-foreground">On-Device Proctoring</dt>
            <dd className="text-sm text-muted-foreground leading-relaxed">
              Gaze tracking and anti-cheat models run locally in your browser. Raw webcam video is never stored on servers.
            </dd>
          </div>
          <div className="space-y-1 border-l-2 border-emerald-500/60 pl-4">
            <dt className="text-sm font-semibold text-foreground">Candidate Account Control</dt>
            <dd className="text-sm text-muted-foreground leading-relaxed">
              You retain control over your profile, with permanent account deletion and data removal on request.
            </dd>
          </div>
        </dl>
      </section>

      <section id="collection" className="scroll-mt-28 py-10 space-y-5">
        <h2 className="text-xl sm:text-2xl font-display font-bold tracking-tight text-foreground">
          1. Information We Collect
        </h2>
        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
          To power your dashboard, simulate technical assessments, and track placement readiness, we collect the following categories of information:
        </p>

        <div className="space-y-5 pt-1">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-foreground">
              A. Identity &amp; Authentication Credentials
            </h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              When registering via email or OAuth (Google, GitHub), we receive your name, verified email address, avatar URL, and provider account tokens. Passwords are stored hashed and are never retrievable in plaintext.
            </p>
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-foreground">
              B. Curriculum &amp; Practice History
            </h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              We persist your solved DSA variations, spaced repetition schedules, custom notes, bookmarks, quiz answers, and activity heatmaps so your progress restores across devices.
            </p>
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-foreground">
              C. Technical Metadata &amp; Security Logs
            </h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              To prevent abuse, enforce Upstash Redis rate limits, and protect scorecards, we log standard HTTP metadata: IP address, user-agent, OS type, and timestamps.
            </p>
          </div>
        </div>
      </section>

      <section id="code-privacy" className="scroll-mt-28 py-10 space-y-5">
        <h2 className="text-xl sm:text-2xl font-display font-bold tracking-tight text-foreground">
          2. Candidate Code &amp; Execution Sandbox
        </h2>
        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
          When you run code or submit an assessment in our editor:
        </p>
        <ul className="space-y-3 text-sm text-muted-foreground leading-relaxed list-disc pl-5 marker:text-emerald-500">
          <li>
            <strong className="text-foreground">Ephemeral cgroups:</strong> Code compiles inside short-lived isolated Linux sandboxes with strict CPU runtime caps.
          </li>
          <li>
            <strong className="text-foreground">Zero LLM ingestion:</strong> Your solutions are never syndicated or sold to foundation models or third-party AI training sets.
          </li>
          <li>
            <strong className="text-foreground">Local auto-saving:</strong> Unsubmitted drafts are cached in browser storage and cleared on final submission.
          </li>
        </ul>
      </section>

      <section id="proctoring" className="scroll-mt-28 py-10 space-y-5">
        <h2 className="text-xl sm:text-2xl font-display font-bold tracking-tight text-foreground">
          3. Anti-Cheat &amp; Proctoring Telemetry
        </h2>
        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
          During simulated and institutional online assessments, proctoring signals help protect scorecard integrity:
        </p>
        <ul className="space-y-3 text-sm text-muted-foreground leading-relaxed list-disc pl-5 marker:text-emerald-500">
          <li>
            <strong className="text-foreground">Gaze deviation detection:</strong> Vision models run locally in your browser client. Raw camera feeds are evaluated frame-by-frame on device and are never uploaded or stored on our servers.
          </li>
          <li>
            <strong className="text-foreground">Window focus auditing:</strong> The Page Visibility API logs tab switches and window blur events during an active test session.
          </li>
          <li>
            <strong className="text-foreground">Clipboard integrity:</strong> In production mode, paste attempts may be recorded in your assessment audit log.
          </li>
        </ul>
      </section>

      <section id="usage" className="scroll-mt-28 py-10 space-y-4">
        <h2 className="text-xl sm:text-2xl font-display font-bold tracking-tight text-foreground">
          4. How We Use Your Information
        </h2>
        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
          We process information strictly for operational and educational purposes:
        </p>
        <ul className="space-y-2.5 text-sm text-muted-foreground leading-relaxed list-disc pl-5 marker:text-emerald-500">
          <li>To provide personalized performance dashboards, readiness ratings, and review queues.</li>
          <li>To send account verification and one-time password (OTP) emails via Resend.</li>
          <li>To protect infrastructure against abuse and brute-force traffic via Upstash Redis.</li>
          <li>To deliver product updates and critical security notices to subscribed users.</li>
        </ul>
      </section>

      <section id="cookies" className="scroll-mt-28 py-10 space-y-5">
        <h2 className="text-xl sm:text-2xl font-display font-bold tracking-tight text-foreground">
          5. Cookies and Local Storage
        </h2>
        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
          BigO relies exclusively on strictly necessary functional storage:
        </p>
        <div className="divide-y divide-border/50 border-y border-border/50 text-sm">
          <div className="py-3.5 flex items-baseline justify-between gap-4">
            <div className="space-y-0.5">
              <p className="font-semibold text-foreground">
                Authentication cookie (<code className="font-mono text-xs text-muted-foreground">better-auth</code>)
              </p>
              <p className="text-xs text-muted-foreground">HttpOnly session cookie maintaining your login state.</p>
            </div>
            <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400 shrink-0">Essential</span>
          </div>
          <div className="py-3.5 flex items-baseline justify-between gap-4">
            <div className="space-y-0.5">
              <p className="font-semibold text-foreground">
                Theme preference (<code className="font-mono text-xs text-muted-foreground">theme</code>)
              </p>
              <p className="text-xs text-muted-foreground">Remembers light, dark, or system appearance.</p>
            </div>
            <span className="text-xs font-mono text-muted-foreground shrink-0">Preference</span>
          </div>
          <div className="py-3.5 flex items-baseline justify-between gap-4">
            <div className="space-y-0.5">
              <p className="font-semibold text-foreground">
                Local test drafts (<code className="font-mono text-xs text-muted-foreground">oa_draft_*</code>)
              </p>
              <p className="text-xs text-muted-foreground">Prevents code loss on accidental tab refreshes.</p>
            </div>
            <span className="text-xs font-mono text-muted-foreground shrink-0">Transient</span>
          </div>
        </div>
      </section>

      <section id="infrastructure" className="scroll-mt-28 py-10 space-y-5">
        <h2 className="text-xl sm:text-2xl font-display font-bold tracking-tight text-foreground">
          6. Sub-processors and Cloud Infrastructure
        </h2>
        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
          We partner with infrastructure providers maintaining SOC 2, ISO 27001, and GDPR compliance:
        </p>
        <dl className="divide-y divide-border/50 border-y border-border/50 text-sm">
          <div className="py-3.5 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4">
            <dt className="sm:col-span-4 font-semibold text-foreground">MongoDB Atlas</dt>
            <dd className="sm:col-span-8 text-muted-foreground">AES-256 encrypted database storing profiles and progress.</dd>
          </div>
          <div className="py-3.5 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4">
            <dt className="sm:col-span-4 font-semibold text-foreground">Upstash Redis</dt>
            <dd className="sm:col-span-8 text-muted-foreground">Rate limiting and short-lived cache with automatic TTL eviction.</dd>
          </div>
          <div className="py-3.5 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4">
            <dt className="sm:col-span-4 font-semibold text-foreground">Resend Inc.</dt>
            <dd className="sm:col-span-8 text-muted-foreground">Transactional OTP codes and account verification emails.</dd>
          </div>
          <div className="py-3.5 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4">
            <dt className="sm:col-span-4 font-semibold text-foreground">Google &amp; GitHub OAuth</dt>
            <dd className="sm:col-span-8 text-muted-foreground">Federated sign-in without password reuse.</dd>
          </div>
        </dl>
      </section>

      <section id="security" className="scroll-mt-28 py-10 space-y-4">
        <h2 className="text-xl sm:text-2xl font-display font-bold tracking-tight text-foreground">
          7. Encryption and Data Security
        </h2>
        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
          All traffic between your browser and BigO is enforced over <strong className="text-foreground">TLS 1.3</strong> with HTTP Strict Transport Security (HSTS). Databases are encrypted at rest with <strong className="text-foreground">AES-256</strong>, and signing secrets are injected via isolated environment vaults.
        </p>
      </section>

      <section id="rights" className="scroll-mt-28 py-10 space-y-5">
        <h2 className="text-xl sm:text-2xl font-display font-bold tracking-tight text-foreground">
          8. Candidate Rights &amp; Account Deletion
        </h2>
        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
          We extend global privacy protections aligned with GDPR and CCPA standards:
        </p>
        <div className="space-y-4">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-foreground">Profile Management &amp; Accuracy</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              View and update your name, email, and connected OAuth providers anytime from your profile settings.
            </p>
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-foreground">Right to Erasure</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Request permanent deletion of your profile, email, practice history, and assessment attempts by contacting our support team.
            </p>
          </div>
        </div>
      </section>

      <section id="contact" className="scroll-mt-28 pt-10 space-y-4">
        <h2 className="text-xl sm:text-2xl font-display font-bold tracking-tight text-foreground">
          9. Contact &amp; Privacy Inquiries
        </h2>
        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
          For questions, feedback, or privacy requests, reach out directly:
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
