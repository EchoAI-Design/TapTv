import type { CanvasTransform } from "@/types";
import { clamp } from "@/lib/utils";

/**
 * CanvasEngine — a thin, framework-agnostic abstraction over the infinite
 * canvas math (pan / zoom / coordinate conversion). The Magic Canvas uses a
 * lightweight DOM-transform implementation today; this interface lets us swap
 * in tldraw or React Konva later without touching the card components.
 */

export const MIN_SCALE = 0.2;
export const MAX_SCALE = 3;

export interface Point {
  x: number;
  y: number;
}

/** Convert a screen-space point (relative to the canvas container) to canvas space. */
export function screenToCanvas(point: Point, t: CanvasTransform): Point {
  return {
    x: (point.x - t.x) / t.scale,
    y: (point.y - t.y) / t.scale,
  };
}

/** Convert a canvas-space point to screen space. */
export function canvasToScreen(point: Point, t: CanvasTransform): Point {
  return {
    x: point.x * t.scale + t.x,
    y: point.y * t.scale + t.y,
  };
}

/** Zoom toward a focal point (e.g. the cursor), keeping it stable on screen. */
export function zoomAt(t: CanvasTransform, focal: Point, deltaScale: number): CanvasTransform {
  const scale = clamp(t.scale * deltaScale, MIN_SCALE, MAX_SCALE);
  const ratio = scale / t.scale;
  return {
    scale,
    x: focal.x - (focal.x - t.x) * ratio,
    y: focal.y - (focal.y - t.y) * ratio,
  };
}

export function zoomToValue(t: CanvasTransform, focal: Point, scale: number): CanvasTransform {
  const clamped = clamp(scale, MIN_SCALE, MAX_SCALE);
  return zoomAt(t, focal, clamped / t.scale);
}

/** Compute a transform that fits the given bounds within the viewport. */
export function fitBounds(
  bounds: { x: number; y: number; width: number; height: number },
  viewport: { width: number; height: number },
  padding = 80,
): CanvasTransform {
  if (bounds.width === 0 || bounds.height === 0) {
    return { x: viewport.width / 2, y: viewport.height / 2, scale: 1 };
  }
  const scale = clamp(
    Math.min(
      (viewport.width - padding * 2) / bounds.width,
      (viewport.height - padding * 2) / bounds.height,
    ),
    MIN_SCALE,
    MAX_SCALE,
  );
  return {
    scale,
    x: viewport.width / 2 - (bounds.x + bounds.width / 2) * scale,
    y: viewport.height / 2 - (bounds.y + bounds.height / 2) * scale,
  };
}

export function rectsIntersect(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number },
): boolean {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}
