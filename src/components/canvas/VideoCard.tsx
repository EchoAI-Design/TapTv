"use client";

import { Play, Clock, Film } from "lucide-react";
import type { CanvasObject } from "@/types";

export function VideoCard({ object }: { object: CanvasObject }) {
  const poster = object.poster ?? object.src;
  return (
    <div className="group/v relative h-full w-full overflow-hidden rounded-[14px] bg-black/40">
      {poster ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={poster} alt={object.title ?? "video"} className="h-full w-full object-cover" draggable={false} />
      ) : (
        <div className="grid h-full w-full place-items-center text-white/30">
          <Film className="h-7 w-7" />
        </div>
      )}
      <div className="absolute inset-0 grid place-items-center">
        <div className="grid h-11 w-11 place-items-center rounded-full bg-black/45 backdrop-blur-sm ring-1 ring-white/20 transition-transform group-hover/v:scale-110">
          <Play className="h-4 w-4 translate-x-[1px] fill-white text-white" />
        </div>
      </div>
      {object.duration && (
        <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-md bg-black/55 px-1.5 py-0.5 text-[10px] text-white/85 backdrop-blur-sm">
          <Clock className="h-2.5 w-2.5" />
          {object.duration}
        </span>
      )}
      {object.title && (
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-2.5 pb-2 pt-6 text-[11px] text-white/85">
          <span className="line-clamp-1">{object.title}</span>
        </div>
      )}
    </div>
  );
}
