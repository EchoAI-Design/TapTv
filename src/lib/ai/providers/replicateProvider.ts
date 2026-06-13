import { createPlaceholderProvider } from "./createPlaceholder";

/** Replicate — broad model hub. Set REPLICATE_API_TOKEN to enable. */
export const replicateProvider = createPlaceholderProvider({
  id: "replicate",
  name: "Replicate",
  envKey: "REPLICATE_API_TOKEN",
  models: [
    {
      id: "replicate-sdxl",
      name: "SDXL",
      provider: "replicate",
      capabilities: ["image"],
      baseCost: 5,
    },
    {
      id: "replicate-svd",
      name: "Stable Video Diffusion",
      provider: "replicate",
      capabilities: ["video"],
      baseCost: 20,
    },
  ],
});
