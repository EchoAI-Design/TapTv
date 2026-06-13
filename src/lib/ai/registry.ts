import type { AIProvider, ModelConfig, ProviderId } from "@/types";
import { mockProvider } from "./providers/mockProvider";
import { comfyProvider } from "./providers/comfyProvider";
import { falProvider } from "./providers/falProvider";
import { replicateProvider } from "./providers/replicateProvider";
import { openaiProvider } from "./providers/openaiProvider";
import { klingProvider } from "./providers/klingProvider";
import { veoProvider } from "./providers/veoProvider";
import { minimaxProvider } from "./providers/minimaxProvider";

export const providers: Record<ProviderId, AIProvider> = {
  mock: mockProvider,
  comfy: comfyProvider,
  fal: falProvider,
  replicate: replicateProvider,
  openai: openaiProvider,
  kling: klingProvider,
  veo: veoProvider,
  minimax: minimaxProvider,
};

export const providerList: AIProvider[] = Object.values(providers);

export function getProvider(id: ProviderId): AIProvider {
  return providers[id] ?? mockProvider;
}

/** All models across providers, used by ModelSelector. */
export const allModels: ModelConfig[] = providerList.flatMap((p) => p.models);

export function getModel(id: string): ModelConfig | undefined {
  return allModels.find((m) => m.id === id);
}

/** The default active provider for the demo (fully offline). */
export const DEFAULT_PROVIDER: ProviderId = "mock";

export function providerForModel(modelId: string): AIProvider {
  const model = getModel(modelId);
  return model ? getProvider(model.provider) : mockProvider;
}
