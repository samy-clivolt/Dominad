"use client";

import { LANDING_COPY } from "@/lib/landing/copywriting";

export function HeroSection() {
  return (
    <div className="text-center space-y-4 mb-8">
      <h1 className="text-5xl sm:text-6xl md:text-7xl font-bold tracking-tight">
        {LANDING_COPY.hero.headline}
      </h1>
      <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto">
        {LANDING_COPY.hero.subheadline}
      </p>
    </div>
  );
}
