'use client';

import React from 'react';
import Link from 'next/link';
import { Code2, Layers, BookOpen } from 'lucide-react';
import { ArrowRight } from '@/components/animate-ui/icons/arrow-right';
import { Timer } from '@/components/animate-ui/icons/timer';
import { Sparkles } from '@/components/animate-ui/icons/sparkles';
import { ScrollReveal } from '@/components/ui/scroll-reveal';

const PIPELINE_STAGES = [
  {
    num: '01',
    title: 'Spot the pattern',
    subtitle: 'Trigger recognition',
    icon: Code2,
    desc: 'Map prompts to invariants instead of memorizing code.',
    actionText: 'Patterns',
    actionHref: '/dsa',
  },
  {
    num: '02',
    title: 'Drill variations',
    subtitle: 'Twist resilience',
    icon: Layers,
    desc: 'Solve edge-case variants across 172 templates.',
    actionText: 'Variations',
    actionHref: '/non-standard',
  },
  {
    num: '03',
    title: 'Lock CS core',
    subtitle: 'Round-2 prep',
    icon: BookOpen,
    desc: 'Revise OS, DBMS, Networks, OOP, and System Design.',
    actionText: 'CS sheets',
    actionHref: '/subjects',
  },
  {
    num: '04',
    title: 'Take mock OAs',
    subtitle: 'Real exam clock',
    icon: Timer,
    desc: 'Run timed company assessments with hidden test suites.',
    actionText: 'Try mock OA',
    actionHref: '/oa',
  },
];

export function PlacementLoopSection() {
  return (
    <section className="py-24 px-4 sm:px-6 lg:px-8 relative max-w-7xl mx-auto overflow-hidden">
      {/* Section Header */}
      <ScrollReveal direction="up" delay={0.1}>
        <div className="max-w-2xl mb-14 space-y-2.5">
          <h2 className="text-3xl sm:text-5xl font-bold tracking-tight text-foreground">
            The 4-step loop.
          </h2>
          <p className="text-muted-foreground text-base sm:text-lg">
            Simple sequence from pattern recognition to timed mocks.
          </p>
        </div>
      </ScrollReveal>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 relative">
        {PIPELINE_STAGES.map((stage, idx) => {
          const Icon = stage.icon;
          return (
            <ScrollReveal
              key={stage.num}
              direction="up"
              delay={0.08 + idx * 0.08}
              distance={20}
              className="h-full"
            >
              <div className="h-full pt-6 border-t border-border dark:border-white/10 hover:border-emerald-500/60 transition-colors flex flex-col justify-between group">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
                      {stage.num}
                    </span>
                    <Icon className="size-4 text-muted-foreground group-hover:text-emerald-500 transition-colors" />
                  </div>

                  <div>
                    <h3 className="text-lg font-bold text-foreground">
                      {stage.title}
                    </h3>
                    <p className="text-xs font-mono text-muted-foreground mt-0.5">
                      {stage.subtitle}
                    </p>
                  </div>

                  <p className="text-sm text-muted-foreground leading-relaxed font-normal">
                    {stage.desc}
                  </p>
                </div>

                <div className="pt-5">
                  <Link
                    href={stage.actionHref}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors"
                  >
                    <span>{stage.actionText}</span>
                    <ArrowRight size={14} animateOnHover className="ml-0.5" />
                  </Link>
                </div>
              </div>
            </ScrollReveal>
          );
        })}
      </div>

      <div className="mt-12 pt-6 border-t border-border/60 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Sparkles size={16} animateOnHover className="text-emerald-500 shrink-0" />
          <span>Repeat the loop until every pattern feels automatic.</span>
        </div>
        <Link
          href="/dsa"
          className="shrink-0 whitespace-nowrap px-5 py-2.5 rounded-full text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-black transition-colors active:scale-95"
        >
          Start free
        </Link>
      </div>
    </section>
  );
}
