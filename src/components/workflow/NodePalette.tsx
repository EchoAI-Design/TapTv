"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { motion } from "framer-motion";
import {
  AudioLines,
  Clapperboard,
  History,
  Image as ImageIcon,
  Scissors,
  Type,
  Upload,
  Video,
  FileUp,
} from "lucide-react";
import type { WorkflowNodeType } from "@/types";

interface PaletteItem {
  type: WorkflowNodeType;
  label: string;
  icon: typeof Type;
  badge?: "NEW" | "Beta";
}

const NODE_ITEMS: PaletteItem[] = [
  { type: "text", label: "\u6587\u672c", icon: Type },
  { type: "image-generate", label: "\u56fe\u7247", icon: ImageIcon },
  { type: "text-to-video", label: "\u89c6\u9891", icon: Video },
  { type: "image-to-video", label: "\u89c6\u9891\u526a\u8f91", icon: Scissors, badge: "Beta" },
  { type: "storyboard", label: "\u5bfc\u6f14\u53f0", icon: Clapperboard, badge: "NEW" },
  { type: "audio-generate", label: "\u97f3\u9891", icon: AudioLines },
];

const RESOURCE_ITEMS: PaletteItem[] = [
  { type: "reference", label: "\u4ece\u751f\u6210\u5386\u53f2\u9009\u62e9", icon: History },
];

export type UploadIntent = "media" | "image" | "video" | "audio" | "any";

export function NodePalette({
  x,
  y,
  onAdd,
  onUpload,
  onClose,
}: {
  x: number;
  y: number;
  onAdd: (type: WorkflowNodeType) => void;
  onUpload: (files: FileList, intent: UploadIntent) => void;
  onClose: () => void;
}) {
  return (
    <>
      <div
        className="fixed inset-0 z-30"
        onClick={onClose}
        onContextMenu={(event) => {
          event.preventDefault();
          onClose();
        }}
      />
      <motion.div
        data-workflow-menu
        initial={{ opacity: 0, scale: 0.96, y: -4 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: -4 }}
        transition={{ duration: 0.14 }}
        className="glass-strong pointer-events-auto absolute z-40 w-[176px] rounded-2xl p-2 shadow-float"
        style={{ left: x, top: y }}
      >
        <div className="px-2 pb-1.5 pt-1 text-[11px] font-medium text-white/45">添加节点</div>
        <div className="space-y-0.5">
          {NODE_ITEMS.map((item) => (
            <PaletteButton key={item.label} item={item} onAdd={onAdd} />
          ))}
        </div>

        <div className="my-2 h-px bg-white/8" />

        <div className="px-2 pb-1.5 text-[11px] font-medium text-white/45">添加资源</div>
        <div className="space-y-0.5">
          <UploadResourceButton onUpload={onUpload} />
          {RESOURCE_ITEMS.map((item) => (
            <PaletteButton key={item.label} item={item} onAdd={onAdd} />
          ))}
        </div>
      </motion.div>
    </>
  );
}

function UploadResourceButton({
  onUpload,
}: {
  onUpload: (files: FileList, intent: UploadIntent) => void;
}) {
  const [open, setOpen] = useState(false);
  const mediaInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);
  const anyInputRef = useRef<HTMLInputElement>(null);

  const submit = (intent: UploadIntent) => (event: ChangeEvent<HTMLInputElement>) => {
    const files = event.currentTarget.files;
    event.currentTarget.value = "";
    if (!files?.length) return;
    onUpload(files, intent);
  };

  const openInput = (input: HTMLInputElement | null) => {
    input?.click();
  };

  return (
    <div className="relative">
      <input ref={mediaInputRef} type="file" accept="image/*,video/*,audio/*" multiple className="hidden" onChange={submit("media")} />
      <input ref={imageInputRef} type="file" accept="image/*" multiple className="hidden" onChange={submit("image")} />
      <input ref={videoInputRef} type="file" accept="video/*" multiple className="hidden" onChange={submit("video")} />
      <input ref={audioInputRef} type="file" accept="audio/*" multiple className="hidden" onChange={submit("audio")} />
      <input ref={anyInputRef} type="file" multiple className="hidden" onChange={submit("any")} />

      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        onDoubleClick={() => openInput(mediaInputRef.current)}
        className="group flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-white/8"
      >
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-white/6 text-white/70 transition-colors group-hover:bg-white/12 group-hover:text-white">
          <Upload className="h-3.5 w-3.5" />
        </span>
        <span className="min-w-0 flex-1 truncate text-[12px] text-white/80 group-hover:text-white">
          {"\u4e0a\u4f20"}
        </span>
        <span className="text-[10px] text-white/35">Media</span>
      </button>

      {open && (
        <div className="mt-1 grid grid-cols-2 gap-1 rounded-xl border border-white/8 bg-black/28 p-1">
          <UploadOption icon={ImageIcon} label={"\u56fe\u7247"} onClick={() => openInput(imageInputRef.current)} />
          <UploadOption icon={Video} label={"\u89c6\u9891"} onClick={() => openInput(videoInputRef.current)} />
          <UploadOption icon={AudioLines} label={"\u97f3\u9891"} onClick={() => openInput(audioInputRef.current)} />
          <UploadOption icon={FileUp} label={"\u66f4\u591a"} onClick={() => openInput(anyInputRef.current)} />
        </div>
      )}
    </div>
  );
}

function UploadOption({
  icon: Icon,
  label,
  onClick,
}: {
  icon: typeof Type;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] text-white/60 transition-colors hover:bg-white/8 hover:text-white"
    >
      <Icon className="h-3.5 w-3.5" />
      {label}
    </button>
  );
}

function PaletteButton({
  item,
  onAdd,
}: {
  item: PaletteItem;
  onAdd: (type: WorkflowNodeType) => void;
}) {
  return (
    <button
      onClick={() => onAdd(item.type)}
      className="group flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-white/8"
    >
      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-white/6 text-white/70 transition-colors group-hover:bg-white/12 group-hover:text-white">
        <item.icon className="h-3.5 w-3.5" />
      </span>
      <span className="min-w-0 flex-1 truncate text-[12px] text-white/80 group-hover:text-white">
        {item.label}
      </span>
      {item.badge && (
        <span
          className={
            item.badge === "NEW"
              ? "rounded bg-[var(--violet)]/25 px-1 py-0.5 text-[8px] font-semibold tracking-wide text-[var(--violet)]"
              : "rounded bg-white/10 px-1 py-0.5 text-[8px] font-medium tracking-wide text-white/50"
          }
        >
          {item.badge}
        </span>
      )}
    </button>
  );
}
