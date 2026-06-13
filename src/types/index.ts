/* ============================================================
   Auralis Studio — Core domain types
   ============================================================ */

export type WorkspaceMode = "magic-canvas" | "workflow-nodes";
export type ThemeMode = "dark" | "light";
export type LanguageMode = "zh" | "en";
export type ExpertiseMode = "simple" | "expert";

export type TaskStatus = "idle" | "queued" | "running" | "success" | "error";
export type AssetKind = "image" | "video" | "audio" | "text" | "prompt";

export type AspectRatio = "1:1" | "16:9" | "9:16" | "4:3" | "3:4" | "21:9";

/* ---------------------------- Canvas ---------------------------- */

export type CanvasCardType =
  | "text"
  | "prompt"
  | "image"
  | "video"
  | "audio"
  | "reference"
  | "generated"
  | "moodboard";

export interface CanvasTransform {
  x: number;
  y: number;
  scale: number;
}

export interface PromptData {
  positive: string;
  negative: string;
  styleTags: string[];
  camera: string;
  aspect: AspectRatio;
  model: string;
}

export interface CanvasObject {
  id: string;
  type: CanvasCardType;
  x: number;
  y: number;
  width: number;
  height: number;
  z: number;
  rotation?: number;
  locked?: boolean;
  title?: string;
  /** text / summary content */
  text?: string;
  /** media source (image/video/audio url or data uri) */
  src?: string;
  /** poster / thumbnail for video */
  poster?: string;
  /** duration label for video/audio */
  duration?: string;
  /** structured prompt for prompt cards */
  prompt?: PromptData;
  /** reference / moodboard children sources */
  items?: string[];
  /** generation state for generated cards */
  status?: TaskStatus;
  progress?: number;
  groupId?: string;
  createdAt: number;
}

/* ---------------------------- Workflow ---------------------------- */

export type WorkflowNodeType =
  // Input
  | "text"
  | "prompt"
  | "image"
  | "video"
  | "audio"
  | "reference"
  // Generate
  | "image-generate"
  | "image-to-image"
  | "text-to-video"
  | "image-to-video"
  | "audio-generate"
  // Edit
  | "inpaint"
  | "outpaint"
  | "remove-bg"
  | "stylize"
  | "upscale"
  // Story
  | "script"
  | "storyboard"
  | "shot"
  | "character"
  | "consistency"
  // Output
  | "output-image"
  | "output-video"
  | "publish"
  | "save-asset";

export type HandleDataType = "text" | "image" | "video" | "audio" | "json";

export interface NodeHandleDef {
  id: string;
  label: string;
  dataType: HandleDataType;
}

/** Note: declared as a `type` (not interface) so it satisfies the
 *  `Record<string, unknown>` constraint required by @xyflow/react's Node. */
export type WorkflowNodeData = {
  type: WorkflowNodeType;
  label: string;
  status: TaskStatus;
  progress: number;
  /** editable params keyed by name */
  params: Record<string, unknown>;
  /** preview result */
  result?: {
    kind: AssetKind;
    src?: string;
    text?: string;
    duration?: string;
  };
  error?: string;
  elapsedMs?: number;
  estimatedCredits?: number;
};

export interface WorkflowEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string | null;
  targetHandle?: string | null;
  dataType?: HandleDataType;
}

/* ---------------------------- Assets / Tasks ---------------------------- */

export interface Asset {
  id: string;
  kind: AssetKind;
  name: string;
  src?: string;
  poster?: string;
  text?: string;
  duration?: string;
  favorite: boolean;
  tags: string[];
  createdAt: number;
}

export interface GenerationTask {
  id: string;
  label: string;
  kind: AssetKind;
  status: TaskStatus;
  progress: number;
  provider: string;
  model: string;
  credits: number;
  createdAt: number;
  completedAt?: number;
  elapsedMs?: number;
  result?: { src?: string; text?: string; poster?: string; duration?: string };
  error?: string;
}

/* ---------------------------- AI Providers ---------------------------- */

export type ProviderId =
  | "mock"
  | "comfy"
  | "fal"
  | "replicate"
  | "openai"
  | "kling"
  | "veo"
  | "minimax";

export type ModelCapability =
  | "image"
  | "image-edit"
  | "video"
  | "audio"
  | "prompt";

export interface ModelConfig {
  id: string;
  name: string;
  provider: ProviderId;
  capabilities: ModelCapability[];
  /** credits per run, used for cost estimation */
  baseCost: number;
  badge?: string;
}

export interface GenerateImageInput {
  prompt: string;
  negative?: string;
  aspect?: AspectRatio;
  model?: string;
  reference?: string;
  styleTags?: string[];
}

export interface EditImageInput {
  src: string;
  instruction: string;
  mask?: string;
  model?: string;
}

export interface GenerateVideoInput {
  prompt?: string;
  image?: string;
  aspect?: AspectRatio;
  duration?: number;
  camera?: string;
  model?: string;
}

export interface GenerateAudioInput {
  prompt: string;
  duration?: number;
  model?: string;
}

export interface EnhancePromptInput {
  prompt: string;
  style?: string;
}

export interface ProviderResult {
  kind: AssetKind;
  src?: string;
  poster?: string;
  text?: string;
  duration?: string;
  elapsedMs: number;
}

export interface CostEstimate {
  credits: number;
  note?: string;
}

export interface ProviderProgress {
  progress: number;
  stage: string;
}

export interface AIProvider {
  id: ProviderId;
  name: string;
  configured: boolean;
  models: ModelConfig[];
  generateImage(
    input: GenerateImageInput,
    onProgress?: (p: ProviderProgress) => void,
  ): Promise<ProviderResult>;
  editImage(
    input: EditImageInput,
    onProgress?: (p: ProviderProgress) => void,
  ): Promise<ProviderResult>;
  generateVideo(
    input: GenerateVideoInput,
    onProgress?: (p: ProviderProgress) => void,
  ): Promise<ProviderResult>;
  generateAudio(
    input: GenerateAudioInput,
    onProgress?: (p: ProviderProgress) => void,
  ): Promise<ProviderResult>;
  enhancePrompt(input: EnhancePromptInput): Promise<string>;
  estimateCost(input: {
    capability: ModelCapability;
    model?: string;
  }): CostEstimate;
}

/* ---------------------------- Agent ---------------------------- */

export type AgentRole = "user" | "assistant";

export interface AgentSuggestion {
  title: string;
  description: string;
  nodes?: WorkflowNodeType[];
  aspect?: AspectRatio;
  camera?: string;
  style?: string;
  action?: "apply-canvas" | "create-workflow";
}

export interface AgentMessage {
  id: string;
  role: AgentRole;
  content: string;
  createdAt: number;
  pending?: boolean;
  suggestion?: AgentSuggestion;
  skill?: string;
}

/* ---------------------------- Project ---------------------------- */

export interface SerializedWorkflowNode {
  id: string;
  type: "workflowNode";
  position: { x: number; y: number };
  data: WorkflowNodeData;
}

export interface Project {
  id: string;
  name: string;
  mode: WorkspaceMode;
  theme?: ThemeMode;
  language?: LanguageMode;
  canvasObjects: CanvasObject[];
  canvasTransform: CanvasTransform;
  nodes: SerializedWorkflowNode[];
  edges: WorkflowEdge[];
  assets: Asset[];
  messages: AgentMessage[];
  tasks: GenerationTask[];
  credits: number;
  createdAt: number;
  updatedAt: number;
}
