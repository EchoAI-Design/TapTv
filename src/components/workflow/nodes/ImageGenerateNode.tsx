"use client";

import { ParamFields, ResultPreview, type NodeBodyProps } from "./NodeParts";

export function ImageGenerateNode({ id, data }: NodeBodyProps) {
  return (
    <>
      <ParamFields id={id} data={data} />
      <ResultPreview data={data} />
    </>
  );
}
