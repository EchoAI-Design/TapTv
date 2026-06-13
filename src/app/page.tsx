"use client";

import { BodyScroll } from "@/components/landing/BodyScroll";
import { HomePortal } from "@/components/landing/HomePortal";

export default function LandingPage() {
  return (
    <main className="relative min-h-screen bg-[var(--bg-base)]">
      <BodyScroll />
      <HomePortal />
    </main>
  );
}
