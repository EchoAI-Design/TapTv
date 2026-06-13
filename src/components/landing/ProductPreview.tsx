"use client";

import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { useRef } from "react";
import { Sparkles, Wand2, Film, Image as ImageIcon, Play, Cpu } from "lucide-react";
import { mockImage } from "@/lib/ai/mockAssets";

function MiniNode({
  icon: Icon,
  title,
  accent,
  status,
  className,
}: {
  icon: typeof Sparkles;
  title: string;
  accent: string;
  status?: string;
  className?: string;
}) {
  return (
    <div
      className={`glass-strong absolute w-[132px] rounded-xl p-2.5 shadow-soft ${className ?? ""}`}
    >
      <div className="flex items-center gap-1.5">
        <span className="grid h-5 w-5 place-items-center rounded-md" style={{ background: accent + "22" }}>
          <Icon className="h-3 w-3" style={{ color: accent }} />
        </span>
        <span className="text-[11px] font-medium text-white/85">{title}</span>
      </div>
      <div className="mt-2 h-9 rounded-md bg-white/5" />
      {status && (
        <div className="mt-1.5 flex items-center gap-1">
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: accent }} />
          <span className="text-[9px] text-white/45">{status}</span>
        </div>
      )}
    </div>
  );
}

export function ProductPreview() {
  const ref = useRef<HTMLDivElement>(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rx = useSpring(useTransform(my, [-0.5, 0.5], [6, -6]), { stiffness: 150, damping: 18 });
  const ry = useSpring(useTransform(mx, [-0.5, 0.5], [-8, 8]), { stiffness: 150, damping: 18 });

  const onMove = (e: React.MouseEvent) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    mx.set((e.clientX - rect.left) / rect.width - 0.5);
    my.set((e.clientY - rect.top) / rect.height - 0.5);
  };
  const onLeave = () => {
    mx.set(0);
    my.set(0);
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      style={{ rotateX: rx, rotateY: ry, transformPerspective: 1400 }}
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, delay: 0.2 }}
      className="glass-strong relative mx-auto w-full max-w-5xl overflow-hidden rounded-3xl p-2 shadow-float"
    >
      {/* faux topbar */}
      <div className="flex items-center gap-2 px-3 py-2">
        <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
        <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
        <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
        <div className="ml-3 flex items-center gap-1.5 rounded-md bg-white/5 px-2 py-1 text-[11px] text-white/45">
          <Cpu className="h-3 w-3 text-[var(--violet)]" /> Untitled Project - auto-saved
        </div>
        <div className="ml-auto flex gap-1.5">
          <span className="rounded-md bg-white/5 px-2 py-1 text-[11px] text-white/45">Magic Canvas</span>
          <span className="rounded-md btn-accent px-2 py-1 text-[11px]">Workflow</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 lg:grid-cols-2">
        {/* left: infinite canvas */}
        <div className="relative h-[300px] overflow-hidden rounded-2xl dotgrid sm:h-[360px]">
          <div className="aurora opacity-40" />
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.5 }}
            className="glass absolute left-6 top-8 w-36 overflow-hidden rounded-xl shadow-soft"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={mockImage("hero-product-shot", 320, 200)} alt="" className="h-24 w-full object-cover" />
            <div className="px-2 py-1.5 text-[10px] text-white/55">Product hero - 16:9</div>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.65 }}
            className="glass absolute bottom-8 left-12 w-32 overflow-hidden rounded-xl shadow-soft"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={mockImage("moodboard-ref", 280, 180)} alt="" className="h-20 w-full object-cover" />
          </motion.div>
          <motion.div
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.8 }}
            className="glass-strong absolute right-5 top-12 w-40 rounded-xl p-2.5 shadow-soft"
          >
            <div className="flex items-center gap-1.5 text-[11px] text-white/80">
              <Sparkles className="h-3 w-3 text-[var(--violet)]" /> Prompt
            </div>
            <div className="mt-1.5 space-y-1">
              <div className="h-1.5 w-full rounded bg-white/10" />
              <div className="h-1.5 w-4/5 rounded bg-white/10" />
              <div className="h-1.5 w-3/5 rounded bg-white/8" />
            </div>
            <div className="mt-2 flex gap-1">
              <span className="rounded bg-[var(--violet)]/20 px-1.5 py-0.5 text-[9px] text-[var(--violet)]">cinematic</span>
              <span className="rounded bg-white/8 px-1.5 py-0.5 text-[9px] text-white/55">16:9</span>
            </div>
          </motion.div>
        </div>

        {/* right: node workflow */}
        <div className="relative h-[300px] overflow-hidden rounded-2xl dotgrid sm:h-[360px]">
          <svg className="absolute inset-0 h-full w-full" aria-hidden>
            <path d="M150 80 C 210 80, 200 150, 260 150" stroke="var(--h-image)" strokeWidth="1.6" fill="none" opacity="0.5" />
            <path d="M150 250 C 215 250, 205 170, 260 170" stroke="var(--h-text)" strokeWidth="1.6" fill="none" opacity="0.5" />
          </svg>
          <MiniNode icon={Sparkles} title="Prompt" accent="var(--h-image)" className="left-4 top-12" />
          <MiniNode icon={ImageIcon} title="Image Gen" accent="var(--h-image)" status="success" className="right-6 top-[120px]" />
          <MiniNode icon={Wand2} title="Text" accent="var(--h-text)" className="left-4 bottom-10" />
          <motion.div
            animate={{ opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="glass-strong absolute bottom-12 right-5 w-[132px] rounded-xl p-2.5 shadow-soft"
          >
            <div className="flex items-center gap-1.5">
              <span className="grid h-5 w-5 place-items-center rounded-md bg-[var(--h-video)]/20">
                <Film className="h-3 w-3 text-[var(--h-video)]" />
              </span>
              <span className="text-[11px] font-medium text-white/85">To Video</span>
            </div>
            <div className="mt-2 grid h-9 place-items-center rounded-md bg-white/5">
              <Play className="h-3.5 w-3.5 text-white/60" />
            </div>
            <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white/10">
              <motion.div
                className="h-full rounded-full bg-[var(--h-video)]"
                animate={{ width: ["10%", "80%", "10%"] }}
                transition={{ duration: 2.4, repeat: Infinity }}
              />
            </div>
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
}
