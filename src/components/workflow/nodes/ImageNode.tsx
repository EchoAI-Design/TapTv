"use client";

import { ImagePlus } from "lucide-react";
import { ParamFields, ResultPreview, type NodeBodyProps } from "./NodeParts";

export function ImageNode({ id, data }: NodeBodyProps) {
  const src = (data.params.src as string) || data.result?.src;
  return (
    <>
      {src ? (
        <div className="overflow-hidden rounded-lg ring-1 ring-white/10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="input" className="h-24 w-full object-cover" />
        </div>
      ) : (
        <div className="grid h-20 place-items-center rounded-lg bg-black/30 text-white/30">
          <ImagePlus className="h-5 w-5" />
        </div>
      )}
      <ParamFields id={id} data={data} />
      <ResultPreview data={data} />
    </>
  );
}
