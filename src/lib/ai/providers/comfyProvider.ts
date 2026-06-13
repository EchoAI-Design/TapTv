import { createPlaceholderProvider } from "./createPlaceholder";

/** ComfyUI — local/self-hosted node graph runner.
 *  Set COMFY_API_URL to enable. Wire the real workflow executor here. */
export const comfyProvider = createPlaceholderProvider({
  id: "comfy",
  name: "ComfyUI",
  envKey: "COMFY_API_URL",
  models: [
    {
      id: "comfy-sdxl",
      name: "SDXL (Comfy)",
      provider: "comfy",
      capabilities: ["image", "image-edit"],
      baseCost: 0,
      badge: "Local",
    },
  ],
  costs: { image: 0, "image-edit": 0, video: 0 },
});
