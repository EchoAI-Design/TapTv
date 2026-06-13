"use client";

import { ImageOff } from "lucide-react";
import type { CanvasObject } from "@/types";

export function ImageCard({ object }: { object: CanvasObject }) {
  return (
    <div className="relative h-full w-full overflow-hidden rounded-[14px]">
      {object.src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={object.src}
          alt={object.title ?? "image"}
          className="h-full w-full select-none object-cover"
          draggable={false}
        />
      ) : (
        <div className="grid h-full w-full place-items-center bg-black/30 text-white/30">
          <div className="flex flex-col items-center gap-2 text-xs">
            <ImageOff className="h-6 w-6" />
            Empty image
          </div>
        </div>
      )}
      <div className="pointer-events-none absolute inset-0 rounded-[14px] ring-1 ring-inset ring-white/12" />
      {object.title && (
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-2.5 pb-2 pt-6 text-[11px] text-white/80">
          <span className="line-clamp-1">{object.title}</span>
        </div>
      )}
    </div>
  );
}
