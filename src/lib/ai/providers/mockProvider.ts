import type {
  AIProvider,
  CostEstimate,
  EditImageInput,
  EnhancePromptInput,
  GenerateAudioInput,
  GenerateImageInput,
  GenerateVideoInput,
  ModelCapability,
  ModelConfig,
  ProviderProgress,
} from "@/types";
import {
  mockEnhancedPrompt,
  mockImage,
  mockVideoPoster,
  mockWaveform,
} from "@/lib/ai/mockAssets";

const MODELS: ModelConfig[] = [
  {
    id: "aura-image-1",
    name: "Aura Image v1",
    provider: "mock",
    capabilities: ["image", "image-edit"],
    baseCost: 4,
    badge: "Fast",
  },
  {
    id: "aura-image-pro",
    name: "Aura Image Pro",
    provider: "mock",
    capabilities: ["image", "image-edit"],
    baseCost: 8,
    badge: "HQ",
  },
  {
    id: "aura-motion-1",
    name: "Aura Motion v1",
    provider: "mock",
    capabilities: ["video"],
    baseCost: 18,
    badge: "Video",
  },
  {
    id: "aura-voice-1",
    name: "Aura Voice v1",
    provider: "mock",
    capabilities: ["audio"],
    baseCost: 6,
  },
  {
    id: "aura-prompt-1",
    name: "Aura Prompt Enhancer",
    provider: "mock",
    capabilities: ["prompt"],
    baseCost: 1,
  },
];

const COST: Record<ModelCapability, number> = {
  image: 4,
  "image-edit": 5,
  video: 18,
  audio: 6,
  prompt: 1,
};

async function simulate(
  durationMs: number,
  onProgress?: (p: ProviderProgress) => void,
  stages: string[] = ["Queued", "Encoding", "Diffusing", "Refining", "Finalizing"],
): Promise<number> {
  const start = performance.now();
  const steps = 24;
  for (let i = 1; i <= steps; i++) {
    await new Promise((r) => setTimeout(r, durationMs / steps));
    const progress = Math.min(100, Math.round((i / steps) * 100));
    const stage = stages[Math.min(stages.length - 1, Math.floor((i / steps) * stages.length))];
    onProgress?.({ progress, stage });
  }
  return performance.now() - start;
}

export const mockProvider: AIProvider = {
  id: "mock",
  name: "Auralis Mock Engine",
  configured: true,
  models: MODELS,

  async generateImage(input: GenerateImageInput, onProgress) {
    const elapsedMs = await simulate(2200, onProgress);
    const seed = `${input.prompt}|${input.styleTags?.join(",") ?? ""}`;
    const [w, h] = aspectToSize(input.aspect);
    return { kind: "image", src: mockImage(seed, w, h), elapsedMs };
  },

  async editImage(input: EditImageInput, onProgress) {
    const elapsedMs = await simulate(1800, onProgress, [
      "Reading image",
      "Masking",
      "Editing",
      "Blending",
    ]);
    return {
      kind: "image",
      src: mockImage(`edit:${input.instruction}:${input.src.slice(-12)}`),
      elapsedMs,
    };
  },

  async generateVideo(input: GenerateVideoInput, onProgress) {
    const elapsedMs = await simulate(3400, onProgress, [
      "Queued",
      "Keyframing",
      "Animating",
      "Interpolating",
      "Rendering",
    ]);
    const seed = input.prompt ?? input.image ?? "motion";
    return {
      kind: "video",
      poster: mockVideoPoster(seed),
      src: mockVideoPoster(seed),
      duration: `${input.duration ?? 5}s`,
      elapsedMs,
    };
  },

  async generateAudio(input: GenerateAudioInput, onProgress) {
    const elapsedMs = await simulate(1600, onProgress, [
      "Analyzing",
      "Composing",
      "Synthesizing",
    ]);
    return {
      kind: "audio",
      src: mockWaveform(input.prompt),
      duration: `${input.duration ?? 8}s`,
      elapsedMs,
    };
  },

  async enhancePrompt(input: EnhancePromptInput) {
    await new Promise((r) => setTimeout(r, 500));
    return mockEnhancedPrompt(input.prompt, input.style);
  },

  estimateCost({ capability, model }): CostEstimate {
    const m = MODELS.find((x) => x.id === model);
    const credits = m?.baseCost ?? COST[capability] ?? 4;
    return { credits, note: "Estimated for the Mock Engine" };
  },
};

function aspectToSize(aspect?: string): [number, number] {
  switch (aspect) {
    case "16:9":
      return [768, 432];
    case "9:16":
      return [432, 768];
    case "4:3":
      return [768, 576];
    case "3:4":
      return [576, 768];
    case "21:9":
      return [896, 384];
    default:
      return [640, 640];
  }
}
