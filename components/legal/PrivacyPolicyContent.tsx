'use client';

import Link from 'next/link';
import { motion } from 'motion/react';
import {
  CheckCircle2,
  Cpu,
  Database,
  ExternalLink,
  Eye,
  Lock,
  Mail,
  Server,
  Shield,
  UserCheck,
} from 'lucide-react';

export function PrivacyPolicyContent() {
  return (
    <motion.div
      key="privacy-body"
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
                Privacy at a Glance (TL;DR)
              </h2>
              <p className="text-xs text-muted-foreground">
                Key commitments on how we safeguard candidate information
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="p-3.5 rounded-2xl bg-background/80 dark:bg-black/30 border border-border/70 space-y-1">
              <div className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-emerald-500" />
                Zero Data Brokerage
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                We never sell, rent, or trade your personal email, code submissions, or metrics to advertisers.
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-background/80 dark:bg-black/30 border border-border/70 space-y-1">
              <div className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-emerald-500" />
                Ephemeral Code Runtimes
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Your test-room code runs in isolated, throwaway sandbox cgroups and is not fed into external LLM training pools.
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-background/80 dark:bg-black/30 border border-border/70 space-y-1">
              <div className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-emerald-500" />
                On-Device Proctoring
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Gaze tracking and anti-cheat models execute locally in your browser. Raw webcam feeds are never permanently stored on servers.
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-background/80 dark:bg-black/30 border border-border/70 space-y-1">
              <div className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-emerald-500" />
                Candidate Account Control
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                You retain full control over your profile, with permanent account deletion and data removal available upon request.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section id="collection" className="scroll-mt-28 p-6 sm:p-8 rounded-3xl bg-card/60 dark:bg-[#0C101A]/60 border border-border/70 backdrop-blur-xl space-y-4">
        <div className="flex items-center gap-3 border-b border-border/50 pb-4">
          <div className="size-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
            <Eye className="size-4" />
          </div>
          <h2 className="text-xl font-display font-bold text-foreground">
            1. Information We Collect
          </h2>
        </div>

        <p className="text-sm text-muted-foreground leading-relaxed">
          To power your algorithmic dashboard, simulate real-world technical assessments, and measure your placement readiness, we collect the following categories of information:
        </p>

        <div className="space-y-3 pt-2">
          <div className="p-4 rounded-2xl bg-muted/30 border border-border/60 space-y-1">
            <h3 className="text-sm font-semibold text-foreground">
              A. Identity & Authentication Credentials
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              When registering via email or OAuth (Google, GitHub), we receive your primary name, verified email address, avatar thumbnail URL, and secure provider account tokens. Passwords hashed with state-of-the-art hashing algorithms are stored securely and are never retrievable in plaintext.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-muted/30 border border-border/60 space-y-1">
            <h3 className="text-sm font-semibold text-foreground">
              B. Curriculum & Algorithmic Practice History
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              We persist your solved DSA variations, spaced repetition schedules, custom problem notes, bookmarks, quiz answers, and activity heatmaps so your preparation state is restored seamlessly across devices.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-muted/30 border border-border/60 space-y-1">
            <h3 className="text-sm font-semibold text-foreground">
              C. Technical Metadata & Security Logs
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              To prevent malicious abuse, execute Upstash Redis rate limiting, and protect candidate scorecards, we log standard HTTP request metadata: client IP address, user-agent string, operating system type, and timestamp telemetry.
            </p>
          </div>
        </div>
      </section>

      <section id="code-privacy" className="scroll-mt-28 p-6 sm:p-8 rounded-3xl bg-card/60 dark:bg-[#0C101A]/60 border border-border/70 backdrop-blur-xl space-y-4">
        <div className="flex items-center gap-3 border-b border-border/50 pb-4">
          <div className="size-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
            <Cpu className="size-4" />
          </div>
          <h2 className="text-xl font-display font-bold text-foreground">
            2. Candidate Code & Execution Sandbox
          </h2>
        </div>

        <p className="text-sm text-muted-foreground leading-relaxed">
          When you click &quot;Run Code&quot; or &quot;Submit Assessment&quot; in our Monaco-powered test cockpit:
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div className="p-4 rounded-2xl bg-muted/30 border border-border/60 space-y-1">
            <div className="text-xs font-mono font-bold uppercase text-emerald-500">
              Ephemeral Cgroups
            </div>
            <p className="text-xs text-muted-foreground">
              Code compiles inside short-lived Linux cgroups (via Docker Piston) with 2000ms CPU hard execution caps.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-muted/30 border border-border/60 space-y-1">
            <div className="text-xs font-mono font-bold uppercase text-emerald-500">
              Zero LLM Ingestion
            </div>
            <p className="text-xs text-muted-foreground">
              Your code solutions are not syndicated or sold to foundation models or third-party AI training corpuses.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-muted/30 border border-border/60 space-y-1">
            <div className="text-xs font-mono font-bold uppercase text-emerald-500">
              Local Auto-Saving
            </div>
            <p className="text-xs text-muted-foreground">
              Unsubmitted test drafts are cached locally in your browser storage and wiped upon final submission.
            </p>
          </div>
        </div>
      </section>

      <section id="proctoring" className="scroll-mt-28 p-6 sm:p-8 rounded-3xl bg-card/60 dark:bg-[#0C101A]/60 border border-border/70 backdrop-blur-xl space-y-4">
        <div className="flex items-center gap-3 border-b border-border/50 pb-4">
          <div className="size-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
            <Shield className="size-4" />
          </div>
          <h2 className="text-xl font-display font-bold text-foreground">
            3. Anti-Cheat & Proctoring Telemetry
          </h2>
        </div>

        <p className="text-sm text-muted-foreground leading-relaxed">
          During simulated and institutional Online Assessments (OAs), proctoring mechanisms ensure scorecard integrity:
        </p>

        <ul className="space-y-2.5 text-xs sm:text-sm text-muted-foreground">
          <li className="flex items-start gap-2.5">
            <CheckCircle2 className="size-4 text-emerald-500 shrink-0 mt-0.5" />
            <span>
              <strong>Gaze Deviation Detection:</strong> FaceMesh models run via WebAssembly directly inside your browser client. Raw camera streams are evaluated frame-by-frame on your device, and no video files are streamed or uploaded to our servers.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <CheckCircle2 className="size-4 text-emerald-500 shrink-0 mt-0.5" />
            <span>
              <strong>Window Focus Auditing:</strong> The browser Page Visibility API logs window blur events when a candidate switches tabs or changes applications during an active test room session.
            </span>
          </li>
          <li className="flex items-start gap-2.5">
            <CheckCircle2 className="size-4 text-emerald-500 shrink-0 mt-0.5" />
            <span>
              <strong>Clipboard Integrity:</strong> In production mode, paste interceptors log copy-paste frequency into your assessment audit log for recruiter review.
            </span>
          </li>
        </ul>
      </section>

      <section id="usage" className="scroll-mt-28 p-6 sm:p-8 rounded-3xl bg-card/60 dark:bg-[#0C101A]/60 border border-border/70 backdrop-blur-xl space-y-4">
        <div className="flex items-center gap-3 border-b border-border/50 pb-4">
          <div className="size-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
            <Database className="size-4" />
          </div>
          <h2 className="text-xl font-display font-bold text-foreground">
            4. How We Use Your Information
          </h2>
        </div>

        <div className="space-y-2 text-xs sm:text-sm text-muted-foreground leading-relaxed">
          <p>We process information strictly for operational and educational purposes:</p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>To provide personalized performance dashboards, company readiness ratings, and dynamic quiz reviews.</li>
            <li>To verify eligibility and send one-time password (OTP) verification emails via Resend.</li>
            <li>To safeguard server infrastructure against denial-of-service (DoS) attempts and brute-force attacks via Upstash Redis.</li>
            <li>To deliver platform product updates and critical security advisories (only to subscribed users).</li>
          </ul>
        </div>
      </section>

      <section id="cookies" className="scroll-mt-28 p-6 sm:p-8 rounded-3xl bg-card/60 dark:bg-[#0C101A]/60 border border-border/70 backdrop-blur-xl space-y-4">
        <div className="flex items-center gap-3 border-b border-border/50 pb-4">
          <div className="size-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
            <Lock className="size-4" />
          </div>
          <h2 className="text-xl font-display font-bold text-foreground">
            5. Cookies and Local Storage
          </h2>
        </div>

        <p className="text-sm text-muted-foreground leading-relaxed">
          BigO relies exclusively on strictly necessary functional storage mechanisms:
        </p>

        <div className="space-y-3 pt-1">
          <div className="flex items-start justify-between p-3.5 rounded-2xl bg-muted/30 border border-border/60 text-xs">
            <div>
              <span className="font-semibold text-foreground">
                Authentication Cookie (`better-auth`)
              </span>
              <p className="text-muted-foreground pt-0.5">
                Secure, HttpOnly session cookie maintaining active login state.
              </p>
            </div>
            <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-mono text-2xs font-semibold">
              Essential
            </span>
          </div>

          <div className="flex items-start justify-between p-3.5 rounded-2xl bg-muted/30 border border-border/60 text-xs">
            <div>
              <span className="font-semibold text-foreground">Theme Preference (`theme`)</span>
              <p className="text-muted-foreground pt-0.5">
                Remembers whether you selected Dark Mode, Light Mode, or System default.
              </p>
            </div>
            <span className="px-2 py-0.5 rounded-md bg-muted text-muted-foreground font-mono text-2xs font-semibold">
              Preferences
            </span>
          </div>

          <div className="flex items-start justify-between p-3.5 rounded-2xl bg-muted/30 border border-border/60 text-xs">
            <div>
              <span className="font-semibold text-foreground">
                Local Test Drafts (`oa_draft_*`)
              </span>
              <p className="text-muted-foreground pt-0.5">
                Prevents data loss during accidental browser tab crashes while typing code.
              </p>
            </div>
            <span className="px-2 py-0.5 rounded-md bg-muted text-muted-foreground font-mono text-2xs font-semibold">
              Transient
            </span>
          </div>
        </div>
      </section>

      <section id="infrastructure" className="scroll-mt-28 p-6 sm:p-8 rounded-3xl bg-card/60 dark:bg-[#0C101A]/60 border border-border/70 backdrop-blur-xl space-y-4">
        <div className="flex items-center gap-3 border-b border-border/50 pb-4">
          <div className="size-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
            <Server className="size-4" />
          </div>
          <h2 className="text-xl font-display font-bold text-foreground">
            6. Sub-processors and Cloud Infrastructure
          </h2>
        </div>

        <p className="text-sm text-muted-foreground leading-relaxed">
          We work exclusively with enterprise cloud partners that maintain SOC 2, ISO 27001, and GDPR compliance certifications:
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div className="p-4 rounded-2xl bg-muted/30 border border-border/60 space-y-1">
            <div className="font-semibold text-foreground text-xs flex items-center justify-between">
              <span>MongoDB Atlas</span>
              <span className="text-2xs text-muted-foreground font-mono">Database</span>
            </div>
            <p className="text-xs text-muted-foreground">
              AES-256 encrypted database cluster hosting user profiles and progress documents.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-muted/30 border border-border/60 space-y-1">
            <div className="font-semibold text-foreground text-xs flex items-center justify-between">
              <span>Upstash Redis</span>
              <span className="text-2xs text-muted-foreground font-mono">Edge Memory</span>
            </div>
            <p className="text-xs text-muted-foreground">
              Low-latency rate limiting and temporary token verification cache with automated TTL eviction.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-muted/30 border border-border/60 space-y-1">
            <div className="font-semibold text-foreground text-xs flex items-center justify-between">
              <span>Resend Inc.</span>
              <span className="text-2xs text-muted-foreground font-mono">Transactional Email</span>
            </div>
            <p className="text-xs text-muted-foreground">
              Delivers cryptographic OTP security codes and account verification messages.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-muted/30 border border-border/60 space-y-1">
            <div className="font-semibold text-foreground text-xs flex items-center justify-between">
              <span>Google & GitHub OAuth</span>
              <span className="text-2xs text-muted-foreground font-mono">Single Sign-On</span>
            </div>
            <p className="text-xs text-muted-foreground">
              Secure federated authentication protocols preventing credential re-use vulnerabilities.
            </p>
          </div>
        </div>
      </section>

      <section id="security" className="scroll-mt-28 p-6 sm:p-8 rounded-3xl bg-card/60 dark:bg-[#0C101A]/60 border border-border/70 backdrop-blur-xl space-y-4">
        <div className="flex items-center gap-3 border-b border-border/50 pb-4">
          <div className="size-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
            <Lock className="size-4" />
          </div>
          <h2 className="text-xl font-display font-bold text-foreground">
            7. Encryption and Data Security
          </h2>
        </div>

        <div className="space-y-3 text-xs sm:text-sm text-muted-foreground leading-relaxed">
          <p>
            All network communication between your browser and BigO services is strictly enforced over{' '}
            <strong>TLS 1.3 encryption</strong> with HTTP Strict Transport Security (HSTS).
          </p>
          <p>
            Databases are encrypted at rest using industry standard <strong>AES-256</strong>. Secrets, environment keys, and signing secrets are managed through isolated vault injection at build time.
          </p>
        </div>
      </section>

      <section id="rights" className="scroll-mt-28 p-6 sm:p-8 rounded-3xl bg-card/60 dark:bg-[#0C101A]/60 border border-border/70 backdrop-blur-xl space-y-4">
        <div className="flex items-center gap-3 border-b border-border/50 pb-4">
          <div className="size-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
            <UserCheck className="size-4" />
          </div>
          <h2 className="text-xl font-display font-bold text-foreground">
            8. Candidate Rights & Account Deletion
          </h2>
        </div>

        <p className="text-sm text-muted-foreground leading-relaxed">
          Regardless of your geographic location, we extend full global privacy protections aligned with GDPR and CCPA standards:
        </p>

        <div className="space-y-3 pt-1">
          <div className="p-4 rounded-2xl bg-muted/30 border border-border/60 space-y-1">
            <h3 className="text-sm font-semibold text-foreground">
              Profile Management & Accuracy
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              You can view, manage, and correct your primary account details (name, email address, and OAuth authentication connections) anytime through your candidate profile settings.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-muted/30 border border-border/60 space-y-1">
            <h3 className="text-sm font-semibold text-foreground">
              Right to Erasure (&quot;Right to be Forgotten&quot;)
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              You may request complete and permanent deletion of your profile, verified email, practice statistics, and assessment attempts from our active databases by contacting our support team.
            </p>
          </div>
        </div>
      </section>

      <section id="contact" className="scroll-mt-28 p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-card/80 to-emerald-500/5 border border-border/80 backdrop-blur-xl space-y-4">
        <div className="flex items-center gap-3 border-b border-border/50 pb-4">
          <div className="size-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
            <Mail className="size-4" />
          </div>
          <h2 className="text-xl font-display font-bold text-foreground">
            9. Contact & Privacy Inquiries
          </h2>
        </div>

        <p className="text-sm text-muted-foreground leading-relaxed">
          If you have questions, feedback, or wish to exercise your data privacy rights, our engineering and compliance teams are available:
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
                Email Privacy Officer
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
                Contact & Feedback Desk
              </div>
              <div className="text-2xs text-muted-foreground">Submit directly via platform</div>
            </div>
          </Link>
        </div>
      </section>
    </motion.div>
  );
}
