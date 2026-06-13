import type { LucideIcon } from "lucide-react";
import {
  Type,
  Sparkles,
  Image as ImageIcon,
  Video,
  AudioLines,
  FileImage,
  Wand2,
  Images,
  Film,
  Music,
  Eraser,
  Maximize2,
  Scissors,
  Palette,
  Wand,
  ScrollText,
  LayoutGrid,
  Camera,
  User,
  Fingerprint,
  Download,
  FileVideo,
  Send,
  Save,
} from "lucide-react";
import type { HandleDataType, WorkflowNodeType } from "@/types";

export type NodeCategory = "input" | "generate" | "edit" | "story" | "output";

export interface NodeParamDef {
  key: string;
  label: string;
  type: "text" | "textarea" | "select" | "number" | "aspect";
  options?: string[];
  placeholder?: string;
  default?: unknown;
}

export interface NodeDef {
  type: WorkflowNodeType;
  label: string;
  category: NodeCategory;
  icon: LucideIcon;
  accent: string;
  description: string;
  inputs: { id: string; label: string; dataType: HandleDataType }[];
  outputs: { id: string; label: string; dataType: HandleDataType }[];
  params: NodeParamDef[];
  /** what kind of work this node simulates */
  capability?: "image" | "image-edit" | "video" | "audio" | "prompt" | "text" | "none";
}

const ASPECTS = ["1:1", "16:9", "9:16", "4:3", "3:4", "21:9"];

export const NODE_DEFS: Record<WorkflowNodeType, NodeDef> = {
  /* -------- Input -------- */
  text: {
    type: "text",
    label: "Text",
    category: "input",
    icon: Type,
    accent: "var(--h-text)",
    description: "A plain text snippet",
    inputs: [],
    outputs: [{ id: "out", label: "Text", dataType: "text" }],
    params: [{ key: "text", label: "Text", type: "textarea", placeholder: "Type something..." }],
    capability: "text",
  },
  prompt: {
    type: "prompt",
    label: "Prompt",
    category: "input",
    icon: Sparkles,
    accent: "var(--h-image)",
    description: "Structured generation prompt",
    inputs: [{ id: "in", label: "Context", dataType: "text" }],
    outputs: [{ id: "out", label: "Prompt", dataType: "text" }],
    params: [
      { key: "positive", label: "Prompt", type: "textarea", placeholder: "A cinematic product shot..." },
      { key: "negative", label: "Negative", type: "text", placeholder: "blurry, low quality" },
      { key: "aspect", label: "Aspect", type: "aspect", options: ASPECTS, default: "16:9" },
    ],
    capability: "prompt",
  },
  image: {
    type: "image",
    label: "Image",
    category: "input",
    icon: ImageIcon,
    accent: "var(--h-image)",
    description: "An input image",
    inputs: [],
    outputs: [{ id: "out", label: "Image", dataType: "image" }],
    params: [{ key: "src", label: "Source URL", type: "text", placeholder: "Paste image URL" }],
    capability: "none",
  },
  video: {
    type: "video",
    label: "Video",
    category: "input",
    icon: Video,
    accent: "var(--h-video)",
    description: "An input video clip",
    inputs: [],
    outputs: [{ id: "out", label: "Video", dataType: "video" }],
    params: [{ key: "src", label: "Source URL", type: "text", placeholder: "Paste video URL" }],
    capability: "none",
  },
  audio: {
    type: "audio",
    label: "Audio",
    category: "input",
    icon: AudioLines,
    accent: "var(--h-audio)",
    description: "An input audio track",
    inputs: [],
    outputs: [{ id: "out", label: "Audio", dataType: "audio" }],
    params: [{ key: "src", label: "Source URL", type: "text", placeholder: "Paste audio URL" }],
    capability: "none",
  },
  reference: {
    type: "reference",
    label: "Reference",
    category: "input",
    icon: FileImage,
    accent: "var(--h-image)",
    description: "Reference image for style",
    inputs: [],
    outputs: [{ id: "out", label: "Ref", dataType: "image" }],
    params: [{ key: "src", label: "Source URL", type: "text", placeholder: "Paste reference URL" }],
    capability: "none",
  },

  /* -------- Generate -------- */
  "image-generate": {
    type: "image-generate",
    label: "Image Generate",
    category: "generate",
    icon: Wand2,
    accent: "var(--h-image)",
    description: "Text → image",
    inputs: [{ id: "prompt", label: "Prompt", dataType: "text" }],
    outputs: [{ id: "out", label: "Image", dataType: "image" }],
    params: [
      { key: "prompt", label: "Prompt", type: "textarea", placeholder: "Describe the image" },
      { key: "aspect", label: "Aspect", type: "aspect", options: ASPECTS, default: "16:9" },
      { key: "model", label: "Model", type: "select", options: ["aura-image-1", "aura-image-pro"], default: "aura-image-1" },
    ],
    capability: "image",
  },
  "image-to-image": {
    type: "image-to-image",
    label: "Image to Image",
    category: "generate",
    icon: Images,
    accent: "var(--h-image)",
    description: "Image + prompt → image",
    inputs: [
      { id: "image", label: "Image", dataType: "image" },
      { id: "prompt", label: "Prompt", dataType: "text" },
    ],
    outputs: [{ id: "out", label: "Image", dataType: "image" }],
    params: [{ key: "prompt", label: "Instruction", type: "textarea", placeholder: "Restyle as..." }],
    capability: "image-edit",
  },
  "text-to-video": {
    type: "text-to-video",
    label: "Text to Video",
    category: "generate",
    icon: Film,
    accent: "var(--h-video)",
    description: "Text → video",
    inputs: [{ id: "prompt", label: "Prompt", dataType: "text" }],
    outputs: [{ id: "out", label: "Video", dataType: "video" }],
    params: [
      { key: "prompt", label: "Prompt", type: "textarea", placeholder: "Describe the motion" },
      { key: "duration", label: "Duration (s)", type: "number", default: 5 },
      { key: "camera", label: "Camera", type: "select", options: ["static", "dolly in", "pan left", "orbit", "crane up"], default: "dolly in" },
    ],
    capability: "video",
  },
  "image-to-video": {
    type: "image-to-video",
    label: "Video Edit",
    category: "edit",
    icon: Scissors,
    accent: "var(--h-video)",
    description: "Trim, merge and prepare video clips",
    inputs: [
      { id: "video", label: "Video", dataType: "video" },
      { id: "audio", label: "Audio", dataType: "audio" },
      { id: "prompt", label: "Notes", dataType: "text" },
    ],
    outputs: [{ id: "out", label: "Video", dataType: "video" }],
    params: [
      { key: "clipStart", label: "Start (s)", type: "number", default: 0 },
      { key: "clipEnd", label: "End (s)", type: "number", default: 5 },
      { key: "volume", label: "Volume", type: "number", default: 100 },
      { key: "transition", label: "Transition", type: "select", options: ["none", "fade", "cross dissolve"], default: "fade" },
      { key: "aspect", label: "Aspect", type: "aspect", options: ASPECTS, default: "16:9" },
    ],
    capability: "video",
  },
  "audio-generate": {
    type: "audio-generate",
    label: "Audio Generate",
    category: "generate",
    icon: Music,
    accent: "var(--h-audio)",
    description: "Text → audio",
    inputs: [{ id: "prompt", label: "Prompt", dataType: "text" }],
    outputs: [{ id: "out", label: "Audio", dataType: "audio" }],
    params: [
      { key: "prompt", label: "Prompt", type: "textarea", placeholder: "Cinematic ambient pad" },
      { key: "duration", label: "Duration (s)", type: "number", default: 8 },
    ],
    capability: "audio",
  },

  /* -------- Edit -------- */
  inpaint: {
    type: "inpaint",
    label: "Inpaint",
    category: "edit",
    icon: Wand,
    accent: "var(--h-image)",
    description: "Local repaint",
    inputs: [{ id: "image", label: "Image", dataType: "image" }],
    outputs: [{ id: "out", label: "Image", dataType: "image" }],
    params: [{ key: "prompt", label: "Region prompt", type: "text", placeholder: "Replace sky with..." }],
    capability: "image-edit",
  },
  outpaint: {
    type: "outpaint",
    label: "Outpaint",
    category: "edit",
    icon: Maximize2,
    accent: "var(--h-image)",
    description: "Expand canvas",
    inputs: [{ id: "image", label: "Image", dataType: "image" }],
    outputs: [{ id: "out", label: "Image", dataType: "image" }],
    params: [{ key: "aspect", label: "Target aspect", type: "aspect", options: ASPECTS, default: "16:9" }],
    capability: "image-edit",
  },
  "remove-bg": {
    type: "remove-bg",
    label: "Remove BG",
    category: "edit",
    icon: Scissors,
    accent: "var(--h-image)",
    description: "Cutout subject",
    inputs: [{ id: "image", label: "Image", dataType: "image" }],
    outputs: [{ id: "out", label: "Image", dataType: "image" }],
    params: [],
    capability: "image-edit",
  },
  stylize: {
    type: "stylize",
    label: "Stylize",
    category: "edit",
    icon: Palette,
    accent: "var(--h-image)",
    description: "Apply a style",
    inputs: [
      { id: "image", label: "Image", dataType: "image" },
      { id: "ref", label: "Style ref", dataType: "image" },
    ],
    outputs: [{ id: "out", label: "Image", dataType: "image" }],
    params: [{ key: "style", label: "Style", type: "text", placeholder: "cyberpunk, neon" }],
    capability: "image-edit",
  },
  upscale: {
    type: "upscale",
    label: "Upscale",
    category: "edit",
    icon: Eraser,
    accent: "var(--h-image)",
    description: "Enhance & restore",
    inputs: [{ id: "image", label: "Image", dataType: "image" }],
    outputs: [{ id: "out", label: "Image", dataType: "image" }],
    params: [{ key: "factor", label: "Scale", type: "select", options: ["2x", "4x"], default: "2x" }],
    capability: "image-edit",
  },

  /* -------- Story -------- */
  script: {
    type: "script",
    label: "Script",
    category: "story",
    icon: ScrollText,
    accent: "var(--h-text)",
    description: "Generate a script",
    inputs: [{ id: "idea", label: "Idea", dataType: "text" }],
    outputs: [{ id: "out", label: "Script", dataType: "text" }],
    params: [{ key: "idea", label: "Idea", type: "textarea", placeholder: "A 15s product launch" }],
    capability: "prompt",
  },
  storyboard: {
    type: "storyboard",
    label: "Storyboard",
    category: "story",
    icon: LayoutGrid,
    accent: "var(--h-text)",
    description: "Script → shots",
    inputs: [{ id: "script", label: "Script", dataType: "text" }],
    outputs: [{ id: "out", label: "Shots", dataType: "json" }],
    params: [{ key: "shots", label: "Shots", type: "number", default: 5 }],
    capability: "prompt",
  },
  shot: {
    type: "shot",
    label: "Shot",
    category: "story",
    icon: Camera,
    accent: "var(--h-text)",
    description: "Single shot spec",
    inputs: [{ id: "in", label: "Shots", dataType: "json" }],
    outputs: [{ id: "out", label: "Prompt", dataType: "text" }],
    params: [
      { key: "angle", label: "Angle", type: "select", options: ["wide", "medium", "close-up", "aerial", "low angle"], default: "wide" },
    ],
    capability: "prompt",
  },
  character: {
    type: "character",
    label: "Character",
    category: "story",
    icon: User,
    accent: "var(--h-image)",
    description: "Character sheet",
    inputs: [{ id: "desc", label: "Description", dataType: "text" }],
    outputs: [{ id: "out", label: "Image", dataType: "image" }],
    params: [{ key: "desc", label: "Description", type: "textarea", placeholder: "A calm explorer..." }],
    capability: "image",
  },
  consistency: {
    type: "consistency",
    label: "Consistency",
    category: "story",
    icon: Fingerprint,
    accent: "var(--h-json)",
    description: "Lock identity / style",
    inputs: [{ id: "ref", label: "Ref", dataType: "image" }],
    outputs: [{ id: "out", label: "Profile", dataType: "json" }],
    params: [{ key: "strength", label: "Strength", type: "number", default: 80 }],
    capability: "none",
  },

  /* -------- Output -------- */
  "output-image": {
    type: "output-image",
    label: "Export Image",
    category: "output",
    icon: Download,
    accent: "var(--h-image)",
    description: "Final image output",
    inputs: [{ id: "image", label: "Image", dataType: "image" }],
    outputs: [],
    params: [{ key: "format", label: "Format", type: "select", options: ["PNG", "JPG", "WebP"], default: "PNG" }],
    capability: "none",
  },
  "output-video": {
    type: "output-video",
    label: "Export Video",
    category: "output",
    icon: FileVideo,
    accent: "var(--h-video)",
    description: "Final video output",
    inputs: [
      { id: "video", label: "Video", dataType: "video" },
      { id: "audio", label: "Audio", dataType: "audio" },
    ],
    outputs: [],
    params: [{ key: "format", label: "Format", type: "select", options: ["MP4", "WebM", "MOV"], default: "MP4" }],
    capability: "none",
  },
  publish: {
    type: "publish",
    label: "Publish",
    category: "output",
    icon: Send,
    accent: "var(--h-text)",
    description: "Publish to channel",
    inputs: [{ id: "media", label: "Media", dataType: "video" }],
    outputs: [],
    params: [{ key: "channel", label: "Channel", type: "select", options: ["Library", "Web", "Social"], default: "Library" }],
    capability: "none",
  },
  "save-asset": {
    type: "save-asset",
    label: "Save to Library",
    category: "output",
    icon: Save,
    accent: "var(--h-json)",
    description: "Save into asset library",
    inputs: [{ id: "media", label: "Media", dataType: "image" }],
    outputs: [],
    params: [],
    capability: "none",
  },
};

export const CATEGORY_LABELS: Record<NodeCategory, string> = {
  input: "Input",
  generate: "Generate",
  edit: "Edit",
  story: "Story",
  output: "Output",
};

export const CATEGORY_ORDER: NodeCategory[] = ["input", "generate", "edit", "story", "output"];

export function nodesByCategory(cat: NodeCategory): NodeDef[] {
  return Object.values(NODE_DEFS).filter((d) => d.category === cat);
}

export const HANDLE_COLORS: Record<HandleDataType, string> = {
  text: "var(--h-text)",
  image: "var(--h-image)",
  video: "var(--h-video)",
  audio: "var(--h-audio)",
  json: "var(--h-json)",
};

export function defaultParams(type: WorkflowNodeType): Record<string, unknown> {
  const def = NODE_DEFS[type];
  const params: Record<string, unknown> = {};
  for (const p of def.params) {
    if (p.default !== undefined) params[p.key] = p.default;
    else params[p.key] = p.type === "number" ? 0 : "";
  }
  return params;
}
