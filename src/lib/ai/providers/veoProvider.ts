import { createPlaceholderProvider } from "./createPlaceholder";

/** Google Veo — high-fidelity text-to-video. Set VEO_API_KEY to enable. */
export const veoProvider = createPlaceholderProvider({
  id: "veo",
  name: "Veo",
  envKey: "VEO_API_KEY",
  models: [
    {
      id: "veo-3",
      name: "Veo 3",
      provider: "veo",
      capabilities: ["video", "audio"],
      baseCost: 36,
      badge: "T2V",
    },
  ],
  costs: { video: 36 },
});
