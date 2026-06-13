import { createPlaceholderProvider } from "./createPlaceholder";

/** Kling — image-to-video & text-to-video. Set KLING_API_KEY to enable. */
export const klingProvider = createPlaceholderProvider({
  id: "kling",
  name: "Kling",
  envKey: "KLING_API_KEY",
  models: [
    {
      id: "kling-v2",
      name: "Kling v2",
      provider: "kling",
      capabilities: ["video"],
      baseCost: 28,
      badge: "I2V",
    },
  ],
  costs: { video: 28 },
});
