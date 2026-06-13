/* Generates premium-looking placeholder assets as inline SVG data URIs.
   Keeps the mock provider fully offline while still looking cinematic. */

const PALETTES: [string, string, string][] = [
  ["#6d5efc", "#8b7dff", "#4fd6e6"],
  ["#0ea5e9", "#6366f1", "#22d3ee"],
  ["#f472b6", "#a855f7", "#6366f1"],
  ["#f59e0b", "#ef4444", "#8b5cf6"],
  ["#10b981", "#06b6d4", "#3b82f6"],
  ["#e879f9", "#818cf8", "#38bdf8"],
];

function hash(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h << 5) - h + str.charCodeAt(i);
  return Math.abs(h);
}

function escapeXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function mockImage(seed: string, w = 768, h = 768): string {
  const n = hash(seed);
  const p = PALETTES[n % PALETTES.length];
  const angle = n % 360;
  const blobs = Array.from({ length: 5 }).map((_, i) => {
    const cx = (hash(seed + i) % w);
    const cy = (hash(seed + "y" + i) % h);
    const r = 120 + (hash(seed + "r" + i) % 220);
    const c = p[i % 3];
    return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${c}" opacity="0.55"/>`;
  });
  const label = escapeXml(seed.slice(0, 26));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>
    <linearGradient id="g" gradientTransform="rotate(${angle})">
      <stop offset="0%" stop-color="${p[0]}"/>
      <stop offset="50%" stop-color="${p[1]}"/>
      <stop offset="100%" stop-color="${p[2]}"/>
    </linearGradient>
    <filter id="b"><feGaussianBlur stdDeviation="55"/></filter>
  </defs>
  <rect width="${w}" height="${h}" fill="#0a0b10"/>
  <rect width="${w}" height="${h}" fill="url(#g)" opacity="0.35"/>
  <g filter="url(#b)">${blobs.join("")}</g>
  <rect width="${w}" height="${h}" fill="black" opacity="0.18"/>
  <text x="${w / 2}" y="${h - 36}" fill="rgba(255,255,255,0.6)" font-family="sans-serif" font-size="20" text-anchor="middle">${label}</text>
</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function mockVideoPoster(seed: string): string {
  return mockImage("video:" + seed, 768, 432);
}

export function mockWaveform(seed: string): string {
  const n = hash(seed);
  const bars = Array.from({ length: 64 }).map((_, i) => {
    const bh = 6 + (hash(seed + i) % 46);
    const x = i * 11 + 6;
    return `<rect x="${x}" y="${(56 - bh) / 2 + 4}" width="6" height="${bh}" rx="3" fill="url(#g)" opacity="${0.55 + ((n + i) % 4) * 0.1}"/>`;
  });
  const p = PALETTES[n % PALETTES.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="64" viewBox="0 0 720 64">
  <defs><linearGradient id="g"><stop offset="0%" stop-color="${p[0]}"/><stop offset="100%" stop-color="${p[2]}"/></linearGradient></defs>
  ${bars.join("")}
</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const CINEMATIC_WORDS = [
  "volumetric light",
  "soft rim glow",
  "shallow depth of field",
  "anamorphic lens flare",
  "golden hour",
  "moody atmosphere",
  "ultra detailed",
  "8k render",
  "cinematic color grade",
  "subtle film grain",
];

export function mockEnhancedPrompt(base: string, style?: string): string {
  const n = hash(base + (style ?? ""));
  const picks = [0, 1, 2, 3, 4]
    .map((i) => CINEMATIC_WORDS[(n + i * 3) % CINEMATIC_WORDS.length])
    .filter((v, i, a) => a.indexOf(v) === i)
    .slice(0, 4);
  const styleStr = style ? `, ${style} style` : "";
  return `${base.trim()}${styleStr}, ${picks.join(", ")}, professional composition, high dynamic range`;
}

const SCRIPT_LINES = [
  "Open on a quiet city at dawn, neon reflections fading.",
  "Cut to the hero adjusting a sleek device, eyes determined.",
  "Wide shot reveals an impossible skyline bending with light.",
  "Close-up: a single spark ignites the interface.",
  "The world reassembles into the product, glowing softly.",
];

export function mockScript(prompt: string): string {
  const premise = prompt.trim() ? `Premise: ${prompt.trim()}\n` : "";
  return `${premise}${SCRIPT_LINES.map((l, i) => `Scene ${i + 1}. ${l}`).join("\n")}`;
}
