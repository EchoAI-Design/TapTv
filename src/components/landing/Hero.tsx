"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUp,
  Film,
  Image as ImageIcon,
  Layers3,
  Megaphone,
  Play,
  ShoppingBag,
  Sparkles,
  Wand2,
  Workflow,
} from "lucide-react";
import { ProductPreview } from "@/components/landing/ProductPreview";

const QUICK_STARTS = [
  { id: "short", label: "Short video concept", icon: Film },
  { id: "poster", label: "Premium poster", icon: ImageIcon },
  { id: "story", label: "Prompt to storyboard", icon: Layers3 },
  { id: "ad", label: "Product ad pipeline", icon: ShoppingBag },
  { id: "brand", label: "Brand visual system", icon: Megaphone },
  { id: "style", label: "Reference style transfer", icon: Wand2 },
];

const PROOF_POINTS = [
  "Infinite spatial canvas",
  "Typed workflow nodes",
  "Mock providers ready for real APIs",
];

export function LandingHero() {
  const router = useRouter();
  const [prompt, setPrompt] = useState("");

  const start = (seed?: string) => {
    const value = (seed ?? prompt).trim();
    router.push(value ? `/studio?prompt=${encodeURIComponent(value)}` : "/studio");
  };

  return (
    <section className="relative overflow-hidden px-6 pb-28 pt-28 sm:pt-36">
      <div className="aurora" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[720px] bg-[radial-gradient(circle_at_50%_0%,rgba(139,125,255,0.18),transparent_48%)]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />

      <div className="relative mx-auto max-w-6xl">
        <div className="mx-auto max-w-3xl text-center">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="mx-auto inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-white/55 shadow-soft backdrop-blur-xl"
          >
            <Sparkles className="h-3.5 w-3.5 text-[var(--violet)]" />
            Multimodal AI studio for serious creative teams
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.06 }}
            className="mt-6 text-balance text-5xl font-semibold tracking-tight text-white sm:text-6xl lg:text-7xl"
          >
            Create images, videos and stories on an{" "}
            <span className="grad-text">infinite AI canvas.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.12 }}
            className="mx-auto mt-5 max-w-2xl text-base leading-7 text-white/56 sm:text-lg"
          >
            Auralis Studio combines a Lovart-style magic canvas with a typed node workflow
            editor for prompts, images, storyboards, video pipelines, audio and reusable
            team assets.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.18 }}
            className="glass-strong mx-auto mt-8 max-w-2xl rounded-2xl p-2 text-left shadow-float"
          >
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  start();
                }
              }}
              rows={2}
              placeholder="Describe a launch video, product poster, storyboard, character set..."
              className="max-h-36 min-h-[58px] w-full resize-none bg-transparent px-3 py-2 text-sm text-white/90 outline-none placeholder:text-white/32"
            />
            <div className="flex flex-col gap-3 border-t border-white/8 px-1.5 pb-1 pt-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                {PROOF_POINTS.map((item) => (
                  <span
                    key={item}
                    className="rounded-full bg-white/[0.06] px-2.5 py-1 text-[11px] text-white/50"
                  >
                    {item}
                  </span>
                ))}
              </div>
              <button
                onClick={() => start()}
                className="btn-accent inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-transform active:scale-95"
              >
                Start Creating
                <ArrowUp className="h-4 w-4" />
              </button>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.24 }}
            className="mt-4 flex flex-wrap items-center justify-center gap-2"
          >
            {QUICK_STARTS.map((item) => (
              <button
                key={item.id}
                onClick={() => start(item.label)}
                className="group inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs text-white/62 transition-colors hover:border-white/20 hover:bg-white/[0.08] hover:text-white"
              >
                <item.icon className="h-3.5 w-3.5 text-[var(--violet)] transition-transform group-hover:scale-110" />
                {item.label}
              </button>
            ))}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="mt-7 flex items-center justify-center gap-3"
          >
            <button
              onClick={() => start("Build a cinematic product ad workflow from script to video export")}
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.06] px-4 py-2 text-sm text-white/75 transition-colors hover:bg-white/[0.1] hover:text-white"
            >
              <Workflow className="h-4 w-4 text-[var(--cyan)]" />
              View Workflow Demo
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              onClick={() => start("Create a 9:16 AI fashion film with storyboard and motion")}
              className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm text-white/55 transition-colors hover:bg-white/[0.06] hover:text-white"
            >
              <Play className="h-4 w-4" />
              Try video pipeline
            </button>
          </motion.div>
        </div>

        <div className="relative mt-16">
          <div className="pointer-events-none absolute -inset-x-8 top-16 h-40 bg-gradient-to-r from-[var(--violet)]/10 via-[var(--cyan)]/10 to-[var(--blue)]/10 blur-3xl" />
          <ProductPreview />
        </div>

        <div className="mx-auto mt-10 grid max-w-4xl grid-cols-3 gap-3 text-center">
          {[
            ["Canvas-first", "Freeform ideation and asset placement"],
            ["Workflow-ready", "Reusable generation chains with previews"],
            ["Provider-neutral", "Mock today, FAL/OpenAI/Kling/Veo tomorrow"],
          ].map(([title, text]) => (
            <div key={title} className="rounded-2xl border border-white/8 bg-white/[0.035] px-4 py-4">
              <div className="text-sm font-medium text-white/82">{title}</div>
              <div className="mt-1 text-xs leading-5 text-white/42">{text}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
