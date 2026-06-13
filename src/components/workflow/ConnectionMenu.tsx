"use client";

import { useState, useCallback } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import {
  FileText,
  ImageIcon,
  Video,
  AudioLines,
  Globe,
  ImagePlus,
  Scissors,
  type LucideIcon,
} from "lucide-react";
import type { WorkflowNodeType } from "@/types";

interface ConnectionOption {
  nodeType: WorkflowNodeType;
  icon: LucideIcon;
  label: string;
  description?: string;
  badge?: string;
}

export interface ConnectionMenuAnchor {
  x: number;
  y: number;
}

export type ConnectionDirection = "outgoing" | "incoming";

const CONNECTION_MAP: Record<string, ConnectionOption[]> = {
  text: [
    { nodeType: "text", icon: FileText, label: "文本生成", description: "脚本、广告词、品牌文案" },
    { nodeType: "image-generate", icon: ImageIcon, label: "图片生成" },
    { nodeType: "text-to-video", icon: Video, label: "视频生成" },
    { nodeType: "audio-generate", icon: AudioLines, label: "音频" },
    { nodeType: "storyboard", icon: Globe, label: "3D 世界", badge: "Beta" },
  ],
  prompt: [
    { nodeType: "image-generate", icon: ImageIcon, label: "图片生成" },
    { nodeType: "text-to-video", icon: Video, label: "视频生成" },
    { nodeType: "audio-generate", icon: AudioLines, label: "音频" },
    { nodeType: "storyboard", icon: Globe, label: "3D 世界", badge: "Beta" },
  ],
  image: [
    { nodeType: "text", icon: FileText, label: "文本生成", description: "脚本、广告词、品牌文案" },
    { nodeType: "image-generate", icon: ImageIcon, label: "图片生成" },
    { nodeType: "text-to-video", icon: Video, label: "视频生成" },
    { nodeType: "image-to-image", icon: ImagePlus, label: "图片编辑器" },
    { nodeType: "storyboard", icon: Globe, label: "3D 世界", badge: "Beta" },
  ],
  "image-generate": [
    { nodeType: "text", icon: FileText, label: "文本生成", description: "脚本、广告词、品牌文案" },
    { nodeType: "image-generate", icon: ImageIcon, label: "图片生成" },
    { nodeType: "text-to-video", icon: Video, label: "视频生成" },
    { nodeType: "image-to-image", icon: ImagePlus, label: "图片编辑器" },
    { nodeType: "storyboard", icon: Globe, label: "3D 世界", badge: "Beta" },
  ],
  "image-to-image": [
    { nodeType: "text", icon: FileText, label: "文本生成", description: "脚本、广告词、品牌文案" },
    { nodeType: "image-generate", icon: ImageIcon, label: "图片生成" },
    { nodeType: "text-to-video", icon: Video, label: "视频生成" },
    { nodeType: "image-to-image", icon: ImagePlus, label: "图片编辑器" },
    { nodeType: "storyboard", icon: Globe, label: "3D 世界", badge: "Beta" },
  ],
  reference: [
    { nodeType: "text", icon: FileText, label: "文本生成", description: "脚本、广告词、品牌文案" },
    { nodeType: "image-generate", icon: ImageIcon, label: "图片生成" },
    { nodeType: "text-to-video", icon: Video, label: "视频生成" },
    { nodeType: "image-to-image", icon: ImagePlus, label: "图片编辑器" },
    { nodeType: "storyboard", icon: Globe, label: "3D 世界", badge: "Beta" },
  ],
  video: [
    { nodeType: "text", icon: FileText, label: "文本生成", description: "脚本、广告词、品牌文案" },
    { nodeType: "image-to-video", icon: Scissors, label: "视频编辑" },
    { nodeType: "storyboard", icon: Globe, label: "3D 世界", badge: "Beta" },
  ],
  "text-to-video": [
    { nodeType: "text", icon: FileText, label: "文本生成", description: "脚本、广告词、品牌文案" },
    { nodeType: "image-to-video", icon: Scissors, label: "视频编辑" },
    { nodeType: "storyboard", icon: Globe, label: "3D 世界", badge: "Beta" },
  ],
  "image-to-video": [
    { nodeType: "text", icon: FileText, label: "文本生成", description: "脚本、广告词、品牌文案" },
    { nodeType: "image-to-video", icon: Scissors, label: "视频编辑" },
    { nodeType: "storyboard", icon: Globe, label: "3D 世界", badge: "Beta" },
  ],
  audio: [
    { nodeType: "text", icon: FileText, label: "文本生成", description: "脚本、广告词、品牌文案" },
    { nodeType: "text-to-video", icon: Video, label: "视频生成" },
    { nodeType: "storyboard", icon: Globe, label: "3D 世界", badge: "Beta" },
  ],
  "audio-generate": [
    { nodeType: "text", icon: FileText, label: "文本生成", description: "脚本、广告词、品牌文案" },
    { nodeType: "text-to-video", icon: Video, label: "视频生成" },
    { nodeType: "storyboard", icon: Globe, label: "3D 世界", badge: "Beta" },
  ],
};

export function getConnectionOptions(nodeType: string): ConnectionOption[] {
  return CONNECTION_MAP[nodeType] ?? [];
}

export function ConnectionMenu({
  side,
  options,
  anchor,
  onSelect,
  onClose,
}: {
  side: "left" | "right";
  options: ConnectionOption[];
  anchor?: ConnectionMenuAnchor;
  onSelect: (type: WorkflowNodeType) => void;
  onClose: () => void;
}) {
  const panelWidth = 220;
  const panelHeight = 288;
  const viewportWidth = typeof window === "undefined" ? 1440 : window.innerWidth;
  const viewportHeight = typeof window === "undefined" ? 900 : window.innerHeight;
  const floatingStyle = anchor
    ? {
        position: "fixed" as const,
        left:
          side === "right"
            ? Math.min(anchor.x + 14, viewportWidth - panelWidth - 12)
            : Math.max(anchor.x - panelWidth - 14, 12),
        top: Math.min(Math.max(anchor.y - 46, 12), viewportHeight - panelHeight - 12),
      }
    : undefined;

  const content = (
    <>
      <div className="fixed inset-0 z-[100]" onClick={onClose} />

      <motion.div
        data-workflow-menu
        initial={{ opacity: 0, scale: 0.95, x: side === "right" ? -8 : 8 }}
        animate={{ opacity: 1, scale: 1, x: 0 }}
        exit={{ opacity: 0, scale: 0.95, x: side === "right" ? -8 : 8 }}
        transition={{ duration: 0.15 }}
        className="absolute z-[110] w-[220px] rounded-2xl p-2 shadow-float backdrop-blur-xl"
        style={{
          backgroundColor: "color-mix(in srgb, #0c0d12 92%, transparent)",
          border: "0.5px solid rgba(255,255,255,0.12)",
          ...(floatingStyle ??
            {
              top: "50%",
              transform: "translateY(-50%)",
              ...(side === "right" ? { left: "calc(100% + 24px)" } : { right: "calc(100% + 24px)" }),
            }),
        }}
      >
        <div className="px-2 pb-1.5 pt-1 text-[11px] font-medium text-white/45">
          引用该节点生成
        </div>
        <div className="space-y-0.5">
          {options.map((opt, i) => (
            <button
              key={opt.label + i}
              onClick={() => onSelect(opt.nodeType)}
              className="group flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-white/8"
            >
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/6 text-white/60 transition-colors group-hover:bg-white/12 group-hover:text-white">
                <opt.icon className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-[13px] font-medium text-white/85 group-hover:text-white">
                    {opt.label}
                  </span>
                  {opt.badge && (
                    <span className="rounded bg-white/8 px-1.5 py-0.5 text-[10px] text-white/40">
                      {opt.badge}
                    </span>
                  )}
                </div>
                {opt.description && (
                  <div className="mt-0.5 truncate text-[11px] text-white/35">
                    {opt.description}
                  </div>
                )}
              </div>
            </button>
          ))}
        </div>
      </motion.div>
    </>
  );

  if (anchor && typeof document !== "undefined") {
    return createPortal(content, document.body);
  }

  return content;
}

export function useConnectionMenu(
  nodeId: string,
  nodeType: string,
  addConnectedNode: (
    sourceId: string,
    type: WorkflowNodeType,
    params?: Record<string, unknown>,
    position?: { x: number; y: number },
    direction?: ConnectionDirection,
  ) => void,
) {
  const [menu, setMenu] = useState<{ side: "left" | "right"; anchor?: ConnectionMenuAnchor } | null>(null);
  const options = getConnectionOptions(nodeType);

  const openMenu = useCallback((side: "left" | "right", anchor?: ConnectionMenuAnchor) => {
    setMenu({ side, anchor });
  }, []);

  const toggleMenu = useCallback(
    (side: "left" | "right", anchor?: ConnectionMenuAnchor) => {
      setMenu((cur) => (cur?.side === side && !anchor ? null : { side, anchor }));
    },
    [],
  );

  const closeMenu = useCallback(() => setMenu(null), []);

  const handleSelect = useCallback(
    (
      type: WorkflowNodeType,
      position?: { x: number; y: number },
      direction?: ConnectionDirection,
    ) => {
      addConnectedNode(nodeId, type, undefined, position, direction);
      setMenu(null);
    },
    [nodeId, addConnectedNode],
  );

  return { menuSide: menu?.side ?? null, menuAnchor: menu?.anchor, options, openMenu, toggleMenu, closeMenu, handleSelect };
}
