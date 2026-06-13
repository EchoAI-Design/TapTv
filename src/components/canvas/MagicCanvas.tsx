"use client";

import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Sparkles,
  Type,
  Image as ImageIcon,
  Video,
  AudioLines,
  Clapperboard,
  FileCode2,
  Upload,
  History,
  MousePointerClick,
  Film,
  ImagePlus,
  Music,
  LayoutTemplate,
} from "lucide-react";
import { useCanvasStore } from "@/stores/useCanvasStore";
import { useWorkspaceStore } from "@/stores/useWorkspaceStore";
import { CanvasCard } from "./CanvasCard";
import {
  screenToCanvas,
  zoomAt,
  zoomToValue,
  fitBounds,
  rectsIntersect,
} from "@/lib/canvas/engine";
import type { CanvasCardType } from "@/types";
import { cn } from "@/lib/utils";

const NODE_ITEMS: { type: CanvasCardType; icon: typeof Type; label: string; badge?: string }[] = [
  { type: "text", icon: Type, label: "文本" },
  { type: "image", icon: ImageIcon, label: "图片" },
  { type: "video", icon: Video, label: "视频" },
  { type: "generated", icon: Clapperboard, label: "视频合成", badge: "Beta" },
  { type: "prompt", icon: Film, label: "导演台", badge: "NEW" },
  { type: "audio", icon: AudioLines, label: "音频" },
  { type: "reference", icon: FileCode2, label: "脚本", badge: "Beta" },
];

const RESOURCE_ITEMS: { key: string; icon: typeof Type; label: string }[] = [
  { key: "upload", icon: Upload, label: "上传" },
  { key: "history", icon: History, label: "从生成历史选择" },
];

export function MagicCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const objects = useCanvasStore((s) => s.objects);
  const transform = useCanvasStore((s) => s.transform);
  const setTransform = useCanvasStore((s) => s.setTransform);
  const addObject = useCanvasStore((s) => s.addObject);
  const select = useCanvasStore((s) => s.select);
  const clearSelection = useCanvasStore((s) => s.clearSelection);
  const activeTool = useWorkspaceStore((s) => s.activeTool);
  const showGrid = useWorkspaceStore((s) => s.showGrid);
  const setZoom = useWorkspaceStore((s) => s.setZoom);

  const [space, setSpace] = useState(false);
  const [menu, setMenu] = useState<{ sx: number; sy: number; cx: number; cy: number } | null>(null);
  const [marquee, setMarquee] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);
  const pan = useRef<{ x: number; y: number; tx: number; ty: number } | null>(null);

  useEffect(() => setZoom(transform.scale), [transform.scale, setZoom]);

  // keyboard: space for panning
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === "Space" && !(e.target as HTMLElement).matches("input,textarea")) setSpace(true);
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === "Space") setSpace(false);
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  // bottom-toolbar events
  useEffect(() => {
    const rect = () => containerRef.current?.getBoundingClientRect();
    const focal = () => {
      const r = rect();
      return r ? { x: r.width / 2, y: r.height / 2 } : { x: 0, y: 0 };
    };
    const onIn = () => setTransform(zoomAt(useCanvasStore.getState().transform, focal(), 1.2));
    const onOut = () => setTransform(zoomAt(useCanvasStore.getState().transform, focal(), 1 / 1.2));
    const onReset = () => setTransform(zoomToValue(useCanvasStore.getState().transform, focal(), 1));
    const onFit = () => {
      const r = rect();
      const objs = useCanvasStore.getState().objects;
      if (!r || objs.length === 0) {
        setTransform({ x: 0, y: 0, scale: 1 });
        return;
      }
      const minX = Math.min(...objs.map((o) => o.x));
      const minY = Math.min(...objs.map((o) => o.y));
      const maxX = Math.max(...objs.map((o) => o.x + o.width));
      const maxY = Math.max(...objs.map((o) => o.y + o.height));
      setTransform(
        fitBounds(
          { x: minX, y: minY, width: maxX - minX, height: maxY - minY },
          { width: r.width, height: r.height },
        ),
      );
    };
    const onAddCard = (e: Event) => {
      const type = (e as CustomEvent<{ type: CanvasCardType }>).detail?.type;
      if (!type) return;
      const r = rect();
      const t = useCanvasStore.getState().transform;
      const center = r ? { x: r.width / 2, y: r.height / 2 } : { x: 300, y: 220 };
      const c = screenToCanvas(center, t);
      addObject({ type, x: c.x - 130, y: c.y - 90 });
    };
    window.addEventListener("auralis:zoom-in", onIn);
    window.addEventListener("auralis:zoom-out", onOut);
    window.addEventListener("auralis:zoom-reset", onReset);
    window.addEventListener("auralis:fit", onFit);
    window.addEventListener("auralis:add-card", onAddCard);
    return () => {
      window.removeEventListener("auralis:zoom-in", onIn);
      window.removeEventListener("auralis:zoom-out", onOut);
      window.removeEventListener("auralis:zoom-reset", onReset);
      window.removeEventListener("auralis:fit", onFit);
      window.removeEventListener("auralis:add-card", onAddCard);
    };
  }, [setTransform, addObject]);

  const onWheel = (e: React.WheelEvent) => {
    const r = containerRef.current?.getBoundingClientRect();
    if (!r) return;
    const focal = { x: e.clientX - r.left, y: e.clientY - r.top };
    if (e.ctrlKey || e.metaKey) {
      setTransform(zoomAt(transform, focal, e.deltaY < 0 ? 1.08 : 1 / 1.08));
    } else {
      const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
      setTransform(zoomAt(transform, focal, factor));
    }
  };

  const panning = space || activeTool === "move";

  const onPointerDown = (e: RPointerEvent) => {
    if (e.target !== e.currentTarget && !(e.target as HTMLElement).dataset.canvasbg) return;
    setMenu(null);
    const r = containerRef.current!.getBoundingClientRect();
    if (panning || e.button === 1) {
      pan.current = { x: e.clientX, y: e.clientY, tx: transform.x, ty: transform.y };
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
    } else {
      clearSelection();
      const sx = e.clientX - r.left;
      const sy = e.clientY - r.top;
      setMarquee({ x0: sx, y0: sy, x1: sx, y1: sy });
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
    }
  };

  const onPointerMove = (e: RPointerEvent) => {
    if (pan.current) {
      setTransform({
        x: pan.current.tx + (e.clientX - pan.current.x),
        y: pan.current.ty + (e.clientY - pan.current.y),
      });
      return;
    }
    if (marquee) {
      const r = containerRef.current!.getBoundingClientRect();
      setMarquee({ ...marquee, x1: e.clientX - r.left, y1: e.clientY - r.top });
    }
  };

  const onPointerUp = (e: RPointerEvent) => {
    if (marquee) {
      const a = screenToCanvas({ x: Math.min(marquee.x0, marquee.x1), y: Math.min(marquee.y0, marquee.y1) }, transform);
      const b = screenToCanvas({ x: Math.max(marquee.x0, marquee.x1), y: Math.max(marquee.y0, marquee.y1) }, transform);
      const box = { x: a.x, y: a.y, width: b.x - a.x, height: b.y - a.y };
      if (box.width > 6 || box.height > 6) {
        const hits = objects.filter((o) =>
          rectsIntersect(box, { x: o.x, y: o.y, width: o.width, height: o.height }),
        );
        select(hits.map((o) => o.id));
      }
    }
    pan.current = null;
    setMarquee(null);
    try {
      (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {}
  };

  const onDoubleClick = (e: React.MouseEvent) => {
    const r = containerRef.current!.getBoundingClientRect();
    const sx = e.clientX - r.left;
    const sy = e.clientY - r.top;
    const c = screenToCanvas({ x: sx, y: sy }, transform);
    setMenu({ sx, sy, cx: c.x, cy: c.y });
  };

  const isEmpty = objects.length === 0;

  return (
    <div
      ref={containerRef}
      data-canvasbg="true"
      onWheel={onWheel}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onDoubleClick={onDoubleClick}
      className={cn(
        "relative h-full w-full overflow-hidden bg-[var(--bg-base)]",
        panning ? "cursor-grab active:cursor-grabbing" : "cursor-default",
      )}
      style={
        showGrid
          ? {
              backgroundImage: "radial-gradient(rgba(255,255,255,0.06) 1px, transparent 1px)",
              backgroundSize: `${24 * transform.scale}px ${24 * transform.scale}px`,
              backgroundPosition: `${transform.x}px ${transform.y}px`,
            }
          : undefined
      }
    >
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[var(--bg-base)]/40" />

      {/* world */}
      <div
        data-canvasbg="true"
        className="absolute left-0 top-0 origin-top-left"
        style={{ transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})` }}
      >
        <AnimatePresence>
          {objects.map((o) => (
            <CanvasCard key={o.id} object={o} />
          ))}
        </AnimatePresence>
      </div>

      {/* marquee */}
      {marquee && (
        <div
          className="pointer-events-none absolute rounded-md border border-[var(--violet)]/60 bg-[var(--violet)]/10"
          style={{
            left: Math.min(marquee.x0, marquee.x1),
            top: Math.min(marquee.y0, marquee.y1),
            width: Math.abs(marquee.x1 - marquee.x0),
            height: Math.abs(marquee.y1 - marquee.y0),
          }}
        />
      )}

      {isEmpty && !menu && <CanvasEmptyState />}

      {/* add menu (node palette) */}
      <AnimatePresence>
        {menu && (
          <NodePalette
            onAdd={(type) => {
              addObject({ type, x: menu.cx, y: menu.cy });
              setMenu(null);
            }}
            onClose={() => setMenu(null)}
            x={menu.sx}
            y={menu.sy}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

const QUICK_ACTIONS: { key: string; icon: typeof Type; label: string; type: CanvasCardType }[] = [
  { key: "text-video", icon: Video, label: "文字生视频", type: "video" },
  { key: "img-bg", icon: ImagePlus, label: "图片换背景", type: "image" },
  { key: "first-frame", icon: Sparkles, label: "首帧生成视频", type: "generated" },
  { key: "audio-video", icon: Music, label: "音频生视频", type: "audio" },
  { key: "template", icon: LayoutTemplate, label: "模板", type: "reference" },
];

function CanvasEmptyState() {
  const addObject = useCanvasStore((s) => s.addObject);
  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
      <div className="aurora opacity-[0.18]" />
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="pointer-events-auto relative z-10 flex flex-col items-center gap-5"
      >
        <div className="flex items-center gap-2.5 text-[14px] text-white/40">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.07] px-3 py-1.5 text-[12px] font-medium text-white/55">
            <MousePointerClick className="h-3.5 w-3.5 text-sky-400/70" />
            双击
          </span>
          <span>画布自由生成,或查看模板</span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {QUICK_ACTIONS.map((action) => (
            <button
              key={action.key}
              onClick={() => addObject({ type: action.type, x: 220, y: 160 })}
              className="group inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2 text-[13px] text-white/50 transition-all hover:border-white/20 hover:bg-white/[0.08] hover:text-white/80"
            >
              <action.icon className="h-3.5 w-3.5 opacity-60 transition-opacity group-hover:opacity-100" />
              {action.label}
            </button>
          ))}
        </div>
      </motion.div>
    </div>
  );
}

function NodePalette({
  onAdd,
  onClose,
  x,
  y,
}: {
  onAdd: (type: CanvasCardType) => void;
  onClose: () => void;
  x: number;
  y: number;
}) {
  return (
    <>
      <div className="fixed inset-0 z-30" onClick={onClose} />
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.12 }}
        className="glass-strong pointer-events-auto absolute z-40 w-[176px] rounded-2xl p-2 shadow-float"
        style={{ left: x, top: y }}
      >
        <div className="px-2 pb-1.5 pt-1 text-[11px] font-medium text-white/45">
          添加节点
        </div>
        <div className="space-y-0.5">
          {NODE_ITEMS.map((it) => (
            <button
              key={it.type + it.label}
              onClick={() => onAdd(it.type)}
              className="group flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-white/8"
            >
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-white/6 text-white/70 transition-colors group-hover:bg-white/12 group-hover:text-white">
                <it.icon className="h-3.5 w-3.5" />
              </span>
              <span className="min-w-0 flex-1 truncate text-[12px] text-white/80 group-hover:text-white">
                {it.label}
              </span>
              {it.badge && (
                <span
                  className={cn(
                    "rounded px-1.5 py-0.5 text-[10px] font-medium leading-none",
                    it.badge === "NEW"
                      ? "bg-[var(--violet)]/20 text-[var(--violet)]"
                      : "bg-white/8 text-white/40",
                  )}
                >
                  {it.badge}
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="mx-2 my-1.5 border-t border-white/8" />

        <div className="px-2 pb-1.5 pt-1 text-[11px] font-medium text-white/45">
          添加资源
        </div>
        <div className="space-y-0.5">
          {RESOURCE_ITEMS.map((it) => (
            <button
              key={it.key}
              onClick={onClose}
              className="group flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-white/8"
            >
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-white/6 text-white/70 transition-colors group-hover:bg-white/12 group-hover:text-white">
                <it.icon className="h-3.5 w-3.5" />
              </span>
              <span className="min-w-0 flex-1 truncate text-[12px] text-white/80 group-hover:text-white">
                {it.label}
              </span>
            </button>
          ))}
        </div>
      </motion.div>
    </>
  );
}
