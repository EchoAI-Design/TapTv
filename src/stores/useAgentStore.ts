import { create } from "zustand";
import type { AgentMessage, AgentSuggestion, WorkflowNodeType } from "@/types";
import { uid, sleep } from "@/lib/utils";

interface AgentState {
  messages: AgentMessage[];
  thinking: boolean;
  model: string;
  setModel: (m: string) => void;
  sendMessage: (content: string, skill?: string) => Promise<void>;
  setMessages: (messages: AgentMessage[]) => void;
  reset: () => void;
}

interface SkillResponse {
  reply: string;
  suggestion: AgentSuggestion;
}

const SKILL_RESPONSES: Record<string, SkillResponse> = {
  "short-video": {
    reply:
      "Great — let's turn this into a short video. I suggest a Prompt → Image → Image-to-Video → Export pipeline with an orbiting camera for a premium feel.",
    suggestion: {
      title: "Short Video Pipeline",
      description: "Prompt → Image → Image-to-Video → Export, 9:16, orbit camera.",
      nodes: ["prompt", "image-generate", "image-to-video", "output-video"],
      aspect: "9:16",
      camera: "orbit",
      style: "cinematic, soft glow",
      action: "create-workflow",
    },
  },
  "poster": {
    reply:
      "For a poster I'd lock a 4:3 frame with strong negative space and a single hero subject. Here's a starter prompt card for your canvas.",
    suggestion: {
      title: "Poster Concept",
      description: "Bold hero subject, generous negative space, editorial type area.",
      nodes: ["prompt", "image-generate"],
      aspect: "4:3",
      camera: "static",
      style: "editorial, high contrast",
      action: "apply-canvas",
    },
  },
  "image-to-video": {
    reply:
      "I'll animate your image with a gentle dolly-in to keep it elegant. Adding an Image-to-Video node wired to your source.",
    suggestion: {
      title: "Animate Image",
      description: "Image → Image-to-Video, dolly-in, 5s.",
      nodes: ["image", "image-to-video", "output-video"],
      aspect: "16:9",
      camera: "dolly in",
      style: "subtle parallax",
      action: "create-workflow",
    },
  },
  "consistency": {
    reply:
      "To keep your character consistent across shots, anchor a Character node into a Consistency profile, then feed it to each generation.",
    suggestion: {
      title: "Character Consistency",
      description: "Character → Consistency → reuse across shots.",
      nodes: ["character", "consistency", "image-generate"],
      style: "identity-locked",
      action: "create-workflow",
    },
  },
  "product-ad": {
    reply:
      "For a product ad, I recommend a clean studio look: hero image, subtle motion, and a punchy 16:9 export.",
    suggestion: {
      title: "Product Ad",
      description: "Prompt → Image → Image-to-Video → Export, studio lighting.",
      nodes: ["prompt", "image-generate", "image-to-video", "output-video"],
      aspect: "16:9",
      camera: "dolly in",
      style: "studio product, soft reflections",
      action: "create-workflow",
    },
  },
  "storyboard": {
    reply:
      "Let's structure the narrative first. A Script → Storyboard → Shot chain gives you controllable beats before generating visuals.",
    suggestion: {
      title: "Storyboard First",
      description: "Script → Storyboard → Shot → Image, 5 shots.",
      nodes: ["script", "storyboard", "shot", "image-generate"],
      aspect: "16:9",
      style: "narrative, cinematic",
      action: "create-workflow",
    },
  },
  "remove-bg": {
    reply: "I'll cut out the subject cleanly. Drop an image and I'll add a Remove BG node.",
    suggestion: {
      title: "Clean Cutout",
      description: "Image → Remove BG → Save to Library.",
      nodes: ["image", "remove-bg", "save-asset"],
      action: "create-workflow",
    },
  },
  "style-transfer": {
    reply:
      "Pick a style reference and I'll blend it onto your image with a Stylize node while preserving structure.",
    suggestion: {
      title: "Style Transfer",
      description: "Image + Reference → Stylize → Export.",
      nodes: ["image", "reference", "stylize", "output-image"],
      style: "reference-driven",
      action: "create-workflow",
    },
  },
};

function genericResponse(content: string): SkillResponse {
  const lc = content.toLowerCase();
  if (/(视频|video|motion|animate)/.test(lc)) return SKILL_RESPONSES["short-video"];
  if (/(海报|poster|banner)/.test(lc)) return SKILL_RESPONSES["poster"];
  if (/(分镜|storyboard|script|脚本)/.test(lc)) return SKILL_RESPONSES["storyboard"];
  if (/(广告|product|ad|商品)/.test(lc)) return SKILL_RESPONSES["product-ad"];
  const nodes: WorkflowNodeType[] = ["prompt", "image-generate"];
  return {
    reply:
      "Here's a starting point. I drafted a prompt and an image generation step — tweak the wording, pick an aspect, and run it. Want me to extend it into a video?",
    suggestion: {
      title: "Concept Starter",
      description: "A prompt card plus an image generation node to explore your idea.",
      nodes,
      aspect: "16:9",
      camera: "static",
      style: "clean, cinematic",
      action: "apply-canvas",
    },
  };
}

const WELCOME: AgentMessage = {
  id: "welcome",
  role: "assistant",
  content:
    "Hi, I'm your Creative Agent. Describe an idea — a product, a scene, a story — and I'll suggest the right canvas cards or a node workflow to make it real.",
  createdAt: Date.now(),
};

export const useAgentStore = create<AgentState>((set, get) => ({
  messages: [WELCOME],
  thinking: false,
  model: "aura-image-1",
  setModel: (model) => set({ model }),

  sendMessage: async (content, skill) => {
    if (!content.trim() || get().thinking) return;
    const userMsg: AgentMessage = {
      id: uid("msg"),
      role: "user",
      content,
      createdAt: Date.now(),
      skill,
    };
    const pendingId = uid("msg");
    set((s) => ({
      messages: [
        ...s.messages,
        userMsg,
        { id: pendingId, role: "assistant", content: "", createdAt: Date.now(), pending: true },
      ],
      thinking: true,
    }));

    await sleep(700 + Math.random() * 500);

    const res = skill && SKILL_RESPONSES[skill] ? SKILL_RESPONSES[skill] : genericResponse(content);
    set((s) => ({
      thinking: false,
      messages: s.messages.map((m) =>
        m.id === pendingId
          ? { ...m, pending: false, content: res.reply, suggestion: res.suggestion }
          : m,
      ),
    }));
  },

  setMessages: (messages) => set({ messages }),
  reset: () => set({ messages: [WELCOME], thinking: false }),
}));
