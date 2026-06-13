import { createPlaceholderProvider } from "./createPlaceholder";

/** OpenAI — image generation & prompt enhancement. Set OPENAI_API_KEY to enable. */
export const openaiProvider = createPlaceholderProvider({
  id: "openai",
  name: "OpenAI",
  envKey: "OPENAI_API_KEY",
  models: [
    {
      id: "gpt-image-1",
      name: "GPT Image 1",
      provider: "openai",
      capabilities: ["image", "image-edit"],
      baseCost: 8,
    },
    {
      id: "gpt-4o-prompt",
      name: "GPT-4o Prompt",
      provider: "openai",
      capabilities: ["prompt"],
      baseCost: 1,
    },
  ],
});
