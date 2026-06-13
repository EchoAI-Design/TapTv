"use client";

import { useState } from "react";
import {
  ImageIcon,
  Play,
  Upload,
  Sparkles,
  Layers,
  Loader2,
  AudioLines,
  type LucideIcon,
} from "lucide-react";
import type { NodeBodyProps } from "./NodeParts";
import { useWorkflowStore } from "@/stores/useWorkflowStore";
import { aspectCss } from "@/lib/workflow/aspect";
import type { WorkflowNodeType } from "@/types";
import { cn } from "@/lib/utils";

interface Suggestion {
  label: string;
  icon: LucideIcon;
  type: WorkflowNodeType;
  params?: Record<string, unknown>;
}

const IMAGE_SUGGESTIONS: Suggestion[] = [
  { label: "图生图", icon: Upload, type: "image-to-image", params: { prompt: "restyle this image" } },
  { label: "图片高清", icon: Sparkles, type: "upscale" },
];

const VIDEO_SUGGESTIONS: Suggestion[] = [
  { label: "首尾帧生成视频", icon: Layers, type: "image-to-video", params: { camera: "orbit" } },
  { label: "首帧生成视频", icon: Sparkles, type: "image-to-video", params: { camera: "dolly in" } },
];

/** LibTV-style media node (图片节点 / 视频节点). */
export function MediaCard({ id, data }: NodeBodyProps) {
  const update = useWorkflowStore((s) => s.updateNodeData);
  const addConnectedNode = useWorkflowStore((s) => s.addConnectedNode);
  const [editing, setEditing] = useState(false);

  const isVideo = data.type === "video" || data.type === "output-video";
  const isAudio = data.type === "audio";
  const src = (data.params.src as string) || data.result?.src;
  const aspect = (data.params.aspect as string) ?? (isVideo ? "16:9" : "9:16");
  const running = data.status === "running";
  const suggestions = isVideo ? VIDEO_SUGGESTIONS : IMAGE_SUGGESTIONS;

  return (
    <div className="w-full">
      {/* title row */}
      <div className="flex items-center gap-1.5 px-2.5 py-2">
        {isVideo ? (
          <Play className="h-3.5 w-3.5 shrink-0 fill-white/55 text-white/55" />
        ) : (
          <ImageIcon className="h-3.5 w-3.5 shrink-0 text-white/45" />
        )}
        {editing ? (
          <input
            autoFocus
            value={data.label}
            onChange={(e) => update(id, { label: e.target.value })}
            onBlur={() => setEditing(false)}
            onKeyDown={(e) => e.key === "Enter" && setEditing(false)}
            className="nodrag min-w-0 flex-1 rounded bg-black/40 px-1 text-[11px] text-white/90 outline-none ring-1 ring-white/15"
          />
        ) : (
          <button
            onDoubleClick={() => setEditing(true)}
            className="min-w-0 flex-1 truncate text-left text-[11px] font-medium text-white/80"
            title="双击重命名"
          >
            {data.label}
          </button>
        )}
      </div>

      {/* media body */}
      <div
        className="relative overflow-hidden bg-[#161616]"
        style={{ aspectRatio: isAudio ? "16 / 6" : aspectCss(aspect) }}
      >
        {src ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={data.label} className="h-full w-full object-cover" />
            {isVideo && (
              <div className="absolute inset-0 grid place-items-center">
                <span className="grid h-12 w-12 place-items-center rounded-full bg-black/45 backdrop-blur-sm">
                  <Play className="h-5 w-5 fill-white/90 text-white/90" />
                </span>
              </div>
            )}
          </>
        ) : (
          <div className="flex h-full flex-col">
            {/* centered placeholder icon */}
            <div className="grid flex-1 place-items-center">
              {running ? (
                <div className="flex flex-col items-center gap-2 text-white/45">
                  <Loader2 className="h-7 w-7 animate-spin text-[var(--status-run)]" />
                  <span className="text-[10px]">生成中 {data.progress}%</span>
                </div>
              ) : isAudio ? (
                <AudioLines className="h-9 w-9 text-white/20" />
              ) : isVideo ? (
                <Play className="h-12 w-12 fill-white/15 text-white/15" />
              ) : (
                <ImageIcon className="h-12 w-12 text-white/15" />
              )}
            </div>

            {/* suggestions */}
            {!running && (
              <div className="px-3 pb-3">
                <div className="mb-1.5 text-[11px] text-white/35">尝试：</div>
                <div className="space-y-1">
                  {suggestions.map((s) => (
                    <button
                      key={s.label}
                      onClick={() => addConnectedNode(id, s.type, s.params)}
                      className="nodrag flex w-full items-center gap-2 rounded-lg px-1 py-1 text-left text-[12px] text-white/80 transition-colors hover:bg-white/8 hover:text-white"
                    >
                      <s.icon className="h-3.5 w-3.5 shrink-0 text-white/55" />
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {running && src && (
          <div className="absolute inset-x-0 bottom-0 h-1 bg-white/10">
            <div className={cn("h-full bg-[var(--status-run)] transition-all")} style={{ width: `${data.progress}%` }} />
          </div>
        )}
      </div>
    </div>
  );
}
