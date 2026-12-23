'use client';

import React from 'react';
import { ScrollReveal } from '@/components/ui/scroll-reveal';

interface LandingStatsProps {
  liveStats: {
    variations: string;
    problems: string;
    topics: string;
  };
}

export function LandingStats({ liveStats }: LandingStatsProps) {
  const stats = [
    { value: liveStats.variations, label: 'Algorithmic variations' },
    { value: liveStats.problems, label: 'Practice problems' },
    { value: '5', label: 'CS core subjects' },
    { value: '6', label: 'Timed company OAs' },
  ];

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
      <ScrollReveal direction="up" delay={0.1} distance={20}>
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-border/70 border-b border-border/70">
          {stats.map((stat) => (
            <div key={stat.label} className="py-6 lg:py-4 lg:px-8 first:lg:pl-0 last:lg:pr-0">
              <div className="text-3xl sm:text-4xl lg:text-5xl font-bold font-mono tracking-tight text-foreground">
                {stat.value}
              </div>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1.5">
                {stat.label}
              </p>
            </div>
          ))}
        </div>
      </ScrollReveal>
    </section>
  );
}
