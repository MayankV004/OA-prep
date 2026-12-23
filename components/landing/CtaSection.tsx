'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { ScrollReveal } from '@/components/ui/scroll-reveal';

export function CtaSection() {
  return (
    <section className="relative border-t border-border bg-surface-sunken/40 overflow-hidden">
      {/* Subtle architectural line grid (no blur orbs, no glow) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,currentColor_1px,transparent_1px),linear-gradient(to_bottom,currentColor_1px,transparent_1px)] bg-[size:48px_48px] text-foreground/[0.03]"
      />

      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28">
        <ScrollReveal direction="up" delay={0.08}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-end">
            <div className="lg:col-span-8 space-y-4">
              <h2 className="text-4xl sm:text-5xl lg:text-6xl font-display font-bold tracking-[-0.035em] leading-[1.04] text-foreground text-balance">
                Prepare like it&apos;s
                <br />
                <span className="text-emerald-600 dark:text-emerald-400">
                  already test day.
                </span>
              </h2>
              <p className="text-sm sm:text-base text-muted-foreground max-w-md">
                Free core roadmaps. No credit card. In-browser runner ready.
              </p>
            </div>

            <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-3">
              <Link href="/dsa" className="w-full">
                <button className="group w-full inline-flex items-center justify-between whitespace-nowrap h-13 px-6 rounded-full font-semibold text-sm sm:text-base text-black bg-emerald-500 hover:bg-emerald-400 transition-colors active:scale-[0.98] cursor-pointer">
                  <span>Start free</span>
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                </button>
              </Link>
              <Link href="/oa" className="w-full">
                <button className="w-full inline-flex items-center justify-between whitespace-nowrap h-13 px-6 rounded-full font-semibold text-sm sm:text-base text-foreground bg-card hover:bg-muted/70 border border-border transition-colors active:scale-[0.98] cursor-pointer">
                  <span>Try mock OA</span>
                  <ArrowRight className="size-4 text-muted-foreground" />
                </button>
              </Link>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
