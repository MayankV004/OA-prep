'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus } from 'lucide-react';
import { ScrollReveal } from '@/components/ui/scroll-reveal';
import { cn } from '@/lib/utils';

const FAQS = [
  {
    q: 'Is BigO free to use?',
    a: 'Yes. Pattern roadmaps, problem trackers, CS core notes, and contest tracking are free with no card required. Pro adds timed company OA mocks and AI debugging.',
  },
  {
    q: 'How is this different from a regular problem list?',
    a: 'Problems are grouped into 172 reusable variations under 19 core patterns, so you learn one template and handle twists without guessing.',
  },
  {
    q: 'Does it cover CS core subjects?',
    a: 'Yes. Concise sheets, interview Q&A, and flashcards for OS, DBMS, Computer Networks, System Design, and OOP.',
  },
  {
    q: 'Can I simulate real company OAs?',
    a: 'Yes. Take 45–90 minute timed mocks modeled on Amazon, Google, Uber, Microsoft, and Atlassian with hidden edge-case tests.',
  },
  {
    q: 'Does progress sync across devices?',
    a: 'Yes. Completions, notes, stars, and activity heatmaps sync automatically across desktop and mobile.',
  },
];

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="py-20 sm:py-28 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
        {/* Left sticky heading */}
        <ScrollReveal direction="up" delay={0.08} className="lg:col-span-4 lg:sticky lg:top-28">
          <div className="space-y-2.5">
            <h2 className="text-3xl sm:text-5xl font-bold tracking-tight text-foreground">
              Questions.
            </h2>
            <p className="text-muted-foreground text-base leading-relaxed">
              Quick answers before you start practicing.
            </p>
          </div>
        </ScrollReveal>

        {/* Right hairline animated accordions */}
        <div className="lg:col-span-8 border-t border-border divide-y divide-border">
          {FAQS.map((faq, idx) => {
            const isOpen = openIndex === idx;
            const panelId = `faq-panel-${idx}`;
            return (
              <div key={faq.q}>
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  className="group w-full flex items-center justify-between gap-6 py-5 sm:py-6 text-left cursor-pointer outline-none"
                >
                  <div className="flex items-baseline gap-4 min-w-0">
                    <span className="text-xs font-mono text-muted-foreground/70 tabular-nums shrink-0">
                      0{idx + 1}
                    </span>
                    <span
                      className={cn(
                        'text-base sm:text-lg font-semibold tracking-tight transition-colors',
                        isOpen
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400'
                      )}
                    >
                      {faq.q}
                    </span>
                  </div>

                  <motion.span
                    animate={{ rotate: isOpen ? 45 : 0 }}
                    transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                    className={cn(
                      'shrink-0 size-7 rounded-full border flex items-center justify-center transition-colors',
                      isOpen
                        ? 'border-emerald-500/50 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10'
                        : 'border-border text-muted-foreground group-hover:border-foreground/30 group-hover:text-foreground'
                    )}
                  >
                    <Plus className="size-3.5" />
                  </motion.span>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      id={panelId}
                      role="region"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <motion.p
                        initial={{ y: -6 }}
                        animate={{ y: 0 }}
                        exit={{ y: -6 }}
                        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                        className="pl-8 sm:pl-9 pr-10 pb-6 text-sm sm:text-base text-muted-foreground leading-relaxed max-w-[60ch]"
                      >
                        {faq.a}
                      </motion.p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
