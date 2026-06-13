"use client";

import { motion } from "framer-motion";
import {
  Infinity as InfinityIcon,
  Workflow,
  Clapperboard,
  LayoutGrid,
  Library,
  Users,
  Film,
  ShoppingBag,
  Megaphone,
  Sparkles,
  Palette,
  Share2,
} from "lucide-react";
import { Logo } from "@/components/brand/Logo";

const FEATURES = [
  {
    icon: InfinityIcon,
    title: "Infinite Canvas",
    desc: "Drop images, prompts, references and results onto an endless workspace and arrange ideas spatially.",
  },
  {
    icon: Workflow,
    title: "Node Workflow",
    desc: "Wire typed nodes into reusable pipelines with live status, progress and inline previews.",
  },
  {
    icon: Clapperboard,
    title: "AI Video Pipeline",
    desc: "Go from prompt to image to motion with image-to-video and text-to-video in one flow.",
  },
  {
    icon: LayoutGrid,
    title: "Prompt to Storyboard",
    desc: "Turn a single idea into scripts, shots and consistent characters before you render.",
  },
  {
    icon: Library,
    title: "Asset Library",
    desc: "Every generation is versioned, searchable, favoritable and ready to reuse downstream.",
  },
  {
    icon: Users,
    title: "Team-ready",
    desc: "Shared projects, credits and a provider-agnostic architecture built to scale.",
  },
];

const USE_CASES = [
  { icon: Film, label: "Short Video" },
  { icon: Megaphone, label: "Advertising" },
  { icon: ShoppingBag, label: "E-commerce" },
  { icon: Sparkles, label: "AI Animation" },
  { icon: Palette, label: "Brand Visuals" },
  { icon: Share2, label: "Social Content" },
];

export function Features() {
  return (
    <section className="relative mx-auto max-w-6xl px-6 py-24">
      <div className="mx-auto max-w-2xl text-center">
        <span className="rounded-full glass-soft px-3 py-1 text-xs text-white/55">
          One workspace, every modality
        </span>
        <h2 className="mt-5 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
          A creative studio that thinks in <span className="grad-text">canvases and pipelines</span>
        </h2>
        <p className="mt-4 text-white/55">
          Sketch freely on an infinite canvas, then formalize the winning idea into a repeatable node workflow.
        </p>
      </div>

      <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((f, i) => (
          <motion.div
            key={f.title}
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.5, delay: i * 0.05 }}
            whileHover={{ y: -4 }}
            className="group glass relative overflow-hidden rounded-2xl p-6"
          >
            <div className="absolute -right-10 -top-10 h-28 w-28 rounded-full bg-[var(--violet)]/10 blur-2xl transition-opacity group-hover:opacity-100" />
            <div className="grid h-11 w-11 place-items-center rounded-xl glass-strong">
              <f.icon className="h-5 w-5 text-[var(--violet)]" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-white/90">{f.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-white/50">{f.desc}</p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

export function UseCases() {
  return (
    <section className="relative mx-auto max-w-6xl px-6 pb-24">
      <div className="glass relative overflow-hidden rounded-3xl px-8 py-12">
        <div className="aurora opacity-30" />
        <div className="relative text-center">
          <h2 className="text-2xl font-semibold text-white sm:text-3xl">Built for every kind of creator</h2>
          <p className="mx-auto mt-3 max-w-xl text-white/55">
            From scroll-stopping social clips to polished brand campaigns, Auralis adapts to your workflow.
          </p>
        </div>
        <div className="relative mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {USE_CASES.map((u, i) => (
            <motion.div
              key={u.label}
              initial={{ opacity: 0, scale: 0.95 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.05 }}
              className="glass-soft flex flex-col items-center gap-3 rounded-2xl px-4 py-6 text-center transition-colors hover:bg-white/8"
            >
              <u.icon className="h-6 w-6 text-white/70" />
              <span className="text-sm text-white/70">{u.label}</span>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-white/8 px-6 py-12">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-8 sm:flex-row">
        <div className="max-w-xs">
          <Logo />
          <p className="mt-3 text-sm text-white/45">
            The infinite AI creation canvas for images, videos and stories.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-12 text-sm">
          {[
            { h: "Product", items: ["Canvas", "Workflow", "Templates", "Pricing"] },
            { h: "Resources", items: ["Docs", "Community", "Changelog", "Status"] },
            { h: "Company", items: ["About", "Careers", "Privacy", "Terms"] },
          ].map((col) => (
            <div key={col.h}>
              <div className="mb-3 text-xs font-medium uppercase tracking-wider text-white/40">{col.h}</div>
              <ul className="space-y-2">
                {col.items.map((it) => (
                  <li key={it}>
                    <a href="#" className="text-white/55 transition-colors hover:text-white">
                      {it}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="mx-auto mt-10 max-w-6xl border-t border-white/8 pt-6 text-xs text-white/35">
        {new Date().getFullYear()} Auralis Studio. Crafted for creators. All visuals generated locally for demo.
      </div>
    </footer>
  );
}
