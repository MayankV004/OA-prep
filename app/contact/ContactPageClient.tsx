'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'motion/react';
import {
  Mail,
  MessageSquare,
  Bug,
  Plus,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  Copy,
  Check,
} from 'lucide-react';
import { Navbar } from '@/components/ui/navbar';
import { Footer } from '@/components/shell/Footer';
import { Label } from '@/components/ui/label';
import { FeedbackModal } from '@/components/feedback/FeedbackModal';
import { useToast } from '@/components/ui/toast';
import { feedbackApi } from '@/lib/api/feedback';
import { cn } from '@/lib/utils';

const FAQS = [
  {
    question: 'How fast does support respond?',
    answer:
      'Usually within 12–24 hours. Issues affecting active OA simulations or code execution are prioritized first.',
  },
  {
    question: 'How do I report a bug or request a feature?',
    answer:
      'Use the Bug / Feedback dialog anywhere in the app, visit /feedback, or send the form on this page.',
  },
  {
    question: 'Can I track submitted feedback?',
    answer:
      'Yes. Signed-in submissions are logged for triage, and shipped fixes appear in release notes and email updates.',
  },
  {
    question: 'Is BigO free for interview prep?',
    answer:
      'Yes. All 19 core patterns (172 variations), CS core sheets, and progress tracking are free. Pro adds timed company OA mocks and AI debugging.',
  },
  {
    question: 'What if an issue happens during a mock OA?',
    answer:
      'Click "Report Issue" in the test runner or email support@bigoprep.tech with your submission ID.',
  },
];

export function ContactPageClient() {
  const toast = useToast();
  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);
  const [feedbackModalType, setFeedbackModalType] = useState<'bug' | 'feedback'>('feedback');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    try {
      await feedbackApi.submit({
        type: 'feedback',
        title: subject,
        description: message,
        name,
        email,
        category: 'contact_page',
        pageUrl: typeof window !== 'undefined' ? window.location.href : '/contact',
      });

      setSubmitted(true);
      toast.add('Message sent successfully!', {
        description: 'We received your message and will reply shortly.',
        type: 'success',
      });
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyEmail = () => {
    navigator.clipboard.writeText('support@bigoprep.tech');
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2000);
    toast.add('Email copied', {
      description: 'support@bigoprep.tech copied to clipboard.',
      type: 'info',
    });
  };

  const openFeedback = (type: 'bug' | 'feedback') => {
    setFeedbackModalType(type);
    setFeedbackModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col selection:bg-emerald-500/20 selection:text-emerald-400">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-24 sm:pt-28 pb-20">
        {/* Editorial Header */}
        <section className="py-10 sm:py-14 border-b border-border grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-8 space-y-3">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-display font-bold tracking-[-0.035em] leading-[1.04] text-foreground">
              Get in touch.
            </h1>
            <p className="text-base sm:text-lg text-muted-foreground leading-relaxed max-w-[52ch]">
              Questions about roadmaps, broken testcases, or mock OA issues reach the team directly.
            </p>
          </div>

          <div className="lg:col-span-4 lg:text-right space-y-1 text-xs font-mono text-muted-foreground">
            <p>
              Response time: <span className="text-foreground">12–24 hrs</span>
            </p>
            <p>Mon – Sat · 9am – 9pm IST</p>
          </div>
        </section>

        {/* 3-Column Hairline Channels */}
        <section className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-border border-b border-border">
          <div className="py-7 md:pr-8 flex flex-col justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                <Mail className="size-4" />
                <span className="text-xs font-mono font-semibold">Email</span>
              </div>
              <p className="text-sm text-muted-foreground">
                Direct support for account, billing, or OA questions.
              </p>
            </div>
            <div className="flex items-center justify-between gap-3">
              <a
                href="mailto:support@bigoprep.tech"
                className="text-sm font-semibold text-foreground hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
              >
                support@bigoprep.tech
              </a>
              <button
                type="button"
                onClick={handleCopyEmail}
                className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-surface-sunken transition-colors cursor-pointer"
                aria-label="Copy email address"
              >
                {copiedEmail ? (
                  <Check className="size-4 text-emerald-500" />
                ) : (
                  <Copy className="size-4" />
                )}
              </button>
            </div>
          </div>

          <div className="py-7 md:px-8 flex flex-col justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                <MessageSquare className="size-4" />
                <span className="text-xs font-mono font-semibold">Feedback</span>
              </div>
              <p className="text-sm text-muted-foreground">
                Suggest a new pattern, variation, or platform feature.
              </p>
            </div>
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => openFeedback('feedback')}
                className="group inline-flex items-center gap-1 text-sm font-semibold text-foreground hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
              >
                <span>Open feedback dialog</span>
                <ArrowUpRight className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </button>
              <Link
                href="/feedback"
                className="text-xs font-mono text-muted-foreground hover:text-foreground"
              >
                /feedback
              </Link>
            </div>
          </div>

          <div className="py-7 md:pl-8 flex flex-col justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                <Bug className="size-4" />
                <span className="text-xs font-mono font-semibold">Bug report</span>
              </div>
              <p className="text-sm text-muted-foreground">
                Flag testcase mismatches, runner errors, or UI bugs.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openFeedback('bug')}
              className="group inline-flex items-center gap-1 text-sm font-semibold text-foreground hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors w-fit cursor-pointer"
            >
              <span>Report a bug</span>
              <ArrowUpRight className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </button>
          </div>
        </section>

        {/* Main Split: Form + Resources/FAQ */}
        <div className="pt-12 sm:pt-16 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Form (7 Cols) */}
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-1">
              <h2 className="text-2xl font-bold tracking-tight text-foreground">
                Send a message
              </h2>
              <p className="text-sm text-muted-foreground">
                Include page URLs or assessment slugs if reporting an issue.
              </p>
            </div>

            {submitted ? (
              <div className="p-8 rounded-2xl border border-emerald-500/30 bg-card space-y-4">
                <CheckCircle2 className="size-6 text-emerald-500" />
                <div className="space-y-1">
                  <h3 className="text-lg font-bold text-foreground">Message sent</h3>
                  <p className="text-sm text-muted-foreground">
                    We have logged your note and will get back to you shortly.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="px-5 py-2 rounded-full text-xs font-semibold border border-border text-foreground hover:border-emerald-500/40 transition-colors cursor-pointer"
                >
                  Send another
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                {errorMsg && (
                  <div className="p-3.5 rounded-xl bg-destructive/10 text-xs text-destructive border border-destructive/20 flex items-center gap-2">
                    <AlertCircle className="size-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="contact-name" className="text-xs font-medium text-foreground">
                      Name
                    </Label>
                    <input
                      id="contact-name"
                      required
                      placeholder="Your name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-xl bg-card border border-border text-sm text-foreground placeholder:text-muted-foreground/60 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="contact-email" className="text-xs font-medium text-foreground">
                      Email
                    </Label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-xl bg-card border border-border text-sm text-foreground placeholder:text-muted-foreground/60 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="contact-subject" className="text-xs font-medium text-foreground">
                    Subject
                  </Label>
                  <input
                    id="contact-subject"
                    required
                    placeholder="Question about mock OAs or patterns"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl bg-card border border-border text-sm text-foreground placeholder:text-muted-foreground/60 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 transition-all"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="contact-message" className="text-xs font-medium text-foreground">
                    Message
                  </Label>
                  <textarea
                    id="contact-message"
                    required
                    rows={5}
                    placeholder="How can we help?"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full p-3.5 rounded-xl bg-card border border-border text-sm text-foreground placeholder:text-muted-foreground/60 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 transition-all resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="group inline-flex items-center gap-2 whitespace-nowrap h-11 px-6 rounded-full text-sm font-semibold bg-emerald-500 hover:bg-emerald-400 text-black transition-colors active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  {loading ? (
                    <>
                      <span className="size-3.5 rounded-full border-2 border-black border-t-transparent animate-spin" />
                      <span>Sending...</span>
                    </>
                  ) : (
                    <>
                      <span>Send message</span>
                      <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                    </>
                  )}
                </button>
              </form>
            )}
          </div>

          {/* Right: Quick Links + Animated FAQ (5 Cols) */}
          <div className="lg:col-span-5 space-y-10">
            <div className="space-y-3">
              <h3 className="text-xs font-mono font-semibold text-muted-foreground">
                Quick links
              </h3>
              <ul className="border-t border-border divide-y divide-border/70">
                {[
                  { label: '19 Core DSA Patterns', href: '/dsa' },
                  { label: 'Free Diagnostic OA', href: '/oa/free-universal-diagnostic-oa' },
                  { label: 'Pricing & Pro Pass', href: '/pricing' },
                ].map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="group flex items-center justify-between py-3 text-sm font-medium text-foreground hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                    >
                      <span>{item.label}</span>
                      <ArrowUpRight className="size-4 text-muted-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-mono font-semibold text-muted-foreground">
                Common questions
              </h3>
              <div className="border-t border-border divide-y divide-border/70">
                {FAQS.map((faq, idx) => {
                  const isOpen = openFaqIndex === idx;
                  return (
                    <div key={faq.question}>
                      <button
                        type="button"
                        onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                        aria-expanded={isOpen}
                        className="group w-full flex items-center justify-between gap-4 py-4 text-left cursor-pointer"
                      >
                        <span
                          className={cn(
                            'text-sm font-semibold transition-colors',
                            isOpen
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400'
                          )}
                        >
                          {faq.question}
                        </span>
                        <motion.span
                          animate={{ rotate: isOpen ? 45 : 0 }}
                          transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                          className="shrink-0 text-muted-foreground"
                        >
                          <Plus className="size-4" />
                        </motion.span>
                      </button>

                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                            className="overflow-hidden"
                          >
                            <p className="pb-4 text-xs sm:text-sm text-muted-foreground leading-relaxed pr-6">
                              {faq.answer}
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer variant="public" />

      <FeedbackModal
        open={feedbackModalOpen}
        onOpenChange={setFeedbackModalOpen}
        defaultType={feedbackModalType}
      />
    </div>
  );
}
