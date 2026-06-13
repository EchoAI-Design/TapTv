"use client";

import { useState } from "react";
import { Sparkles, Wand2, Play } from "lucide-react";
import type { AspectRatio, CanvasObject, PromptData } from "@/types";
import { ModelSelector } from "@/components/ui/ModelSelector";
import { useCanvasStore } from "@/stores/useCanvasStore";
import { runCanvasGeneration } from "@/lib/canvas/generate";
import { mockProvider } from "@/lib/ai/providers/mockProvider";
import { cn } from "@/lib/utils";

const ASPECTS: AspectRatio[] = ["1:1", "16:9", "9:16", "4:3", "3:4", "21:9"];
const STYLE_PRESETS = ["cinematic", "product", "neon", "editorial", "3d render", "anime"];
const CAMERAS = ["static", "dolly in", "pan left", "orbit", "crane up"];

export function PromptCard({ object }: { object: CanvasObject }) {
  const update = useCanvasStore((s) => s.updateObject);
  const [enhancing, setEnhancing] = useState(false);
  const p = object.prompt as PromptData;

  const setPrompt = (patch: Partial<PromptData>) =>
    update(object.id, { prompt: { ...p, ...patch } });

  const toggleTag = (tag: string) =>
    setPrompt({
      styleTags: p.styleTags.includes(tag)
        ? p.styleTags.filter((t) => t !== tag)
        : [...p.styleTags, tag],
    });

  const enhance = async () => {
    setEnhancing(true);
    const enhanced = await mockProvider.enhancePrompt({
      prompt: p.positive,
      style: p.styleTags[0],
    });
    setPrompt({ positive: enhanced });
    setEnhancing(false);
  };

  return (
    <div className="flex h-full flex-col gap-2 p-3">
      <div className="flex items-center gap-1.5 text-xs font-medium text-white/85">
        <Sparkles className="h-3.5 w-3.5 text-[var(--violet)]" />
        Prompt
        <button
          onClick={enhance}
          disabled={enhancing || !p.positive}
          className="ml-auto inline-flex items-center gap-1 rounded-md bg-white/8 px-1.5 py-0.5 text-[10px] text-white/70 transition-colors hover:bg-white/14 disabled:opacity-40"
          title="Enhance prompt"
        >
          <Wand2 className={cn("h-3 w-3", enhancing && "animate-pulse")} />
          {enhancing ? "Enhancing" : "Enhance"}
        </button>
      </div>

      <textarea
        value={p.positive}
        onChange={(e) => setPrompt({ positive: e.target.value })}
        placeholder="Describe what you want to create…"
        className="min-h-[52px] flex-1 resize-none rounded-lg bg-black/30 p-2 text-xs text-white/85 outline-none ring-1 ring-white/8 placeholder:text-white/30 focus:ring-[var(--violet)]/40"
        onPointerDown={(e) => e.stopPropagation()}
      />
      <input
        value={p.negative}
        onChange={(e) => setPrompt({ negative: e.target.value })}
        placeholder="Negative (optional)"
        className="rounded-lg bg-black/20 px-2 py-1.5 text-[11px] text-white/70 outline-none ring-1 ring-white/8 placeholder:text-white/25 focus:ring-[var(--status-error)]/30"
        onPointerDown={(e) => e.stopPropagation()}
      />

      <div className="flex flex-wrap gap-1">
        {STYLE_PRESETS.map((tag) => (
          <button
            key={tag}
            onClick={() => toggleTag(tag)}
            className={cn(
              "rounded-full px-2 py-0.5 text-[10px] transition-colors",
              p.styleTags.includes(tag)
                ? "bg-[var(--violet)]/25 text-[var(--violet)] ring-1 ring-[var(--violet)]/40"
                : "bg-white/6 text-white/55 hover:bg-white/10",
            )}
          >
            {tag}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        <select
          value={p.aspect}
          onChange={(e) => setPrompt({ aspect: e.target.value as AspectRatio })}
          onPointerDown={(e) => e.stopPropagation()}
          className="rounded-lg bg-black/30 px-2 py-1.5 text-[11px] text-white/80 outline-none ring-1 ring-white/8"
        >
          {ASPECTS.map((a) => (
            <option key={a} value={a} className="bg-[var(--bg-2)]">
              {a}
            </option>
          ))}
        </select>
        <select
          value={p.camera}
          onChange={(e) => setPrompt({ camera: e.target.value })}
          onPointerDown={(e) => e.stopPropagation()}
          className="rounded-lg bg-black/30 px-2 py-1.5 text-[11px] text-white/80 outline-none ring-1 ring-white/8"
        >
          {CAMERAS.map((c) => (
            <option key={c} value={c} className="bg-[var(--bg-2)]">
              {c}
            </option>
          ))}
        </select>
      </div>

      <ModelSelector
        value={p.model}
        onChange={(model) => setPrompt({ model })}
        capability="image"
        compact
      />

      <button
        onClick={() => runCanvasGeneration(object)}
        disabled={!p.positive.trim()}
        className="btn-accent mt-0.5 inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium disabled:opacity-40"
      >
        <Play className="h-3.5 w-3.5" />
        Generate
      </button>
    </div>
  );
}
