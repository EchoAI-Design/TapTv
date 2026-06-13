import type { CanvasObject } from "@/types";
import { useCanvasStore } from "@/stores/useCanvasStore";
import { useWorkspaceStore } from "@/stores/useWorkspaceStore";
import { useAssetStore } from "@/stores/useAssetStore";
import { providerForModel } from "@/lib/ai/registry";
import { uid } from "@/lib/utils";

/** Runs an image generation from a prompt card and back-fills the result as a
 *  new "generated" card placed next to the source — never in a modal. */
export async function runCanvasGeneration(prompt: CanvasObject): Promise<void> {
  const canvas = useCanvasStore.getState();
  const workspace = useWorkspaceStore.getState();
  const assets = useAssetStore.getState();

  const p = prompt.prompt;
  if (!p || !p.positive.trim()) return;

  const provider = providerForModel(p.model);
  if (!provider.configured) {
    canvas.addObject({
      type: "text",
      x: prompt.x + prompt.width + 40,
      y: prompt.y,
      title: "Provider not configured",
      text: `${provider.name} needs an API key. Switch to the Mock engine to preview generation.`,
    });
    return;
  }

  const card = canvas.addObject({
    type: "generated",
    x: prompt.x + prompt.width + 40,
    y: prompt.y,
    title: "Generating…",
    status: "running",
    progress: 4,
    prompt: p,
  });

  const taskId = uid("task");
  const est = provider.estimateCost({ capability: "image", model: p.model });
  assets.addTask({
    id: taskId,
    label: "Image generation",
    kind: "image",
    status: "running",
    progress: 0,
    provider: provider.id,
    model: p.model,
    credits: est.credits,
    createdAt: Date.now(),
  });

  try {
    const result = await provider.generateImage(
      {
        prompt: p.positive,
        negative: p.negative,
        aspect: p.aspect,
        model: p.model,
        styleTags: p.styleTags,
      },
      ({ progress }) => {
        useCanvasStore.getState().updateObject(card.id, { progress });
        useAssetStore.getState().updateTask(taskId, { progress });
      },
    );

    useCanvasStore.getState().updateObject(card.id, {
      status: "success",
      progress: 100,
      src: result.src,
      title: p.positive.slice(0, 40),
    });
    workspace.spendCredits(est.credits);
    assets.updateTask(taskId, {
      status: "success",
      progress: 100,
      completedAt: Date.now(),
      elapsedMs: result.elapsedMs,
      result: { src: result.src },
    });
    assets.addAsset({
      kind: "image",
      name: p.positive.slice(0, 30) || "Generated image",
      src: result.src,
      tags: p.styleTags,
    });
  } catch (err) {
    useCanvasStore.getState().updateObject(card.id, {
      status: "error",
      title: "Generation failed",
      text: err instanceof Error ? err.message : "Error",
    });
    assets.updateTask(taskId, { status: "error", error: "Generation failed" });
  }
}
