import { createPlaceholderProvider } from "./createPlaceholder";

/** MiniMax (Hailuo) — video & audio generation. Set MINIMAX_API_KEY to enable. */
export const minimaxProvider = createPlaceholderProvider({
  id: "minimax",
  name: "MiniMax",
  envKey: "MINIMAX_API_KEY",
  models: [
    {
      id: "hailuo-02",
      name: "Hailuo 02",
      provider: "minimax",
      capabilities: ["video"],
      baseCost: 24,
    },
    {
      id: "minimax-speech",
      name: "MiniMax Speech",
      provider: "minimax",
      capabilities: ["audio"],
      baseCost: 5,
    },
  ],
});
