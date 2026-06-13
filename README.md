# Auralis Studio

The infinite AI creation canvas — a premium, multimodal AI creation workspace that unites a **Lovart-style infinite canvas** with a **node-based AI workflow editor** (LibTV / TapNow style). Built for creators, designers, short-video teams and AI video creators.

> Fully runnable offline with a built-in **Mock AI engine**. The provider architecture is ready to plug in fal.ai, Replicate, OpenAI, ComfyUI, Kling, Veo and MiniMax.

## ✨ Features

- **Magic Canvas** — an infinite, pan/zoom canvas with premium glass cards: Text, Prompt, Image, Video, Audio, Reference, Moodboard and auto-filled Generated results. Drag, resize, select, marquee-select, duplicate, rename, lock, send-to-workflow.
- **Workflow Nodes** — a React Flow node graph on a dotted grid with typed handles (text / image / video / audio / json), soft curved edges, per-node status (idle / running / success / error), progress, inline previews, run-per-node and **Run Workflow** (topological execution).
- **AI Creative Agent** — right-side chat with skill chips, model selector, message bubbles and actionable **suggestion cards** that *Apply to Canvas* or *Create Workflow*.
- **Asset Library, Generation History & Templates** in a sliding left drawer.
- **Provider-agnostic AI layer** with a unified interface and graceful "not configured" UI.
- **Local persistence** (IndexedDB) with autosave, plus credits/cost estimation, undo/redo and keyboard shortcuts.
- A high-end **landing page** with an aurora background and a 3D-tilt product preview.

## 🧱 Tech Stack

Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · Radix UI Themes · @xyflow/react · Zustand · TanStack Query · Framer Motion · Zod · lucide-react · idb-keyval.

## 🚀 Getting Started

```bash
npm install
npm run dev
# open http://localhost:3000   (landing)
# open http://localhost:3000/studio   (workspace)
```

Build for production:

```bash
npm run build && npm start
```

## ⌨️ Shortcuts

| Key | Action |
| --- | --- |
| `C` | Open AI chat |
| `N` | Add node / prompt card |
| `Space` | Pan canvas |
| `Delete` | Delete selection |
| `Cmd/Ctrl + Z` | Undo |
| `Cmd/Ctrl + S` | Save |
| `1` / `2` | Magic Canvas / Workflow Nodes |

## 🔌 Connecting real AI providers

Copy `.env.example` to `.env.local` and add the keys you have. Each provider in
`src/lib/ai/providers/*` already implements the shared `AIProvider` interface
(`generateImage`, `editImage`, `generateVideo`, `generateAudio`, `enhancePrompt`,
`estimateCost`). Replace the placeholder body with a real API call and the model
will light up in the selector automatically.

## 📁 Structure

```
src/
  app/                     # landing (/) + workspace (/studio)
  components/
    layout/  agent/  canvas/  workflow/nodes/  assets/  history/  templates/  ui/  brand/
  stores/                  # workspace, canvas, workflow, agent, asset (Zustand)
  lib/
    ai/                    # provider registry + mock + placeholders
    canvas/                # CanvasEngine math + canvas generation
    workflow/              # node definitions
    persistence/           # IndexedDB project store + sync
    agent/                 # suggestion → canvas/workflow
    hooks/                 # shortcuts + project sync/autosave
  types/                   # domain models
```

The infinite-canvas math lives behind a small `CanvasEngine` abstraction
(`src/lib/canvas/engine.ts`) so it can be swapped for tldraw or React Konva later
without touching the card components.
