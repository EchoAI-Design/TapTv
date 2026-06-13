import type {
  AIProvider,
  CostEstimate,
  ModelCapability,
  ModelConfig,
  ProviderId,
} from "@/types";

export class ProviderNotConfiguredError extends Error {
  constructor(public providerName: string) {
    super(`${providerName} is not configured. Add the API key in your environment to enable it.`);
    this.name = "ProviderNotConfiguredError";
  }
}

interface PlaceholderOptions {
  id: ProviderId;
  name: string;
  envKey: string;
  models: ModelConfig[];
  costs?: Partial<Record<ModelCapability, number>>;
}

/**
 * Builds a fully type-compatible provider that is wired but inert until an
 * API key is supplied via environment variables. The UI reads `configured`
 * to surface an elegant "Provider not configured" hint instead of failing.
 */
export function createPlaceholderProvider(opts: PlaceholderOptions): AIProvider {
  const configured = Boolean(
    typeof process !== "undefined" && process.env?.[opts.envKey],
  );
  const fail = () => {
    throw new ProviderNotConfiguredError(opts.name);
  };
  const defaultCost: Record<ModelCapability, number> = {
    image: 6,
    "image-edit": 7,
    video: 24,
    audio: 8,
    prompt: 1,
  };
  return {
    id: opts.id,
    name: opts.name,
    configured,
    models: opts.models,
    generateImage: fail,
    editImage: fail,
    generateVideo: fail,
    generateAudio: fail,
    enhancePrompt: fail,
    estimateCost({ capability }): CostEstimate {
      const credits = opts.costs?.[capability] ?? defaultCost[capability];
      return {
        credits,
        note: configured ? undefined : `${opts.name} requires configuration`,
      };
    },
  };
}
