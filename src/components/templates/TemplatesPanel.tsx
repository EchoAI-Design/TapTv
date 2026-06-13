"use client";

import { Layers, ArrowRight } from "lucide-react";
import { PanelHeader } from "@/components/assets/AssetLibrary";
import { mockImage } from "@/lib/ai/mockAssets";
import { TEMPLATES } from "@/lib/templates";

export function TemplatesPanel() {
  return (
    <div className="flex h-full flex-col">
      <PanelHeader title="Templates" subtitle="Start fast" />
      <div className="flex-1 space-y-2 overflow-y-auto px-3 pb-4">
        {TEMPLATES.map((t, i) => (
          <button
            key={t.id}
            onClick={t.run}
            className="group flex w-full items-center gap-3 overflow-hidden rounded-xl glass-soft p-2 text-left transition-colors hover:bg-white/8"
          >
            <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={mockImage(t.seed + i, 120, 120)} alt="" className="h-full w-full object-cover" />
              <div className="absolute inset-0 grid place-items-center bg-black/35">
                <t.icon className="h-5 w-5 text-white/90" />
              </div>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1 text-xs font-medium text-white/90">
                {t.title}
              </div>
              <div className="truncate text-[10px] text-white/45">{t.desc}</div>
            </div>
            <ArrowRight className="h-4 w-4 text-white/30 transition-transform group-hover:translate-x-0.5" />
          </button>
        ))}
      </div>
      <div className="border-t border-white/8 px-3 py-2 text-[10px] text-white/35">
        <Layers className="mr-1 inline h-3 w-3" />
        Templates apply instantly to your workspace.
      </div>
    </div>
  );
}
