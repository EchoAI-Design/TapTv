"use client";

import { BaseEdge, getBezierPath, type EdgeProps } from "@xyflow/react";

function safePathId(id: string) {
  return `data-flow-${id.replace(/[^a-zA-Z0-9_-]/g, "")}`;
}

export function DataFlowEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  markerEnd,
  style,
}: EdgeProps) {
  const [edgePath] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    curvature: 0.34,
  });
  const pathId = safePathId(id);

  return (
    <g className="workflow-data-edge">
      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={markerEnd}
        style={{
          ...style,
          stroke: "rgba(112,112,116,0.72)",
          strokeWidth: 3,
          opacity: 1,
        }}
      />
      <path id={pathId} d={edgePath} className="workflow-data-edge__rail" />
      <path d={edgePath} className="workflow-data-edge__pulse workflow-data-edge__pulse--a" />
      <path d={edgePath} className="workflow-data-edge__pulse workflow-data-edge__pulse--b" />

      {[0, 0.48, 0.96].map((delay) => (
        <circle key={delay} r="2.8" className="workflow-data-edge__packet">
          <animateMotion dur="1.9s" begin={`${delay}s`} repeatCount="indefinite">
            <mpath href={`#${pathId}`} />
          </animateMotion>
        </circle>
      ))}
    </g>
  );
}
