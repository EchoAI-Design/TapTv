/* Maps an aspect ratio to display pixel dimensions + CSS aspect-ratio,
   so workflow media nodes can show a LibTV-style "1152 × 2048" badge. */

const DIMS: Record<string, [number, number]> = {
  "1:1": [1024, 1024],
  "16:9": [2048, 1152],
  "9:16": [1152, 2048],
  "4:3": [1600, 1200],
  "3:4": [1200, 1600],
  "21:9": [2048, 878],
};

export function aspectDimensions(aspect?: string): { w: number; h: number; label: string } {
  const [w, h] = DIMS[aspect ?? "1:1"] ?? DIMS["1:1"];
  return { w, h, label: `${w} × ${h}` };
}

export function aspectCss(aspect?: string): string {
  const [w, h] = DIMS[aspect ?? "1:1"] ?? DIMS["1:1"];
  return `${w} / ${h}`;
}
