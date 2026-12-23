'use client';

import { useQuery } from '@tanstack/react-query';
import { dashboardQueries } from '@/lib/queries/dashboard';
import { Footer } from '@/components/shell/Footer';
import { Navbar } from '@/components/ui/navbar';
import { HeroExecutive } from '@/components/landing/HeroExecutive';
import { ScrollProgress } from '@/components/ui/scroll-progress';
import { ScrollReveal } from '@/components/ui/scroll-reveal';
import { StickyScrollSection } from '@/components/ui/sticky-scroll-section';
import { SmoothScrollProvider } from '@/components/providers/SmoothScrollProvider';

// Landing Page Modular Components & Constant Data
import { getPlatformModules } from '@/components/landing/landing-data';
import { LandingStats } from '@/components/landing/LandingStats';
import { CompanyMarquee } from '@/components/landing/CompanyMarquee';
import { ComparisonSection } from '@/components/landing/ComparisonSection';
import { PlacementLoopSection } from '@/components/landing/PlacementLoopSection';
import { InteractiveWorkspaceSection } from '@/components/landing/InteractiveWorkspaceSection';
import { FaqSection } from '@/components/landing/FaqSection';
import { CtaSection } from '@/components/landing/CtaSection';
import { MobileStickyCta } from '@/components/landing/MobileStickyCta';

export function LandingPageClient() {
  const { data: statsData } = useQuery(dashboardQueries.globalStats());
  const liveStats = {
    variations: statsData?.variationCount || '172',
    problems: statsData?.problemCount || '870+',
    topics: String(statsData?.topicCount || 5),
  };

  const platformModules = getPlatformModules(liveStats);

  return (
    <SmoothScrollProvider>
      <div className="min-h-screen bg-background text-foreground font-sans selection:bg-emerald-500/20 selection:text-emerald-500 overflow-x-clip">
        {/* 1. Viewport Top Scroll Progress Bar */}
        <ScrollProgress />

        {/* 2. Floating Navbar */}
        <Navbar />

        {/* 3. Flagship Executive Hero with Interactive OA Console */}
        <HeroExecutive />

        {/* 4. Tier-1 Company OA Target Marquee */}
        <CompanyMarquee />

        {/* 5. Live Telemetry Stats Strip */}
        <LandingStats liveStats={liveStats} />

        {/* 6. Curated Curriculum Architecture Scrollytelling */}
        <section id="features" className="py-20 relative">
          <ScrollReveal direction="up" delay={0.1}>
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mb-12 space-y-2.5">
              <h2 className="text-3xl sm:text-5xl font-bold tracking-tight text-foreground">
                Four pillars. One system.
              </h2>
              <p className="text-muted-foreground text-base sm:text-lg max-w-xl">
                Everything you need for OAs and technical rounds.
              </p>
            </div>
          </ScrollReveal>

          <StickyScrollSection items={platformModules} />
        </section>

        {/* 7. Comparison: Random Grind vs Pattern Intuition */}
        <div className="content-visibility-auto">
          <ComparisonSection />
        </div>

        {/* 8. The 4-Step Placement Loop Pipeline */}
        <div className="content-visibility-auto">
          <PlacementLoopSection />
        </div>

        {/* 9. Multi-Language Interactive Workspace Cockpit */}
        <div className="content-visibility-auto">
          <InteractiveWorkspaceSection />
        </div>

        {/* 10. Interactive Frequently Asked Questions */}
        <div className="content-visibility-auto">
          <FaqSection />
        </div>

        {/* 11. Closing Call To Action Section */}
        <div className="content-visibility-auto">
          <CtaSection />
        </div>

        {/* 12. Glassmorphic Footer (Callout hidden here to avoid double-CTA collision with CtaSection) */}
        <Footer variant="public" showCallout={false} />

        {/* 13. Mobile-Only Sticky Bottom CTA */}
        <MobileStickyCta />
      </div>
    </SmoothScrollProvider>
  );
}
