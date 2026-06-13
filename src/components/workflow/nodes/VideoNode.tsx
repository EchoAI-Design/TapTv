"use client";

import { Film } from "lucide-react";
import { ParamFields, ResultPreview, type NodeBodyProps } from "./NodeParts";

export function VideoNode({ id, data }: NodeBodyProps) {
  const src = (data.params.src as string) || data.result?.src;
  return (
    <>
      {src ? (
        <div className="relative overflow-hidden rounded-lg ring-1 ring-white/10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="video" className="h-24 w-full object-cover" />
        </div>
      ) : (
        <div className="grid h-20 place-items-center rounded-lg bg-black/30 text-white/30">
          <Film className="h-5 w-5" />
        </div>
      )}
      <ParamFields id={id} data={data} />
      <ResultPreview data={data} />
    </>
  );
}
