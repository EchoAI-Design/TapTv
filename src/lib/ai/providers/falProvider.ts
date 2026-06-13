import { createPlaceholderProvider } from "./createPlaceholder";

/** fal.ai — fast hosted image/video models. Set FAL_KEY to enable. */
export const falProvider = createPlaceholderProvider({
  id: "fal",
  name: "fal.ai",
  envKey: "FAL_KEY",
  models: [
    {
      id: "fal-flux-dev",
      name: "FLUX.1 [dev]",
      provider: "fal",
      capabilities: ["image"],
      baseCost: 5,
      badge: "FLUX",
    },
    {
      id: "fal-flux-edit",
      name: "FLUX Edit",
      provider: "fal",
      capabilities: ["image-edit"],
      baseCost: 6,
    },
  ],
});
