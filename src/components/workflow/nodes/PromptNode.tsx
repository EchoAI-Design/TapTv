"use client";

import { Wand2 } from "lucide-react";
import { ParamFields, ResultPreview, type NodeBodyProps } from "./NodeParts";
import { useWorkflowStore } from "@/stores/useWorkflowStore";
import { mockProvider } from "@/lib/ai/providers/mockProvider";
import { useState } from "react";
import { cn } from "@/lib/utils";

export function PromptNode({ id, data }: NodeBodyProps) {
  const update = useWorkflowStore((s) => s.updateNodeParam);
  const [busy, setBusy] = useState(false);
  const enhance = async () => {
    setBusy(true);
    const out = await mockProvider.enhancePrompt({ prompt: (data.params.positive as string) || "" });
    update(id, "positive", out);
    setBusy(false);
  };
  return (
    <>
      <ParamFields id={id} data={data} />
      <button
        onClick={enhance}
        disabled={busy || !data.params.positive}
        className="mt-0.5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-white/8 py-1.5 text-[10px] text-white/75 transition-colors hover:bg-white/14 disabled:opacity-40"
      >
        <Wand2 className={cn("h-3 w-3", busy && "animate-pulse")} />
        {busy ? "Enhancing…" : "Enhance Prompt"}
      </button>
      <ResultPreview data={data} />
    </>
  );
}
