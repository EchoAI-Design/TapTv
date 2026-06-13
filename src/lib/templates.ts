import type { LucideIcon } from "lucide-react";
import { Clapperboard, ShoppingBag, LayoutGrid, Image as ImageIcon, Music } from "lucide-react";
import { createWorkflow, applyToCanvas } from "@/lib/agent/apply";
import type { AgentSuggestion } from "@/types";

export interface StudioTemplate {
  id: string;
  title: string;
  desc: string;
  icon: LucideIcon;
  seed: string;
  run: () => void;
}

/** Shared starter templates used by both the Templates drawer and the
 *  LibTV-style "recent / cloud nodes" strip on the workflow empty state. */
export const TEMPLATES: StudioTemplate[] = [
  {
    id: "short-video",
    title: "Short Video Pipeline",
    desc: "Prompt → Image → Video → Export",
    icon: Clapperboard,
    seed: "tpl-short-video",
    run: () =>
      createWorkflow({
        title: "Short Video",
        description: "A cinematic product reveal, soft studio light",
        nodes: ["prompt", "image-generate", "image-to-video", "output-video"],
        aspect: "9:16",
        camera: "orbit",
      } as AgentSuggestion),
  },
  {
    id: "product-ad",
    title: "Product Ad",
    desc: "Studio image with subtle motion",
    icon: ShoppingBag,
    seed: "tpl-product-ad",
    run: () =>
      createWorkflow({
        title: "Product Ad",
        description: "A premium product on a marble pedestal, soft reflections",
        nodes: ["prompt", "image-generate", "image-to-video", "output-video"],
        aspect: "16:9",
        camera: "dolly in",
      } as AgentSuggestion),
  },
  {
    id: "storyboard",
    title: "Storyboard",
    desc: "Script → Storyboard → Shots",
    icon: LayoutGrid,
    seed: "tpl-storyboard",
    run: () =>
      createWorkflow({
        title: "Storyboard",
        description: "A 15s launch teaser with 5 beats",
        nodes: ["script", "storyboard", "shot", "image-generate"],
        aspect: "16:9",
      } as AgentSuggestion),
  },
  {
    id: "music-video",
    title: "Audio + Video",
    desc: "Prompt → Video + Audio → Mix",
    icon: Music,
    seed: "tpl-music-video",
    run: () =>
      createWorkflow({
        title: "Audio Driven Clip",
        description: "An ambient neon city flythrough with a soft synth pad",
        nodes: ["prompt", "text-to-video", "audio-generate", "output-video"],
        aspect: "16:9",
        camera: "crane up",
      } as AgentSuggestion),
  },
  {
    id: "poster",
    title: "Poster Concept",
    desc: "Editorial hero on the canvas",
    icon: ImageIcon,
    seed: "tpl-poster",
    run: () =>
      applyToCanvas({
        title: "Poster",
        description: "Bold hero subject, generous negative space, editorial type",
        aspect: "4:3",
        style: "editorial, high contrast",
      } as AgentSuggestion),
  },
];
