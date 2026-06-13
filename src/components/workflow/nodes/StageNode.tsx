"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type PointerEvent,
  type ReactNode,
  type RefObject,
  type SyntheticEvent,
} from "react";
import { createPortal } from "react-dom";
import { Handle, Position, NodeToolbar, useReactFlow } from "@xyflow/react";
import { AnimatePresence } from "framer-motion";
import {
  ImageIcon,
  Play,
  Pause,
  Plus,
  Upload,
  Box,
  MapPin,
  Camera,
  Users,
  Languages,
  Maximize2,
  ArrowUp,
  Loader2,
  ChevronDown,
  Volume2,
  VolumeX,
  Settings2,
  Sparkles,
  Scissors,
  Music,
  Image as ImageGlyph,
  Bold,
  Italic,
  List,
  ListOrdered,
  Pilcrow,
  Minus,
  Copy,
  FolderPlus,
  X,
} from "lucide-react";
import type { WorkflowNodeData, WorkflowNodeType } from "@/types";
import { NODE_DEFS } from "@/lib/workflow/nodeDefs";
import { useWorkflowStore } from "@/stores/useWorkflowStore";
import { useAssetStore } from "@/stores/useAssetStore";
import { aspectCss, aspectDimensions } from "@/lib/workflow/aspect";
import { cn, sleep, uid } from "@/lib/utils";
import {
  ConnectionMenu,
  useConnectionMenu,
  type ConnectionDirection,
  type ConnectionMenuAnchor,
} from "@/components/workflow/ConnectionMenu";

interface StageProps {
  id: string;
  data: WorkflowNodeData;
  selected: boolean;
  kind: "image" | "video" | "audio" | "text";
}

type ScreenPoint = {
  x: number;
  y: number;
};

type ConnectionLine = {
  from: ScreenPoint;
  to: ScreenPoint;
  side: "left" | "right";
};

type ExistingNodeConnection = {
  source: string;
  target: string;
  sourceHandle: string;
  targetHandle: string;
};

type ConnectDropTarget = {
  nodeId: string;
  side: "left" | "right";
  handleId: string;
};

type VideoClipSource = {
  id: string;
  label: string;
  src: string;
  duration?: number;
  fileName?: string;
  mediaKind?: "image" | "video";
  trimStart?: number;
  trimEnd?: number;
};

const CONNECT_ORB_EDGE_OFFSET = 48;
const CONNECT_ORB_SIZE = 112;
const UPLOADED_IMAGE_MAX_LANDSCAPE_WIDTH = 720;
const UPLOADED_IMAGE_MAX_LANDSCAPE_HEIGHT = 480;
const UPLOADED_IMAGE_MAX_PORTRAIT_WIDTH = 420;
const UPLOADED_IMAGE_MAX_PORTRAIT_HEIGHT = 620;
const UPLOADED_IMAGE_MIN_WIDTH = 260;
const TEXT_NODE_DEFAULT_WIDTH = 420;
const TEXT_NODE_DEFAULT_HEIGHT = 330;
const TEXT_NODE_MIN_WIDTH = 260;
const TEXT_NODE_MIN_HEIGHT = 220;
const TEXT_NODE_MAX_WIDTH = 960;
const TEXT_NODE_MAX_HEIGHT = 760;

export function StageNode({ id, data, selected, kind }: StageProps) {
  const def = NODE_DEFS[data.type];
  const Icon = def.icon;
  const { screenToFlowPosition } = useReactFlow();
  const updateNodeData = useWorkflowStore((s) => s.updateNodeData);
  const addConnectedNode = useWorkflowStore((s) => s.addConnectedNode);
  const onConnect = useWorkflowStore((s) => s.onConnect);
  const generateMedia = useWorkflowStore((s) => s.generateMedia);
  const addTask = useAssetStore((s) => s.addTask);
  const panelNodeId = useWorkflowStore((s) => s.panelNodeId);
  const suppressNodePanel = useWorkflowStore((s) => s.suppressNodePanel);
  const hasIncomingEdge = useWorkflowStore((s) => s.edges.some((edge) => edge.target === id));
  const hasOutgoingEdge = useWorkflowStore((s) => s.edges.some((edge) => edge.source === id));
  const workflowNodes = useWorkflowStore((s) => s.nodes);
  const workflowEdges = useWorkflowStore((s) => s.edges);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const textEditorRef = useRef<HTMLDivElement>(null);
  const [editing, setEditing] = useState(false);
  const [committedLine, setCommittedLine] = useState<ConnectionLine | null>(null);
  const [videoCurrentTime, setVideoCurrentTime] = useState(0);
  const [videoDuration, setVideoDuration] = useState(() => positiveNumber(data.params.duration) ?? 0);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [videoMuted, setVideoMuted] = useState(false);
  const [audioCurrentTime, setAudioCurrentTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState(() => positiveNumber(data.params.duration) ?? 0);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [audioMuted, setAudioMuted] = useState(false);
  const [videoPreviewOpen, setVideoPreviewOpen] = useState(false);
  const [textFullscreenOpen, setTextFullscreenOpen] = useState(false);
  const { menuSide, menuAnchor, options, openMenu, closeMenu, handleSelect } = useConnectionMenu(
    id,
    data.type,
    addConnectedNode,
  );

  const isVideo = kind === "video";
  const isAudio = kind === "audio";
  const isText = kind === "text";
  const isVideoClip = data.type === "image-to-video";
  const directSrc = !isText ? ((data.params.src as string) || data.result?.src) : undefined;
  const connectedVideoClips = useMemo(() => {
    if (!isVideoClip) return [];
    const clips: VideoClipSource[] = [];
    const seen = new Set<string>();
    const addClip = (clip: VideoClipSource) => {
      if (!clip.src || seen.has(clip.src)) return;
      seen.add(clip.src);
      clips.push(clip);
    };

    normalizeVideoClipSources(data.params.clipSources).forEach(addClip);

    workflowEdges
      .filter((edge) => edge.target === id)
      .forEach((edge) => {
        const source = workflowNodes.find((node) => node.id === edge.source);
        if (!source) return;
        const sourceParams = source.data.params;
        const resultSrc = source.data.result?.kind === "video" ? source.data.result.src : undefined;
        const paramSrc = typeof sourceParams.src === "string" ? sourceParams.src : undefined;
        const clipSrc = resultSrc || paramSrc;
        if (!clipSrc) return;
        const fileType = typeof sourceParams.fileType === "string" ? sourceParams.fileType : "";
        const sourceLooksVideo =
          source.data.result?.kind === "video" ||
          ["video", "text-to-video", "image-to-video", "output-video"].includes(source.data.type) ||
          fileType.startsWith("video/");
        const sourceLooksImage =
          source.data.result?.kind === "image" ||
          source.data.type === "image" ||
          fileType.startsWith("image/");
        if (!sourceLooksVideo && !sourceLooksImage) return;
        addClip({
          id: source.id,
          label: source.data.label,
          src: clipSrc,
          duration: positiveNumber(sourceParams.duration) ?? positiveNumber(sourceParams.clipEnd),
          fileName: getStringParam(sourceParams.fileName),
          mediaKind: sourceLooksVideo ? "video" : "image",
        });
      });

    return clips;
  }, [data.params.clipSources, id, isVideoClip, workflowEdges, workflowNodes]);
  const upstreamVideoSrc = connectedVideoClips[0]?.src ?? "";
  const src = directSrc || upstreamVideoSrc || undefined;
  const aspect = (data.params.aspect as string) ?? "16:9";
  const dims = aspectDimensions(aspect);
  const mediaWidth = positiveNumber(data.params.mediaWidth);
  const mediaHeight = positiveNumber(data.params.mediaHeight);
  const hasMediaDimensions = !!src && !!mediaWidth && !!mediaHeight;
  const uploadedImageSize =
    src && !isVideo && !isAudio && mediaWidth && mediaHeight
      ? getUploadedImageStageSize(mediaWidth, mediaHeight)
      : null;
  const mediaAspectRatio = hasMediaDimensions ? `${mediaWidth} / ${mediaHeight}` : aspectCss(aspect);
  const mediaBadge =
    uploadedImageSize && mediaWidth && mediaHeight ? `${mediaWidth} × ${mediaHeight}` : dims.label;
  const running = data.status === "running";
  const label = getStageLabel(data.type, data.label, def.label);
  const textWidth = clampNumber(positiveNumber(data.params.width) ?? TEXT_NODE_DEFAULT_WIDTH, TEXT_NODE_MIN_WIDTH, TEXT_NODE_MAX_WIDTH);
  const textHeight = clampNumber(positiveNumber(data.params.height) ?? TEXT_NODE_DEFAULT_HEIGHT, TEXT_NODE_MIN_HEIGHT, TEXT_NODE_MAX_HEIGHT);
  const textBackground = getStringParam(data.params.backgroundColor) ?? "#202020";
  const canUploadMedia = kind === "image" || kind === "video" || kind === "audio";
  const shouldShowUpload = canUploadMedia && !src;
  const shouldUseCompactMediaStage = isVideo || isAudio || (kind === "image" && shouldShowUpload);
  const stageWidth =
    isText || uploadedImageSize
      ? ""
      : shouldUseCompactMediaStage
        ? "w-[520px]"
        : "w-[720px]";
  const stageStyle = uploadedImageSize
    ? { width: uploadedImageSize.width }
    : isText
      ? { width: textWidth }
      : undefined;
  const inputHandleId =
    data.type === "image-to-video"
      ? def.inputs.find((input) => input.id === "video")?.id ??
        def.inputs.find((input) => input.dataType === "video")?.id ??
        def.inputs[0]?.id ??
        "in"
      : def.inputs[0]?.id ?? "in";
  const outputHandleId = def.outputs[0]?.id ?? "out";
  const stageClassName = isText ? "rounded-[26px]" : "rounded-[28px]";
  const showNodePanel = selected && panelNodeId === id && !suppressNodePanel;
  const shouldShowReplace = (isVideo || isAudio) && !!src;
  const uploadAccept = isVideo
    ? "video/mp4,video/webm,video/quicktime,video/x-m4v,video/*"
    : isAudio
      ? "audio/mpeg,audio/mp3,audio/wav,audio/x-wav,audio/aac,audio/ogg,audio/webm,audio/*"
      : "image/*";
  const uploadedFileType =
    (typeof data.params.fileType === "string" ? data.params.fileType : "") || fileTypeFromDataUrl(src);
  const shouldRenderVideoElement = isVideo && uploadedFileType.startsWith("video/");
  const shouldRenderAudioElement = isAudio && uploadedFileType.startsWith("audio/");
  const displayVideoDuration = videoDuration || positiveNumber(data.params.duration) || 0;
  const videoProgress =
    displayVideoDuration > 0 ? Math.min(100, Math.max(0, (videoCurrentTime / displayVideoDuration) * 100)) : 0;
  const displayAudioDuration = audioDuration || positiveNumber(data.params.duration) || 0;
  const audioProgress =
    displayAudioDuration > 0 ? Math.min(100, Math.max(0, (audioCurrentTime / displayAudioDuration) * 100)) : 0;
  const clipMaxDuration = Math.max(0.1, displayVideoDuration || 5);
  const clipStart = clampNumber(numberParam(data.params.clipStart) ?? 0, 0, Math.max(0, clipMaxDuration - 0.1));
  const clipEnd = clampNumber(numberParam(data.params.clipEnd) ?? Math.min(clipMaxDuration, clipStart + 5), clipStart + 0.1, clipMaxDuration);
  const clipVolume = clampNumber(numberParam(data.params.volume) ?? 100, 0, 150);

  useEffect(() => {
    if (!isVideoClip || !videoRef.current) return;
    videoRef.current.volume = Math.min(1, clipVolume / 100);
  }, [clipVolume, isVideoClip]);

  const openConnectionMenu = (
    side: "left" | "right",
    anchor?: ConnectionMenuAnchor,
    line?: ConnectionLine,
  ) => {
    setCommittedLine(line ?? null);
    openMenu(side, anchor);
  };

  const connectExistingNode = (connection: ExistingNodeConnection) => {
    setCommittedLine(null);
    closeMenu();
    onConnect(connection);
  };

  const closeConnectionMenu = () => {
    setCommittedLine(null);
    closeMenu();
  };

  const selectConnection = (type: WorkflowNodeType) => {
    const position =
      menuAnchor && menuSide
        ? getConnectedNodeDropPosition(screenToFlowPosition(menuAnchor), type, menuSide)
        : undefined;
    const direction: ConnectionDirection = menuSide === "left" ? "incoming" : "outgoing";
    setCommittedLine(null);
    handleSelect(type, position, direction);
  };

  const upload = () => fileInputRef.current?.click();

  const toggleVideoPlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (isVideoClip && (video.currentTime < clipStart || video.currentTime >= clipEnd)) {
      video.currentTime = clipStart;
      setVideoCurrentTime(clipStart);
    }
    if (video.paused) {
      void video.play();
      setVideoPlaying(true);
      return;
    }
    video.pause();
    setVideoPlaying(false);
  };

  const toggleVideoMute = () => {
    const video = videoRef.current;
    const nextMuted = !videoMuted;
    if (video) video.muted = nextMuted;
    setVideoMuted(nextMuted);
  };

  const seekVideo = (event: PointerEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    const video = videoRef.current;
    const duration = video?.duration && Number.isFinite(video.duration) ? video.duration : displayVideoDuration;
    if (!video || !duration) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    const nextTime = ratio * duration;
    video.currentTime = nextTime;
    setVideoCurrentTime(nextTime);
  };

  const toggleAudioPlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      void audio.play();
      setAudioPlaying(true);
      return;
    }
    audio.pause();
    setAudioPlaying(false);
  };

  const toggleAudioMute = () => {
    const audio = audioRef.current;
    const nextMuted = !audioMuted;
    if (audio) audio.muted = nextMuted;
    setAudioMuted(nextMuted);
  };

  const seekAudio = (event: PointerEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    const audio = audioRef.current;
    const duration = audio?.duration && Number.isFinite(audio.duration) ? audio.duration : displayAudioDuration;
    if (!audio || !duration) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    const nextTime = ratio * duration;
    audio.currentTime = nextTime;
    setAudioCurrentTime(nextTime);
  };

  const openVideoPreview = () => {
    if (!src || !isVideo) return;
    videoRef.current?.pause();
    setVideoPlaying(false);
    setVideoPreviewOpen(true);
  };

  const applyVideoClip = async () => {
    if (!src) {
      updateNodeData(id, { error: "\u8bf7\u5148\u4e0a\u4f20\u6216\u8fde\u63a5\u4e00\u6bb5\u89c6\u9891\u7d20\u6750\u3002" });
      return;
    }

    const start = Number(clipStart.toFixed(2));
    const end = Number(clipEnd.toFixed(2));
    const clipSources = normalizeVideoClipSources(data.params.clipSources);
    const nextClipSources =
      clipSources.length > 0
        ? clipSources
        : [
            {
              id: `${id}:source`,
              label: data.params.fileName ? String(data.params.fileName) : data.label || "Video",
              src,
              duration: clipMaxDuration,
              trimStart: start,
              trimEnd: end,
              mediaKind: "video" as const,
            },
          ];
    const mergedDuration = Number(
      nextClipSources
        .reduce((sum, clip) => sum + clipTrimDuration(clip), 0)
        .toFixed(2),
    );
    const startedAt = performance.now();

    updateNodeData(id, {
      status: "running",
      progress: 12,
      error: undefined,
      params: {
        ...data.params,
        src,
        clipStart: start,
        clipEnd: end,
        duration: mergedDuration,
        volume: clipVolume,
        clipSources: nextClipSources,
      },
    });

    for (const progress of [34, 58, 76, 92]) {
      await sleep(120);
      updateNodeData(id, { progress });
    }

    const elapsedMs = performance.now() - startedAt;
    updateNodeData(id, {
      status: "success",
      progress: 100,
      elapsedMs,
      params: {
        ...data.params,
        src,
        clipStart: start,
        clipEnd: end,
        duration: mergedDuration,
        volume: clipVolume,
        clipSources: nextClipSources,
        exportedAt: Date.now(),
      },
      result: {
        kind: "video",
        src,
        duration: formatMediaTime(mergedDuration),
      },
    });
    addTask({
      id: uid("task"),
      label: data.label || "Video Edit",
      kind: "video",
      status: "success",
      progress: 100,
      provider: "mock",
      model: getVideoModelLabel(data),
      credits: data.estimatedCredits ?? 0,
      createdAt: Date.now(),
      completedAt: Date.now(),
      elapsedMs,
      result: { src, duration: formatMediaTime(mergedDuration) },
    });
  };

  const onUploadMedia = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;

    const expectedKind = isVideo ? "video" : isAudio ? "audio" : "image";
    if (!file.type.startsWith(`${expectedKind}/`)) {
      updateNodeData(id, {
        error: isVideo
          ? "Only video files can be uploaded."
          : isAudio
            ? "Only audio files can be uploaded."
            : "Only image files can be uploaded.",
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const src = String(reader.result ?? "");
      if (!src) return;
      if (isVideo) {
        const video = document.createElement("video");
        video.onloadedmetadata = () => {
          const duration = Number.isFinite(video.duration) ? Number(video.duration.toFixed(1)) : undefined;
          updateNodeData(id, {
            status: "success",
            progress: 100,
            error: undefined,
            params: {
              ...data.params,
              src,
              fileName: file.name,
              fileType: file.type,
              mediaWidth: video.videoWidth || 2048,
              mediaHeight: video.videoHeight || 1152,
              duration,
              fileSize: file.size,
              uploadedAt: Date.now(),
            },
            result: {
              kind: "video",
              src,
              duration: duration ? formatMediaTime(duration) : undefined,
            },
          });
        };
        video.onerror = () => {
          updateNodeData(id, { error: "Video upload failed. Please try another file." });
        };
        video.src = src;
        return;
      }

      if (isAudio) {
        const audio = document.createElement("audio");
        audio.onloadedmetadata = () => {
          const duration = Number.isFinite(audio.duration) ? Number(audio.duration.toFixed(1)) : undefined;
          updateNodeData(id, {
            status: "success",
            progress: 100,
            error: undefined,
            params: {
              ...data.params,
              src,
              fileName: file.name,
              fileType: file.type,
              duration,
              fileSize: file.size,
              uploadedAt: Date.now(),
            },
            result: {
              kind: "audio",
              src,
              duration: duration ? formatMediaTime(duration) : undefined,
            },
          });
        };
        audio.onerror = () => {
          updateNodeData(id, { error: "Audio upload failed. Please try another file." });
        };
        audio.src = src;
        return;
      }

      const image = new window.Image();
      image.onload = () => {
        updateNodeData(id, {
          status: "success",
          progress: 100,
          error: undefined,
          params: {
            ...data.params,
            src,
            fileName: file.name,
            fileType: file.type,
            mediaWidth: image.naturalWidth,
            mediaHeight: image.naturalHeight,
          },
          result: { kind: "image", src },
        });
      };
      image.onerror = () => {
        updateNodeData(id, { error: "Image upload failed. Please try another file." });
      };
      image.src = src;
    };
    reader.onerror = () => {
      updateNodeData(id, {
        error: isVideo
          ? "Video upload failed. Please try another file."
          : isAudio
            ? "Audio upload failed. Please try another file."
            : "Image upload failed. Please try another file.",
      });
    };
    reader.readAsDataURL(file);
  };

  return (
    <>
    <div data-stage-node-id={id} className={cn("relative", stageWidth)} style={stageStyle}>
      {/* header above the card */}
      <div className={cn("relative mb-3 flex min-h-7 items-center gap-1.5 px-2", !isText && "text-white/56")}>
        <Icon className="h-4 w-4 text-white/58" />
        {editing ? (
          <input
            autoFocus
            value={data.label}
            onChange={(e) => updateNodeData(id, { label: e.target.value })}
            onBlur={() => setEditing(false)}
            onKeyDown={(e) => e.key === "Enter" && setEditing(false)}
            className="nodrag rounded bg-black/40 px-1 text-lg text-white/90 outline-none ring-1 ring-white/15"
          />
        ) : (
          <span
            onDoubleClick={() => setEditing(true)}
            className="truncate text-lg font-medium leading-none text-white/72"
            title="Double click to rename"
          >
            {label}
          </span>
        )}
        {canUploadMedia && (
          <input
            ref={fileInputRef}
            type="file"
            accept={uploadAccept}
            className="hidden"
            onChange={onUploadMedia}
          />
        )}
        {shouldShowUpload && (
          <button
            type="button"
            onClick={upload}
            className="nodrag absolute left-1/2 top-0 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-[#202124]/96 px-4 py-2 text-[13px] text-white/84 shadow-[0_12px_34px_rgba(0,0,0,0.34),inset_0_0_0_1px_rgba(255,255,255,0.08)] backdrop-blur-lg transition-colors hover:bg-[#292a2d] hover:text-white"
          >
            <Upload className="h-3.5 w-3.5" /> 上传
          </button>
        )}
      </div>

      {/* card + connection handles (non-clipping wrapper) */}
      <div className="relative">
        <StageConnectButton
          nodeId={id}
          nodeType={data.type}
          side="left"
          handleId={inputHandleId}
          connected={hasIncomingEdge}
          active={selected || menuSide === "left" || committedLine?.side === "left"}
          hidden={committedLine?.side === "left"}
          onOpen={(anchor, line) => openConnectionMenu("left", anchor, line)}
          onConnectExisting={connectExistingNode}
        />
        <Handle
          id={inputHandleId}
          type="target"
          position={Position.Left}
          className="!z-10 !h-2 !w-2 !border-0 !bg-transparent"
          style={{ top: "50%", left: 0 }}
        />
        <StageConnectButton
          nodeId={id}
          nodeType={data.type}
          side="right"
          handleId={outputHandleId}
          connected={hasOutgoingEdge}
          active={selected || menuSide === "right" || committedLine?.side === "right"}
          hidden={committedLine?.side === "right"}
          onOpen={(anchor, line) => openConnectionMenu("right", anchor, line)}
          onConnectExisting={connectExistingNode}
        />
        <Handle
          id={outputHandleId}
          type="source"
          position={Position.Right}
          className={cn("!z-10 !h-2 !w-2 !border-0 !bg-transparent", !selected && "!pointer-events-none")}
          style={{ top: "50%", right: 0 }}
        />

        <div
          data-stage-card-id={id}
          className={cn(
            "relative overflow-hidden bg-[#202020] transition-[box-shadow,background-color]",
            "shadow-[inset_0_0_0_2px_rgba(255,255,255,0.34),0_30px_90px_rgba(0,0,0,0.28)]",
            stageClassName,
            selected
              ? "shadow-[inset_0_0_0_2px_rgba(255,255,255,0.38),0_30px_90px_rgba(0,0,0,0.32)]"
              : "",
            running && "shadow-[inset_0_0_0_2px_rgba(95,211,255,0.38),0_30px_90px_rgba(0,0,0,0.32)]",
          )}
          style={isText ? { backgroundColor: textBackground } : undefined}
        >
          {src ? (
          isAudio ? (
            <AudioStagePreview
              src={src}
              data={data}
              running={running}
              audioRef={audioRef}
              shouldRenderAudioElement={shouldRenderAudioElement}
              currentTime={audioCurrentTime}
              duration={displayAudioDuration}
              progress={audioProgress}
              playing={audioPlaying}
              muted={audioMuted}
              onUpload={upload}
              onTogglePlay={toggleAudioPlay}
              onToggleMute={toggleAudioMute}
              onSeek={seekAudio}
              onLoadedMetadata={(event) => {
                const duration = Number.isFinite(event.currentTarget.duration) ? event.currentTarget.duration : 0;
                setAudioDuration(duration);
                setAudioCurrentTime(event.currentTarget.currentTime || 0);
                setAudioPlaying(!event.currentTarget.paused);
                setAudioMuted(event.currentTarget.muted);
              }}
              onTimeUpdate={(event) => setAudioCurrentTime(event.currentTarget.currentTime)}
              onPlay={() => setAudioPlaying(true)}
              onPause={() => setAudioPlaying(false)}
              onEnded={() => setAudioPlaying(false)}
            />
          ) : (
          <div className="relative" style={{ aspectRatio: mediaAspectRatio }}>
            {shouldShowReplace && (
              <button
                type="button"
                onClick={upload}
                onPointerDown={(event) => event.stopPropagation()}
                className="nodrag absolute left-3 top-3 z-20 inline-flex items-center gap-2 rounded-2xl bg-[#242424]/90 px-4 py-2.5 text-sm font-semibold text-white/90 shadow-[0_18px_42px_rgba(0,0,0,0.38),inset_0_0_0_1px_rgba(255,255,255,0.08)] backdrop-blur-xl transition-colors hover:bg-[#303030] hover:text-white"
              >
                <Upload className="h-4 w-4" />
                替换
              </button>
            )}
            {shouldRenderVideoElement ? (
              <>
                <video
                  ref={videoRef}
                  src={src}
                  className="h-full w-full object-cover"
                  muted={videoMuted}
                  playsInline
                  preload="metadata"
                  onLoadedMetadata={(event) => {
                    const duration = Number.isFinite(event.currentTarget.duration) ? event.currentTarget.duration : 0;
                    setVideoDuration(duration);
                    if (isVideoClip) {
                      event.currentTarget.currentTime = Math.min(clipStart, Math.max(0, duration - 0.1));
                    }
                    setVideoCurrentTime(event.currentTarget.currentTime || 0);
                    setVideoPlaying(!event.currentTarget.paused);
                    setVideoMuted(event.currentTarget.muted);
                  }}
                  onTimeUpdate={(event) => {
                    const time = event.currentTarget.currentTime;
                    if (isVideoClip && time >= clipEnd) {
                      event.currentTarget.pause();
                      event.currentTarget.currentTime = clipStart;
                      setVideoPlaying(false);
                      setVideoCurrentTime(clipStart);
                      return;
                    }
                    setVideoCurrentTime(time);
                  }}
                  onPlay={() => setVideoPlaying(true)}
                  onPause={() => setVideoPlaying(false)}
                  onEnded={() => setVideoPlaying(false)}
                />
                <div className="nodrag nopan absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/72 via-black/42 to-transparent px-4 pb-3 pt-10">
                  <div className="flex items-center gap-3 text-white">
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        toggleVideoPlay();
                      }}
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-white/95 transition-colors hover:bg-white/12"
                      aria-label={videoPlaying ? "Pause video" : "Play video"}
                    >
                      {videoPlaying ? (
                        <Pause className="h-5 w-5 fill-white/90 text-white/90" />
                      ) : (
                        <Play className="h-5 w-5 fill-white/90 text-white/90" />
                      )}
                    </button>
                    <span className="w-12 shrink-0 text-left font-mono text-[15px] text-white/92">
                      {formatMediaTime(videoCurrentTime)}
                    </span>
                    <button
                      type="button"
                      onPointerDown={seekVideo}
                      className="relative h-8 min-w-0 flex-1 rounded-full"
                      aria-label="Seek video"
                    >
                      <span className="absolute left-0 right-0 top-1/2 h-px -translate-y-1/2 rounded-full bg-white/36" />
                      <span
                        className="absolute left-0 top-1/2 h-px -translate-y-1/2 rounded-full bg-white/86"
                        style={{ width: `${videoProgress}%` }}
                      />
                      <span
                        className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_18px_rgba(255,255,255,0.55)]"
                        style={{ left: `${videoProgress}%` }}
                      />
                    </button>
                    <span className="w-12 shrink-0 text-right font-mono text-[15px] text-white/92">
                      {formatMediaTime(displayVideoDuration)}
                    </span>
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        toggleVideoMute();
                      }}
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-white/90 transition-colors hover:bg-white/12"
                      aria-label={videoMuted ? "Unmute video" : "Mute video"}
                    >
                      {videoMuted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
                    </button>
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        openVideoPreview();
                      }}
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-white/90 transition-colors hover:bg-white/12"
                      aria-label="Fullscreen video"
                    >
                      <Maximize2 className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt={data.label} className="h-full w-full object-cover" />
              </>
            )}
            {isVideo && !shouldRenderVideoElement && (
              <div className="absolute inset-0 grid place-items-center">
                <span className="grid h-12 w-12 place-items-center rounded-full bg-black/40 backdrop-blur-sm">
                  <Play className="h-5 w-5 fill-white/90 text-white/90" />
                </span>
              </div>
            )}
            <span className="absolute right-2 top-2 rounded bg-black/55 px-1.5 py-0.5 font-mono text-[9px] text-white/70">
              {mediaBadge}
            </span>
            {running && (
              <div className="absolute inset-x-0 bottom-0 bg-black/50 px-3 py-2">
                <div className="flex items-center gap-1.5 text-[10px] text-white/75">
                  <Loader2 className="h-3 w-3 animate-spin text-[var(--status-run)]" /> 生成中 {data.progress}%
                </div>
              </div>
            )}
          </div>
          )
        ) : isText ? (
          <TextStageEditor
            id={id}
            data={data}
            running={running}
            editorRef={textEditorRef}
            height={textHeight}
          />
        ) : (
          <div
            className={cn(
              "flex items-center justify-center p-4",
            )}
            style={
              shouldUseCompactMediaStage
                ? { aspectRatio: aspectCss(aspect) }
                : { minHeight: isText ? 260 : 390 }
            }
          >
            {running ? (
              <Loader2 className="h-10 w-10 animate-spin text-[var(--status-run)]/70" />
            ) : isVideoClip ? (
              <Scissors className="h-[72px] w-[72px] text-white/22" />
            ) : isVideo ? (
              <Play className="h-[72px] w-[72px] text-white/22" />
            ) : isAudio ? (
              <Music className="h-[72px] w-[72px] text-white/22" />
            ) : (
              <ImageIcon className="h-[74px] w-[74px] text-white/24" />
            )}
          </div>
          )}
        </div>

        {isText && selected && (
          <TextResizeHandle id={id} width={textWidth} height={textHeight} />
        )}

        {/* connection menu */}
        <AnimatePresence>
          {menuSide && options.length > 0 && (
            <ConnectionMenu
              side={menuSide}
              options={options}
              anchor={menuAnchor}
              onSelect={selectConnection}
              onClose={closeConnectionMenu}
            />
          )}
        </AnimatePresence>
        {committedLine && <ConnectionDragLine line={committedLine} />}
      </div>

      {isText && (
        <NodeToolbar isVisible={showNodePanel} position={Position.Top} offset={12}>
          <TextFormatToolbar
            id={id}
            data={data}
            editorRef={textEditorRef}
            onExpand={() => setTextFullscreenOpen(true)}
          />
        </NodeToolbar>
      )}

      {/* composer (bottom, only when opened by direct node click) */}
      <NodeToolbar isVisible={showNodePanel} position={Position.Bottom} offset={12}>
        {isText ? (
          <TextComposer id={id} data={data} running={running} onSend={(p) => generateMedia(id, p)} />
        ) : isAudio ? (
          <AudioComposer id={id} data={data} running={running} onSend={(p) => generateMedia(id, p)} />
        ) : isVideoClip ? (
          <VideoClipComposer
            id={id}
            data={data}
            running={running}
            hasSource={!!src}
            duration={clipMaxDuration}
            start={clipStart}
            end={clipEnd}
            clips={connectedVideoClips}
            onApply={applyVideoClip}
            onExpand={openVideoPreview}
          />
        ) : (
          <Composer
            id={id}
            data={data}
            kind={kind as "image" | "video"}
            running={running}
            onSend={(p) => generateMedia(id, p)}
            onExpand={openVideoPreview}
          />
        )}
      </NodeToolbar>
    </div>
    <VideoPreviewModal
      open={videoPreviewOpen}
      src={shouldRenderVideoElement ? src : undefined}
      data={data}
      aspect={aspect}
      mediaWidth={mediaWidth}
      mediaHeight={mediaHeight}
      duration={displayVideoDuration}
      onClose={() => setVideoPreviewOpen(false)}
    />
    <TextEditorModal
      open={textFullscreenOpen}
      id={id}
      data={data}
      running={running}
      onClose={() => setTextFullscreenOpen(false)}
    />
    </>
  );
}

function VideoPreviewModal({
  open,
  src,
  data,
  aspect,
  mediaWidth,
  mediaHeight,
  duration,
  onClose,
}: {
  open: boolean;
  src?: string;
  data: WorkflowNodeData;
  aspect: string;
  mediaWidth?: number;
  mediaHeight?: number;
  duration: number;
  onClose: () => void;
}) {
  if (!open || !src || typeof document === "undefined") return null;

  const prompt = getVideoPrompt(data);
  const model = getVideoModelLabel(data);
  const quality = getStringParam(data.params.quality) ?? getStringParam(data.params.resolution) ?? "720p";
  const fileName = getStringParam(data.params.fileName) ?? "Generated video";
  const fileSize = formatFileSize(positiveNumber(data.params.fileSize));
  const createdAt = formatDateLabel(positiveNumber(data.params.uploadedAt));
  const sizeLabel = mediaWidth && mediaHeight ? `${mediaWidth} x ${mediaHeight}` : "Auto";

  const infoRows = [
    ["\u6a21\u578b", model],
    ["\u8d28\u91cf", quality],
    ["\u753b\u5e45", aspect],
    ["\u65f6\u957f", formatClockTime(duration)],
    ["\u5c3a\u5bf8", sizeLabel],
    ["\u6587\u4ef6\u5927\u5c0f", fileSize],
    ["\u6587\u4ef6\u540d", fileName],
    ["\u751f\u6210\u97f3\u9891", "\u5f00\u542f"],
    ["\u521b\u5efa\u65e5\u671f", createdAt],
    ["\u72b6\u6001", statusLabel(data.status)],
  ];

  return createPortal(
    <div
      className="fixed inset-0 z-[90] flex bg-black/88 text-white backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Video preview"
    >
      <div className="flex h-full w-full" onClick={(event) => event.stopPropagation()}>
        <div className="flex min-w-0 flex-1 items-center justify-center bg-[#060606] px-10 py-8">
          <video
            src={src}
            className="max-h-[92vh] w-full max-w-[min(78vw,1600px)] rounded-[2px] object-contain shadow-[0_40px_120px_rgba(0,0,0,0.45)]"
            controls
            autoPlay
            playsInline
          />
        </div>

        <aside className="flex h-full w-[300px] shrink-0 flex-col border-l border-white/8 bg-[#1f1f1f] px-4 py-4">
          <div className="mb-4 flex items-center justify-between">
            <div className="text-sm font-semibold text-white/86">视频详情</div>
            <button
              type="button"
              onClick={onClose}
              className="grid h-8 w-8 place-items-center rounded-full text-white/48 transition-colors hover:bg-white/8 hover:text-white"
              aria-label="Close preview"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <section className="mb-5">
            <div className="mb-2 text-xs font-semibold text-white/50">{"\u63d0\u793a\u8bcd"}</div>
            <div className="min-h-[120px] rounded-xl bg-white/8 p-3 text-sm leading-6 text-white/68">
              {prompt}
            </div>
          </section>

          <section>
            <div className="mb-2 text-xs font-semibold text-white/50">信息</div>
            <div className="rounded-xl bg-white/8 p-3">
              {infoRows.map(([label, value]) => (
                <div key={label} className="flex items-start gap-3 py-1.5 text-sm">
                  <span className="w-16 shrink-0 text-white/36">{label}</span>
                  <span className="min-w-0 flex-1 break-words text-white/72">{value}</span>
                </div>
              ))}
            </div>
          </section>

          <div className="mt-auto grid gap-2 pt-5">
            <button
              type="button"
              className="h-10 rounded-lg border border-white/12 bg-white/5 text-sm font-medium text-white/78 transition-colors hover:bg-white/10"
            >
              应用到画布
            </button>
            <button
              type="button"
              className="h-10 rounded-lg bg-white/34 text-sm font-semibold text-white transition-colors hover:bg-white/42"
            >
              下载
            </button>
          </div>
        </aside>
      </div>
    </div>,
    document.body,
  );
}

function AudioStagePreview({
  src,
  data,
  running,
  audioRef,
  shouldRenderAudioElement,
  currentTime,
  duration,
  progress,
  playing,
  muted,
  onUpload,
  onTogglePlay,
  onToggleMute,
  onSeek,
  onLoadedMetadata,
  onTimeUpdate,
  onPlay,
  onPause,
  onEnded,
}: {
  src: string;
  data: WorkflowNodeData;
  running: boolean;
  audioRef: RefObject<HTMLAudioElement | null>;
  shouldRenderAudioElement: boolean;
  currentTime: number;
  duration: number;
  progress: number;
  playing: boolean;
  muted: boolean;
  onUpload: () => void;
  onTogglePlay: () => void;
  onToggleMute: () => void;
  onSeek: (event: PointerEvent<HTMLButtonElement>) => void;
  onLoadedMetadata: (event: SyntheticEvent<HTMLAudioElement>) => void;
  onTimeUpdate: (event: SyntheticEvent<HTMLAudioElement>) => void;
  onPlay: () => void;
  onPause: () => void;
  onEnded: () => void;
}) {
  const fileName = getStringParam(data.params.fileName) ?? "Audio track";
  const fileSize = formatFileSize(positiveNumber(data.params.fileSize));
  const displayDuration = duration || positiveNumber(data.params.duration) || 8;

  return (
    <div className="relative aspect-video overflow-hidden bg-[#202020]">
      {shouldRenderAudioElement && (
        <audio
          ref={audioRef}
          src={src}
          preload="metadata"
          muted={muted}
          onLoadedMetadata={onLoadedMetadata}
          onTimeUpdate={onTimeUpdate}
          onPlay={onPlay}
          onPause={onPause}
          onEnded={onEnded}
        />
      )}

      <button
        type="button"
        onClick={onUpload}
        onPointerDown={(event) => event.stopPropagation()}
        className="nodrag absolute left-3 top-3 z-20 inline-flex items-center gap-2 rounded-2xl bg-[#242424]/90 px-4 py-2.5 text-sm font-semibold text-white/90 shadow-[0_18px_42px_rgba(0,0,0,0.38),inset_0_0_0_1px_rgba(255,255,255,0.08)] backdrop-blur-xl transition-colors hover:bg-[#303030] hover:text-white"
      >
        <Upload className="h-4 w-4" />
        {"\u66ff\u6362"}
      </button>

      <div className="absolute right-3 top-3 z-10 rounded-full bg-black/42 px-2.5 py-1 font-mono text-[10px] text-white/62">
        {formatClockTime(displayDuration)}
      </div>

      <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 px-10 pb-8 pt-12">
        <div className="grid h-16 w-16 place-items-center rounded-3xl bg-white/[0.045] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]">
          <Music className="h-9 w-9 text-white/24" />
        </div>
        <div className="flex h-14 w-full max-w-[430px] items-center justify-center gap-1.5 overflow-hidden rounded-2xl bg-black/12 px-6">
          {Array.from({ length: 42 }).map((_, index) => {
            const height = 18 + Math.round(Math.abs(Math.sin(index * 0.72)) * 28);
            return (
              <span
                key={index}
                className="w-1 rounded-full bg-white/18"
                style={{
                  height,
                  opacity: index / 42 <= progress / 100 ? 0.72 : 0.2,
                }}
              />
            );
          })}
        </div>
        {!shouldRenderAudioElement && (
          <div className="pointer-events-none absolute inset-x-8 top-16 opacity-35">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" className="mx-auto h-28 max-w-full object-contain" />
          </div>
        )}
      </div>

      <div className="nodrag nopan absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/72 via-black/34 to-transparent px-4 pb-3 pt-12">
        <div className="mb-2 flex items-center justify-between gap-3 text-[11px] text-white/56">
          <span className="min-w-0 truncate">{fileName}</span>
          <span className="shrink-0">{fileSize}</span>
        </div>
        <div className="flex items-center gap-3 text-white">
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onTogglePlay();
            }}
            disabled={!shouldRenderAudioElement}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-white/95 transition-colors hover:bg-white/12 disabled:opacity-40"
            aria-label={playing ? "Pause audio" : "Play audio"}
          >
            {playing ? <Pause className="h-5 w-5 fill-white/90 text-white/90" /> : <Play className="h-5 w-5 fill-white/90 text-white/90" />}
          </button>
          <span className="w-12 shrink-0 text-left font-mono text-[14px] text-white/88">
            {formatClockTime(currentTime)}
          </span>
          <button
            type="button"
            onPointerDown={onSeek}
            disabled={!shouldRenderAudioElement}
            className="relative h-8 min-w-0 flex-1 rounded-full disabled:opacity-60"
            aria-label="Seek audio"
          >
            <span className="absolute left-0 right-0 top-1/2 h-px -translate-y-1/2 rounded-full bg-white/28" />
            <span
              className="absolute left-0 top-1/2 h-px -translate-y-1/2 rounded-full bg-white/82"
              style={{ width: `${progress}%` }}
            />
            <span
              className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_16px_rgba(255,255,255,0.42)]"
              style={{ left: `${progress}%` }}
            />
          </button>
          <span className="w-12 shrink-0 text-right font-mono text-[14px] text-white/88">
            {formatClockTime(displayDuration)}
          </span>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onToggleMute();
            }}
            disabled={!shouldRenderAudioElement}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-white/82 transition-colors hover:bg-white/12 disabled:opacity-40"
            aria-label={muted ? "Unmute audio" : "Mute audio"}
          >
            {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {running && (
        <div className="absolute inset-x-0 bottom-0 z-30 bg-black/50 px-3 py-2">
          <div className="flex items-center gap-1.5 text-[10px] text-white/75">
            <Loader2 className="h-3 w-3 animate-spin text-[var(--status-run)]" /> Generating {data.progress}%
          </div>
        </div>
      )}
    </div>
  );
}

function positiveNumber(value: unknown) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : undefined;
}

function normalizeVideoClipSources(value: unknown): VideoClipSource[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item, index) => {
    if (!item || typeof item !== "object") return [];
    const record = item as Record<string, unknown>;
    const src = getStringParam(record.src);
    if (!src) return [];
    return [
      {
        id: getStringParam(record.id) ?? `clip-${index + 1}`,
        label: getStringParam(record.label) ?? getStringParam(record.fileName) ?? `Clip ${index + 1}`,
        src,
        duration: positiveNumber(record.duration),
        fileName: getStringParam(record.fileName),
        mediaKind: record.mediaKind === "image" ? "image" : "video",
        trimStart: numberParam(record.trimStart),
        trimEnd: numberParam(record.trimEnd),
      },
    ];
  });
}

function numberParam(value: unknown) {
  const number = Number(value);
  return Number.isFinite(number) ? number : undefined;
}

function fileTypeFromDataUrl(src?: string) {
  if (!src?.startsWith("data:")) return "";
  return src.slice(5, src.indexOf(";") > 0 ? src.indexOf(";") : undefined);
}

function formatMediaTime(seconds: number) {
  const safeSeconds = Number.isFinite(seconds) && seconds > 0 ? seconds : 0;
  return `${safeSeconds.toFixed(1)}s`;
}

function clipTrimDuration(clip: VideoClipSource) {
  const duration = clip.duration ?? 5;
  const start = clampNumber(clip.trimStart ?? 0, 0, Math.max(0, duration - 0.1));
  const end = clampNumber(clip.trimEnd ?? duration, start + 0.1, duration);
  return Number(Math.max(0.1, end - start).toFixed(2));
}

function formatClockTime(seconds: number) {
  const safeSeconds = Number.isFinite(seconds) && seconds > 0 ? seconds : 0;
  const minutes = Math.floor(safeSeconds / 60);
  const wholeSeconds = Math.floor(safeSeconds % 60);
  return `${minutes}:${String(wholeSeconds).padStart(2, "0")}`;
}

function getStringParam(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function clampNumber(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function getRichTextHtml(data: WorkflowNodeData) {
  const html = getStringParam(data.params.textHtml);
  if (html) return html;
  const text = getStringParam(data.params.text);
  return text ? textToHtml(text) : "";
}

function textToHtml(text: string) {
  return escapeHtml(text).replace(/\n/g, "<br>");
}

function escapeHtml(text: string) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function getEditorPlainText(editor: HTMLElement) {
  return editor.innerText.replace(/\u00a0/g, " ").trimEnd();
}

async function copyTextSafely(text: string) {
  if (!text) return false;
  if (typeof document === "undefined") return false;

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.left = "-9999px";
  textarea.style.top = "0";
  document.body.appendChild(textarea);
  textarea.select();
  textarea.setSelectionRange(0, textarea.value.length);

  try {
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    document.body.removeChild(textarea);
  }
}

function writeRichTextParams(
  id: string,
  editor: HTMLElement,
  updateParam: (id: string, key: string, value: unknown) => void,
) {
  updateParam(id, "textHtml", editor.innerHTML);
  updateParam(id, "text", getEditorPlainText(editor));
}

function getVideoModelLabel(data: WorkflowNodeData) {
  if (data.type === "image-to-video") {
    return getStringParam(data.params.model) ?? "Auralis Cutline";
  }
  return (
    getStringParam(data.params.model) ??
    getStringParam(data.params.modelName) ??
    getStringParam(data.params.providerModel) ??
    "Seedance 2.0 Fast"
  );
}

function getVideoPrompt(data: WorkflowNodeData) {
  return (
    getStringParam(data.params.prompt) ??
    getStringParam(data.params.text) ??
    getStringParam(data.params.input) ??
    getStringParam(data.result?.text) ??
    "\u6682\u65e0\u63d0\u793a\u8bcd"
  );
}

function formatFileSize(bytes?: number) {
  if (!bytes) return "未知";
  const mb = bytes / 1024 / 1024;
  if (mb >= 1) return `${mb.toFixed(1)} MB`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function formatDateLabel(timestamp?: number) {
  if (!timestamp) return "刚刚";
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(timestamp));
}

function statusLabel(status: WorkflowNodeData["status"]) {
  if (status === "success") return "\u6210\u529f";
  if (status === "running") return "\u8fd0\u884c\u4e2d";
  if (status === "error") return "\u5931\u8d25";
  return "\u5f85\u8fd0\u884c";
}

function getUploadedImageStageSize(originalWidth: number, originalHeight: number) {
  const ratio = originalWidth / originalHeight;
  const isLandscape = ratio >= 1;
  const maxWidth = isLandscape ? UPLOADED_IMAGE_MAX_LANDSCAPE_WIDTH : UPLOADED_IMAGE_MAX_PORTRAIT_WIDTH;
  const maxHeight = isLandscape ? UPLOADED_IMAGE_MAX_LANDSCAPE_HEIGHT : UPLOADED_IMAGE_MAX_PORTRAIT_HEIGHT;

  let width = maxWidth;
  let height = width / ratio;

  if (height > maxHeight) {
    height = maxHeight;
    width = height * ratio;
  }

  if (width < UPLOADED_IMAGE_MIN_WIDTH) {
    width = Math.min(maxWidth, UPLOADED_IMAGE_MIN_WIDTH);
  }

  return { width: Math.round(width) };
}

function StageConnectButton({
  nodeId,
  nodeType,
  side,
  handleId,
  connected,
  active,
  hidden,
  onOpen,
  onConnectExisting,
}: {
  nodeId: string;
  nodeType: WorkflowNodeType;
  side: "left" | "right";
  handleId: string;
  connected?: boolean;
  active?: boolean;
  hidden?: boolean;
  onOpen: (anchor?: ConnectionMenuAnchor, line?: ConnectionLine) => void;
  onConnectExisting?: (connection: ExistingNodeConnection) => void;
}) {
  const [magnet, setMagnet] = useState({ x: 0, y: 0, active: false });
  const [drag, setDrag] = useState<{ from: ScreenPoint; to: ScreenPoint; moved: boolean } | null>(null);

  const centerFromButton = (element: HTMLButtonElement): ScreenPoint => {
    const rect = element.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const dir = side === "right" ? 1 : -1;
    const scaledEdgeOffset = rect.width * (CONNECT_ORB_EDGE_OFFSET / CONNECT_ORB_SIZE);
    return {
      x: centerX - dir * (scaledEdgeOffset - 3),
      y: rect.top + rect.height / 2,
    };
  };

  const resetMagnet = () => setMagnet({ x: 0, y: 0, active: false });

  const onPointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    const distance = Math.hypot(dx, dy);
    const range = 64;
    const maxOffset = 22;

    if (drag) {
      const to = { x: event.clientX, y: event.clientY };
      const moved = drag.moved || Math.hypot(to.x - drag.from.x, to.y - drag.from.y) > 7;
      setDrag({ ...drag, to, moved });
      const dropTarget = moved ? getConnectDropTarget(to.x, to.y) : null;
      setConnectDropPreview(
        dropTarget && dropTarget.nodeId !== nodeId && dropTarget.side !== side ? dropTarget : null,
      );
    }

    if (distance > range) {
      setMagnet({ x: 0, y: 0, active: false });
      return;
    }

    const strength = 0.42;
    const nextX = Math.max(-maxOffset, Math.min(maxOffset, dx * strength));
    const nextY = Math.max(-maxOffset, Math.min(maxOffset, dy * strength));
    setMagnet({ x: nextX, y: nextY, active: true });
  };

  const onPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setConnectDropPreview(null);
    event.currentTarget.setPointerCapture(event.pointerId);
    const from = centerFromButton(event.currentTarget);
    setDrag({ from, to: { x: event.clientX, y: event.clientY }, moved: false });
  };

  const onPointerUp = (event: PointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();

    if (!drag) return;

    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Pointer capture may already be released by the browser.
    }

    const anchor = { x: event.clientX, y: event.clientY };
    const line = drag.moved ? { from: drag.from, to: anchor, side } : undefined;
    const dropTarget = drag.moved ? getConnectDropTarget(event.clientX, event.clientY) : null;
    setDrag(null);
    resetMagnet();
    setConnectDropPreview(null);

    if (dropTarget && dropTarget.nodeId !== nodeId && dropTarget.side !== side && onConnectExisting) {
      if (side === "right" && dropTarget.side === "left") {
        onConnectExisting({
          source: nodeId,
          target: dropTarget.nodeId,
          sourceHandle: handleId,
          targetHandle: dropTarget.handleId,
        });
        return;
      }

      if (side === "left" && dropTarget.side === "right") {
        onConnectExisting({
          source: dropTarget.nodeId,
          target: nodeId,
          sourceHandle: dropTarget.handleId,
          targetHandle: handleId,
        });
        return;
      }
    }

    onOpen(anchor, line);
  };

  const onPointerCancel = (event: PointerEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    setDrag(null);
    resetMagnet();
    setConnectDropPreview(null);
  };

  return (
    <>
      {drag && <ConnectionDragLine line={{ from: drag.from, to: drag.to, side }} />}
      <button
        data-node-connect-orb="true"
        data-node-id={nodeId}
        data-node-type={nodeType}
        data-connect-side={side}
        data-handle-id={handleId}
        onPointerMove={onPointerMove}
        onPointerLeave={resetMagnet}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
      aria-label={side === "left" ? "添加前置节点" : "添加后续节点"}
        className={cn(
          "node-connect-orb nodrag nopan absolute top-1/2 z-30 h-28 w-28 -translate-y-1/2 rounded-full",
          "text-white/55 transition-colors duration-150 hover:text-white/80",
          connected && "node-connect-orb--connected",
          !active && !drag && "node-connect-orb--dormant",
          side === "left" ? "-left-[104px]" : "-right-[104px]",
        )}
      >
      <span
        className={cn("node-connect-orb__magnet", (drag || hidden) && "opacity-0")}
        style={{
          transform: `translate3d(calc(-50% + ${magnet.x}px), calc(-50% + ${magnet.y}px), 0) scale(${magnet.active ? 1.045 : 1})`,
        }}
      >
        <span className={cn("node-connect-orb__core", connected && "node-connect-orb__core--connected")}>
          {connected && <span className="node-connect-orb__dot" />}
          <Plus className="node-connect-orb__plus h-6 w-6 stroke-[1.45]" />
        </span>
      </span>
      </button>
    </>
  );
}

function getConnectDropTarget(clientX: number, clientY: number): ConnectDropTarget | null {
  if (typeof document === "undefined") return null;

  const element = document.elementFromPoint(clientX, clientY);
  const target = element?.closest('[data-node-connect-orb="true"]') as HTMLElement | null;
  if (target) return readConnectDropTarget(target);

  const candidates = Array.from(document.querySelectorAll<HTMLElement>('[data-node-connect-orb="true"]'));
  const hit = candidates
    .map((candidate) => {
      const rect = candidate.getBoundingClientRect();
      const padding = 10;
      const inside =
        clientX >= rect.left - padding &&
        clientX <= rect.right + padding &&
        clientY >= rect.top - padding &&
        clientY <= rect.bottom + padding;
      if (!inside) return null;
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      return { candidate, distance: Math.hypot(clientX - centerX, clientY - centerY) };
    })
    .filter((item): item is { candidate: HTMLElement; distance: number } => Boolean(item))
    .sort((a, b) => a.distance - b.distance)[0]?.candidate;

  return hit ? readConnectDropTarget(hit) : null;
}

function readConnectDropTarget(target: HTMLElement): ConnectDropTarget | null {
  const nodeId = target.dataset.nodeId;
  const side = target.dataset.connectSide;
  const handleId = target.dataset.handleId;
  if (!nodeId || !handleId || (side !== "left" && side !== "right")) return null;

  return { nodeId, side, handleId };
}

let activeConnectDropKey: string | null = null;

function setConnectDropPreview(target: ConnectDropTarget | null) {
  if (typeof document === "undefined") return;

  const nextKey = target ? `${target.nodeId}:${target.side}:${target.handleId}` : null;
  if (activeConnectDropKey === nextKey) return;
  activeConnectDropKey = nextKey;

  document
    .querySelectorAll<HTMLElement>(".node-drop-target-card")
    .forEach((element) => element.classList.remove("node-drop-target-card"));
  document
    .querySelectorAll<HTMLElement>(".node-connect-orb--drop-ready")
    .forEach((element) => element.classList.remove("node-connect-orb--drop-ready"));

  if (!target) return;

  document
    .querySelectorAll<HTMLElement>("[data-stage-card-id]")
    .forEach((element) => {
      if (element.dataset.stageCardId === target.nodeId) {
        element.classList.add("node-drop-target-card");
      }
    });

  document
    .querySelectorAll<HTMLElement>('[data-node-connect-orb="true"]')
    .forEach((element) => {
      if (
        element.dataset.nodeId === target.nodeId &&
        element.dataset.connectSide === target.side &&
        element.dataset.handleId === target.handleId
      ) {
        element.classList.add("node-connect-orb--drop-ready");
      }
    });
}

function ConnectionDragLine({ line }: { line: ConnectionLine }) {
  if (typeof document === "undefined") return null;

  return createPortal(
    <svg className="node-connect-preview" aria-hidden="true">
      <path d={getConnectionPreviewPath(line)} className="node-connect-preview__path" />
      <circle cx={line.to.x} cy={line.to.y} r="2.2" className="node-connect-preview__endpoint" />
    </svg>,
    document.body,
  );
}

function getConnectionPreviewPath({ from, to, side }: ConnectionLine) {
  const dir = side === "right" ? 1 : -1;
  const start = { x: from.x + dir * 3, y: from.y };
  const distanceX = Math.abs(to.x - from.x);
  const pull = Math.max(120, distanceX * 0.54);
  const c1x = start.x + dir * pull;
  const c2x = to.x - dir * Math.max(76, distanceX * 0.22);

  return `M ${start.x} ${start.y} C ${c1x} ${start.y}, ${c2x} ${to.y}, ${to.x} ${to.y}`;
}

function getConnectedNodeDropPosition(
  anchor: ScreenPoint,
  type: WorkflowNodeType,
  side: "left" | "right",
) {
  const metrics = getApproxStageMetrics(type);

  return {
    x:
      side === "left"
        ? anchor.x - metrics.width - metrics.handleOffset
        : anchor.x + metrics.handleOffset,
    y: anchor.y - metrics.height / 2,
  };
}

function getApproxStageMetrics(type: WorkflowNodeType) {
  if (type === "text") {
    return { width: 360, height: 330, handleOffset: 0 };
  }
  if (type === "image") {
    return { width: 520, height: 293, handleOffset: 0 };
  }
  if (["video", "text-to-video", "image-to-video", "output-video"].includes(type)) {
    return { width: 520, height: 293, handleOffset: 0 };
  }
  if (["audio", "audio-generate"].includes(type)) {
    return { width: 520, height: 293, handleOffset: 0 };
  }
  if (["reference", "prompt", "script", "storyboard", "shot"].includes(type)) {
    return { width: 272, height: 220, handleOffset: 0 };
  }
  return { width: 720, height: 440, handleOffset: 0 };
}

const DEFAULT_STAGE_LABEL: Partial<Record<WorkflowNodeType, string>> = {
  text: "Text",
  image: "Image",
  "image-generate": "Image",
  "image-to-image": "Image",
  inpaint: "Image",
  outpaint: "Image",
  "remove-bg": "Image",
  stylize: "Image",
  upscale: "Image",
  video: "Video",
  "text-to-video": "Video",
  "image-to-video": "Video Edit",
  audio: "Audio",
  "audio-generate": "Audio",
};

function getStageLabel(type: WorkflowNodeType, label: string, defaultLabel: string) {
  if (label !== defaultLabel) return label;
  return DEFAULT_STAGE_LABEL[type] ?? label;
}

const TEXT_BACKGROUND_COLORS = [
  "#202020",
  "#333220",
  "#3b2f35",
  "#243537",
  "#273449",
  "#34284a",
  "#f4f0e6",
];

function TextFormatToolbar({
  id,
  data,
  editorRef,
  onExpand,
}: {
  id: string;
  data: WorkflowNodeData;
  editorRef: RefObject<HTMLDivElement | null>;
  onExpand: () => void;
}) {
  const updateParam = useWorkflowStore((s) => s.updateNodeParam);
  const addAsset = useAssetStore((s) => s.addAsset);
  const [colorOpen, setColorOpen] = useState(false);
  const [activeLabel, setActiveLabel] = useState("\u6b63\u6587");
  const background = getStringParam(data.params.backgroundColor) ?? TEXT_BACKGROUND_COLORS[0];

  const runCommand = (label: string, command: string, value?: string) => {
    const editor = editorRef.current;
    if (!editor || typeof document === "undefined") return;
    editor.focus();
    document.execCommand(command, false, value);
    writeRichTextParams(id, editor, updateParam);
    setActiveLabel(label);
  };

  const formatBlock = (label: string, block: "h1" | "h2" | "h3" | "p") => {
    runCommand(label, "formatBlock", block);
  };

  const copyAll = async () => {
    const editor = editorRef.current;
    if (!editor) return;
    const copied = await copyTextSafely(getEditorPlainText(editor));
    setActiveLabel(copied ? "\u590d\u5236\u5168\u90e8" : "\u590d\u5236\u5931\u8d25");
  };

  const saveToLibrary = () => {
    const editor = editorRef.current;
    if (!editor) return;
    const text = getEditorPlainText(editor);
    if (!text.trim()) return;
    addAsset({
      kind: "text",
      name: data.label || "Text note",
      text,
      tags: ["workflow", "document"],
    });
    setActiveLabel("\u5df2\u4fdd\u5b58");
  };

  return (
    <div className="relative">
      <div
        className="flex items-center gap-1 rounded-full px-2 py-1.5 shadow-float backdrop-blur-xl"
        style={{
          backgroundColor: "color-mix(in srgb, #19191b 94%, transparent)",
          border: "0.5px solid rgba(255,255,255,0.12)",
        }}
      >
        <button
          type="button"
          title={"\u80cc\u666f\u989c\u8272"}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => setColorOpen((open) => !open)}
          className="mr-1 grid h-7 w-7 place-items-center rounded-full bg-white/8 transition-transform active:scale-95"
        >
          <span className="h-5 w-5 rounded-full ring-1 ring-white/18" style={{ backgroundColor: background }} />
        </button>
        <span className="mx-1 h-5 w-px bg-white/12" />
        <TextToolButton label={"\u6807\u9898 1"} active={activeLabel === "\u6807\u9898 1"} onClick={() => formatBlock("\u6807\u9898 1", "h1")}>
          <span className="font-semibold">H1</span>
        </TextToolButton>
        <TextToolButton label={"\u6807\u9898 2"} active={activeLabel === "\u6807\u9898 2"} onClick={() => formatBlock("\u6807\u9898 2", "h2")}>
          <span className="font-semibold">H2</span>
        </TextToolButton>
        <TextToolButton label={"\u6807\u9898 3"} active={activeLabel === "\u6807\u9898 3"} onClick={() => formatBlock("\u6807\u9898 3", "h3")}>
          <span className="font-semibold">H3</span>
        </TextToolButton>
        <TextToolButton label={"\u6b63\u6587"} active={activeLabel === "\u6b63\u6587"} onClick={() => formatBlock("\u6b63\u6587", "p")}>
          <Pilcrow className="h-3.5 w-3.5" />
        </TextToolButton>
        <span className="mx-1 h-5 w-px bg-white/12" />
        <TextToolButton label={"\u7c97\u4f53"} active={activeLabel === "\u7c97\u4f53"} onClick={() => runCommand("\u7c97\u4f53", "bold")}>
          <Bold className="h-3.5 w-3.5" />
        </TextToolButton>
        <TextToolButton label={"\u659c\u4f53"} active={activeLabel === "\u659c\u4f53"} onClick={() => runCommand("\u659c\u4f53", "italic")}>
          <Italic className="h-3.5 w-3.5" />
        </TextToolButton>
        <TextToolButton label={"\u65e0\u5e8f\u5217\u8868"} active={activeLabel === "\u65e0\u5e8f\u5217\u8868"} onClick={() => runCommand("\u65e0\u5e8f\u5217\u8868", "insertUnorderedList")}>
          <List className="h-3.5 w-3.5" />
        </TextToolButton>
        <TextToolButton label={"\u6709\u5e8f\u5217\u8868"} active={activeLabel === "\u6709\u5e8f\u5217\u8868"} onClick={() => runCommand("\u6709\u5e8f\u5217\u8868", "insertOrderedList")}>
          <ListOrdered className="h-3.5 w-3.5" />
        </TextToolButton>
        <TextToolButton label={"\u5206\u5272\u7ebf"} active={activeLabel === "\u5206\u5272\u7ebf"} onClick={() => runCommand("\u5206\u5272\u7ebf", "insertHorizontalRule")}>
          <Minus className="h-3.5 w-3.5" />
        </TextToolButton>
        <span className="mx-1 h-5 w-px bg-white/12" />
        <TextToolButton label={"\u590d\u5236\u5168\u90e8"} active={activeLabel === "\u590d\u5236\u5168\u90e8"} onClick={copyAll}>
          <Copy className="h-3.5 w-3.5" />
        </TextToolButton>
        <TextToolButton label={"\u4fdd\u5b58\u5230\u7d20\u6750\u5e93"} active={activeLabel === "\u4fdd\u5b58\u5230\u7d20\u6750\u5e93"} onClick={saveToLibrary}>
          <FolderPlus className="h-3.5 w-3.5" />
        </TextToolButton>
        <TextToolButton label={"\u5168\u5c4f"} active={activeLabel === "\u5168\u5c4f"} onClick={onExpand}>
          <Maximize2 className="h-3.5 w-3.5" />
        </TextToolButton>
      </div>

      {activeLabel && (
        <div className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 rounded-full bg-[#2d2d2f] px-3 py-1 text-xs font-semibold text-white/86 shadow-lg">
          {activeLabel}
        </div>
      )}

      {colorOpen && (
        <div
          className="nodrag absolute left-0 top-11 z-50 grid gap-3 rounded-2xl bg-[#171717]/96 p-3 shadow-[0_24px_80px_rgba(0,0,0,0.45),inset_0_0_0_1px_rgba(255,255,255,0.08)] backdrop-blur-xl"
          onMouseDown={(event) => event.preventDefault()}
        >
          {TEXT_BACKGROUND_COLORS.map((color) => (
            <button
              key={color}
              type="button"
              title={color}
              onClick={() => {
                updateParam(id, "backgroundColor", color);
                setColorOpen(false);
                setActiveLabel("\u80cc\u666f\u989c\u8272");
              }}
              className={cn(
                "h-7 w-7 rounded-full ring-1 ring-white/14 transition-transform hover:scale-110",
                color === background && "ring-2 ring-white/70",
              )}
              style={{ backgroundColor: color }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function TextToolButton({
  label,
  active,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={cn(
        "grid h-7 min-w-7 place-items-center rounded-full px-1.5 text-[11px] text-white/45 transition-colors hover:bg-white/8 hover:text-white",
        active && "bg-white/12 text-white/86",
      )}
    >
      {children}
    </button>
  );
}

function TextStageEditor({
  id,
  data,
  running,
  editorRef,
  height,
}: {
  id: string;
  data: WorkflowNodeData;
  running: boolean;
  editorRef: RefObject<HTMLDivElement | null>;
  height: number | string;
}) {
  const updateParam = useWorkflowStore((s) => s.updateNodeParam);
  const html = getRichTextHtml(data);
  const lastHtml = useRef(html);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    if (editor.innerHTML !== html) {
      editor.innerHTML = html;
      lastHtml.current = html;
    }
  }, [editorRef, html]);

  return (
    <div className="relative box-border p-4" style={{ height }}>
      {running ? (
        <div className="absolute inset-0 grid place-items-center">
          <Loader2 className="h-9 w-9 animate-spin text-[var(--status-run)]/70" />
        </div>
      ) : (
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          data-placeholder={"\u53cc\u51fb\u5f00\u59cb\u7f16\u8f91..."}
          onInput={(event) => {
            const editor = event.currentTarget;
            lastHtml.current = editor.innerHTML;
            writeRichTextParams(id, editor, updateParam);
          }}
          onPointerDown={(event) => event.stopPropagation()}
          onPaste={() => {
            requestAnimationFrame(() => {
              const editor = editorRef.current;
              if (editor) {
                lastHtml.current = editor.innerHTML;
                writeRichTextParams(id, editor, updateParam);
              }
            });
          }}
          className="workflow-text-editor nodrag h-full overflow-auto pr-2 text-lg leading-relaxed text-white/88 outline-none"
        />
      )}
    </div>
  );
}

function TextResizeHandle({ id, width, height }: { id: string; width: number; height: number }) {
  const updateParam = useWorkflowStore((s) => s.updateNodeParam);
  const dragRef = useRef<{ x: number; y: number; width: number; height: number } | null>(null);

  return (
    <button
      type="button"
      aria-label="Resize text node"
      onPointerDown={(event) => {
        event.preventDefault();
        event.stopPropagation();
        event.currentTarget.setPointerCapture(event.pointerId);
        dragRef.current = { x: event.clientX, y: event.clientY, width, height };
      }}
      onPointerMove={(event) => {
        if (!dragRef.current) return;
        event.preventDefault();
        event.stopPropagation();
        const nextWidth = clampNumber(
          dragRef.current.width + event.clientX - dragRef.current.x,
          TEXT_NODE_MIN_WIDTH,
          TEXT_NODE_MAX_WIDTH,
        );
        const nextHeight = clampNumber(
          dragRef.current.height + event.clientY - dragRef.current.y,
          TEXT_NODE_MIN_HEIGHT,
          TEXT_NODE_MAX_HEIGHT,
        );
        updateParam(id, "width", Math.round(nextWidth));
        updateParam(id, "height", Math.round(nextHeight));
      }}
      onPointerUp={(event) => {
        event.stopPropagation();
        dragRef.current = null;
        try {
          event.currentTarget.releasePointerCapture(event.pointerId);
        } catch {
          // Pointer capture may already be released by the browser.
        }
      }}
      onPointerCancel={(event) => {
        event.stopPropagation();
        dragRef.current = null;
      }}
      className="nodrag nopan absolute -bottom-1 -right-1 z-40 h-9 w-9 cursor-nwse-resize rounded-br-[26px] text-white/72"
    >
      <span className="absolute bottom-2 right-2 h-5 w-5 rounded-br-[18px] border-b-4 border-r-4 border-white/86" />
    </button>
  );
}

function TextEditorModal({
  open,
  id,
  data,
  running,
  onClose,
}: {
  open: boolean;
  id: string;
  data: WorkflowNodeData;
  running: boolean;
  onClose: () => void;
}) {
  const modalEditorRef = useRef<HTMLDivElement>(null);
  const background = getStringParam(data.params.backgroundColor) ?? TEXT_BACKGROUND_COLORS[0];

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[92] flex items-center justify-center bg-black/78 p-8 text-white backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Text editor"
    >
      <div
        className="relative flex h-[min(88vh,980px)] w-[min(82vw,1280px)] flex-col rounded-[18px] bg-[#252525] shadow-[0_40px_140px_rgba(0,0,0,0.56),inset_0_0_0_1px_rgba(255,255,255,0.12)]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="relative flex h-14 items-center justify-center border-b border-white/8 px-5">
          <TextFormatToolbar id={id} data={data} editorRef={modalEditorRef} onExpand={onClose} />
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-white/54 transition-colors hover:bg-white/8 hover:text-white"
            aria-label="Close text editor"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="min-h-0 flex-1 p-8">
          <div
            className="h-full overflow-hidden rounded-[16px] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.14)]"
            style={{ backgroundColor: background }}
          >
            <TextStageEditor
              id={id}
              data={data}
              running={running}
              editorRef={modalEditorRef}
              height="100%"
            />
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
/* ----------------------------- composer ----------------------------- */

function VideoClipComposer({
  id,
  data,
  running,
  hasSource,
  duration,
  start,
  end,
  clips,
  onApply,
  onExpand,
}: {
  id: string;
  data: WorkflowNodeData;
  running: boolean;
  hasSource: boolean;
  duration: number;
  start: number;
  end: number;
  clips: VideoClipSource[];
  onApply: () => void | Promise<void>;
  onExpand?: () => void;
}) {
  const updateNodeData = useWorkflowStore((s) => s.updateNodeData);
  const mergeMode = getStringParam(data.params.mergeMode) ?? "sequence";
  const keepAudio = Boolean(data.params.keepAudio ?? true);
  const volume = clampNumber(numberParam(data.params.clipVolume) ?? 100, 0, 100);
  const baseClips =
    clips.length > 0
      ? clips
      : hasSource
        ? [
            {
              id: `${id}:source`,
              label: data.params.fileName ? String(data.params.fileName) : data.label || "Video",
              src: String(data.params.src ?? ""),
              duration,
              trimStart: start,
              trimEnd: end,
              mediaKind: String(data.params.fileType ?? "").startsWith("image/") ? ("image" as const) : ("video" as const),
            },
          ]
        : [];
  const displayClips = baseClips.map((clip) => {
    const maxDuration = Math.max(0.1, clip.duration ?? duration);
    return {
      ...clip,
      duration: maxDuration,
      trimStart: clampNumber(clip.trimStart ?? 0, 0, Math.max(0, maxDuration - 0.1)),
      trimEnd: clampNumber(clip.trimEnd ?? maxDuration, 0.1, maxDuration),
    };
  });
  const activeClipIndex = clampNumber(
    numberParam(data.params.activeClipIndex) ?? 0,
    0,
    Math.max(0, displayClips.length - 1),
  );
  const activeClip = displayClips[activeClipIndex];
  const activeDuration = Math.max(0.1, activeClip?.duration ?? duration);
  const activeStart = clampNumber(activeClip?.trimStart ?? start, 0, Math.max(0, activeDuration - 0.1));
  const activeEnd = clampNumber(activeClip?.trimEnd ?? end, activeStart + 0.1, activeDuration);
  const cursorClipIndex = clampNumber(
    numberParam(data.params.timelineCursorClipIndex) ?? activeClipIndex,
    0,
    Math.max(0, displayClips.length - 1),
  );
  const cursorClip = displayClips[cursorClipIndex];
  const cursorDuration = Math.max(0.1, cursorClip?.duration ?? duration);
  const cursorStart = clampNumber(cursorClip?.trimStart ?? 0, 0, Math.max(0, cursorDuration - 0.1));
  const cursorEnd = clampNumber(cursorClip?.trimEnd ?? cursorDuration, cursorStart + 0.1, cursorDuration);
  const cursorTime = clampNumber(
    numberParam(data.params.timelineCursorTime) ?? (cursorStart + cursorEnd) / 2,
    cursorStart + 0.1,
    cursorEnd - 0.1,
  );
  const totalDuration = displayClips.reduce((sum, clip) => sum + clipTrimDuration(clip), 0);

  const patchParams = (patch: Record<string, unknown>) => {
    updateNodeData(id, { params: { ...data.params, ...patch } });
  };

  const persistClips = (nextClips: VideoClipSource[], nextActive = activeClipIndex) => {
    const clampedActive = clampNumber(nextActive, 0, Math.max(0, nextClips.length - 1));
    const selected = nextClips[clampedActive];
    patchParams({
      clipSources: nextClips,
      activeClipIndex: clampedActive,
      timelineCursorClipIndex: clampedActive,
      timelineCursorTime: selected ? ((selected.trimStart ?? 0) + (selected.trimEnd ?? selected.duration ?? duration)) / 2 : undefined,
      lastSplitClipId: selected?.id,
      src: selected?.src ?? data.params.src,
      duration: nextClips.reduce((sum, clip) => sum + clipTrimDuration(clip), 0),
      clipStart: selected?.trimStart ?? 0,
      clipEnd: selected?.trimEnd ?? selected?.duration ?? duration,
    });
  };

  const selectClip = (index: number) => {
    const selected = displayClips[index];
    patchParams({
      activeClipIndex: index,
      timelineCursorClipIndex: index,
      timelineCursorTime: selected ? ((selected.trimStart ?? 0) + (selected.trimEnd ?? selected.duration ?? duration)) / 2 : undefined,
      src: selected?.src ?? data.params.src,
      clipStart: selected?.trimStart ?? 0,
      clipEnd: selected?.trimEnd ?? selected?.duration ?? duration,
    });
  };

  const pickTimelinePoint = (index: number, time: number) => {
    const selected = displayClips[index];
    if (!selected) return;
    const selectedStart = selected.trimStart ?? 0;
    const selectedEnd = selected.trimEnd ?? selected.duration ?? duration;
    const safeTime =
      selectedEnd - selectedStart > 0.24
        ? clampNumber(time, selectedStart + 0.12, selectedEnd - 0.12)
        : (selectedStart + selectedEnd) / 2;
    patchParams({
      activeClipIndex: index,
      timelineCursorClipIndex: index,
      timelineCursorTime: Number(safeTime.toFixed(2)),
      src: selected.src,
      clipStart: selectedStart,
      clipEnd: selectedEnd,
    });
  };

  const updateActiveClip = (patch: Partial<VideoClipSource>) => {
    if (!activeClip) return;
    const nextClips = displayClips.map((clip, index) => (index === activeClipIndex ? { ...clip, ...patch } : clip));
    persistClips(nextClips, activeClipIndex);
  };

  const splitClipAtCursor = () => {
    if (!cursorClip) return;
    const preferredTime = cursorTime > cursorStart + 0.12 && cursorTime < cursorEnd - 0.12 ? cursorTime : (cursorStart + cursorEnd) / 2;
    const splitTime = Number(preferredTime.toFixed(2));
    if (splitTime <= cursorStart + 0.1 || splitTime >= cursorEnd - 0.1) return;
    const first = { ...cursorClip, trimEnd: splitTime };
    const second = { ...cursorClip, id: `${cursorClip.id}-split-${displayClips.length + 1}`, label: `${cursorClip.label} · ${displayClips.length + 1}`, trimStart: splitTime };
    persistClips([...displayClips.slice(0, cursorClipIndex), first, second, ...displayClips.slice(cursorClipIndex + 1)], cursorClipIndex + 1);
  };

  const splitClipAtTime = (index: number, time?: number) => {
    const clip = displayClips[index];
    if (!clip) return;
    const splitStart = clip.trimStart ?? 0;
    const splitEnd = clip.trimEnd ?? clip.duration ?? duration;
    const preferredTime = typeof time === "number" && Number.isFinite(time) ? time : (splitStart + splitEnd) / 2;
    const splitTime = clampNumber(Number(preferredTime.toFixed(2)), splitStart + 0.12, splitEnd - 0.12);
    if (splitTime <= splitStart + 0.1 || splitTime >= splitEnd - 0.1) return;
    const first = { ...clip, trimEnd: splitTime };
    const second = { ...clip, id: `${clip.id}-split-${displayClips.length + 1}`, label: `${clip.label} · ${displayClips.length + 1}`, trimStart: splitTime };
    persistClips([...displayClips.slice(0, index), first, second, ...displayClips.slice(index + 1)], index + 1);
  };

  const splitActiveClip = splitClipAtCursor;

  const moveActiveClip = (direction: -1 | 1) => {
    const nextIndex = activeClipIndex + direction;
    if (nextIndex < 0 || nextIndex >= displayClips.length) return;
    const nextClips = [...displayClips];
    const [clip] = nextClips.splice(activeClipIndex, 1);
    nextClips.splice(nextIndex, 0, clip);
    persistClips(nextClips, nextIndex);
  };

  const removeActiveClip = () => {
    if (!activeClip) return;
    persistClips(displayClips.filter((_, index) => index !== activeClipIndex), Math.max(0, activeClipIndex - 1));
  };

  return (
    <div
      className="w-[720px] rounded-2xl p-3 shadow-float backdrop-blur-lg"
      style={{
        backgroundColor: "color-mix(in srgb, #0c0d12 92%, transparent)",
        border: "0.5px solid rgba(255,255,255,0.1)",
      }}
    >
      <div className="mb-2 flex items-center gap-1.5">
        <Chip>
          <Scissors className="h-3 w-3 text-[var(--h-video)]" />
          {"\u526a\u8f91"}
        </Chip>
        <ToggleChip active={mergeMode === "sequence"} onClick={() => patchParams({ mergeMode: mergeMode === "sequence" ? "single" : "sequence" })}>
          {"顺序合成"}
        </ToggleChip>
        <ToggleChip active={keepAudio} onClick={() => patchParams({ keepAudio: !keepAudio })}>
          {"\u539f\u58f0"}
        </ToggleChip>
        <button
          type="button"
          onClick={splitActiveClip}
          disabled={!cursorClip || cursorEnd - cursorStart < 0.3}
          className="rounded-lg bg-white/[0.075] px-2 py-1 text-[11px] text-white/70 transition-colors hover:bg-white/12 disabled:opacity-35"
        >
          {"切割"}
        </button>
        <span className="rounded-full bg-white/[0.055] px-2 py-1 text-[11px] text-white/42">
          {displayClips.length > 0 ? `${displayClips.length} clips · ${formatClockTime(totalDuration)}` : "先连接或上传视频"}
        </span>
        <button
          type="button"
          onClick={() => void onApply()}
          disabled={running || displayClips.length === 0}
          title={"\u751f\u6210\u526a\u8f91"}
          className="ml-auto grid h-7 w-7 place-items-center rounded-xl bg-white text-black transition-transform hover:scale-105 active:scale-95 disabled:opacity-45"
        >
          {running ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ArrowUp className="h-3.5 w-3.5" />}
        </button>
        <button
          type="button"
          onClick={onExpand}
          disabled={!hasSource}
          className="grid h-7 w-7 place-items-center rounded-md text-white/42 transition-colors hover:bg-white/8 hover:text-white disabled:opacity-35"
          title={"\u653e\u5927\u9884\u89c8"}
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
      </div>

      <VideoEditTimeline
        clips={displayClips}
        activeIndex={activeClipIndex}
        cursorClipIndex={cursorClipIndex}
        cursorTime={cursorTime}
        lastSplitClipId={getStringParam(data.params.lastSplitClipId)}
        totalDuration={Math.max(5, totalDuration)}
        onSelect={selectClip}
        onPick={pickTimelinePoint}
        onSplit={splitClipAtTime}
      />

      <div className="hidden">
        <div className="mb-2 flex items-center justify-between gap-2 text-[11px] text-white/44">
          <span>{activeClip ? activeClip.fileName ?? activeClip.label : "剪辑区间"}</span>
          <span className="font-mono text-white/58">
            {formatClockTime(activeStart)} - {formatClockTime(activeEnd)} / {formatClockTime(activeDuration)}
          </span>
        </div>
        <div className="relative mb-2 h-7 rounded-full bg-white/[0.055]">
          <div
            className="absolute top-1/2 h-2 -translate-y-1/2 rounded-full bg-white/12"
            style={{
              left: `${(activeStart / activeDuration) * 100}%`,
              width: `${Math.max(0, ((activeEnd - activeStart) / activeDuration) * 100)}%`,
            }}
          />
          <span
            className="absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_16px_rgba(255,255,255,0.34)]"
            style={{ left: `${(activeStart / activeDuration) * 100}%` }}
          />
          <span
            className="absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_16px_rgba(255,255,255,0.34)]"
            style={{ left: `${(activeEnd / activeDuration) * 100}%` }}
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="range"
            min={0}
            max={activeDuration}
            step={0.1}
            value={activeStart}
            onPointerDown={(event) => event.stopPropagation()}
            onChange={(event) => {
              const value = clampNumber(Number(event.target.value), 0, Math.max(0, activeEnd - 0.1));
              updateActiveClip({ trimStart: Number(value.toFixed(2)) });
            }}
            className="nodrag accent-white"
            aria-label="Clip start"
          />
          <input
            type="range"
            min={0.1}
            max={activeDuration}
            step={0.1}
            value={activeEnd}
            onPointerDown={(event) => event.stopPropagation()}
            onChange={(event) => {
              const value = clampNumber(Number(event.target.value), activeStart + 0.1, activeDuration);
              updateActiveClip({ trimEnd: Number(value.toFixed(2)) });
            }}
            className="nodrag accent-white"
            aria-label="Clip end"
          />
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <button type="button" onClick={() => moveActiveClip(-1)} disabled={!activeClip || activeClipIndex === 0} className="rounded-lg bg-white/[0.055] px-2 py-1 text-[11px] text-white/62 hover:bg-white/10 disabled:opacity-35">
            {"左移"}
          </button>
          <button type="button" onClick={() => moveActiveClip(1)} disabled={!activeClip || activeClipIndex === displayClips.length - 1} className="rounded-lg bg-white/[0.055] px-2 py-1 text-[11px] text-white/62 hover:bg-white/10 disabled:opacity-35">
            {"右移"}
          </button>
          <button type="button" onClick={splitActiveClip} disabled={!activeClip || activeEnd - activeStart < 0.3} className="rounded-lg bg-white/[0.055] px-2 py-1 text-[11px] text-white/62 hover:bg-white/10 disabled:opacity-35">
            {"分割"}
          </button>
          <button type="button" onClick={removeActiveClip} disabled={!activeClip} className="rounded-lg bg-white/[0.055] px-2 py-1 text-[11px] text-white/62 hover:bg-white/10 disabled:opacity-35">
            {"删除"}
          </button>
          <div className="ml-auto flex items-center gap-2 rounded-full bg-white/[0.055] px-2 py-1 text-[11px] text-white/54">
            <Volume2 className="h-3 w-3" />
            <input
              type="range"
              min={0}
              max={100}
              value={volume}
              onPointerDown={(event) => event.stopPropagation()}
              onChange={(event) => patchParams({ clipVolume: Number(event.target.value) })}
              className="nodrag w-20 accent-white"
              aria-label="Clip volume"
            />
            <span className="w-8 text-right font-mono">{volume}%</span>
          </div>
        </div>
      </div>

      {/*
      <div className="hidden">
        <span className="mr-1 max-w-[260px] truncate text-[11px] text-white/44">
          {activeClip ? activeClip.fileName ?? activeClip.label : "选择时间轴片段"}
        </span>
        <span className="rounded-full bg-white/[0.055] px-2 py-1 font-mono text-[11px] text-white/50">
          {cursorClip ? `${formatClockTime(cursorTime)} 切割点` : "点击时间轴选择切割点"}
        </span>
        <button type="button" onClick={() => moveActiveClip(-1)} disabled={!activeClip || activeClipIndex === 0} className="rounded-lg bg-white/[0.055] px-2 py-1 text-[11px] text-white/62 hover:bg-white/10 disabled:opacity-35">
          {"左移"}
        </button>
        <button type="button" onClick={() => moveActiveClip(1)} disabled={!activeClip || activeClipIndex === displayClips.length - 1} className="rounded-lg bg-white/[0.055] px-2 py-1 text-[11px] text-white/62 hover:bg-white/10 disabled:opacity-35">
          {"右移"}
        </button>
        <button type="button" onClick={removeActiveClip} disabled={!activeClip} className="rounded-lg bg-white/[0.055] px-2 py-1 text-[11px] text-white/62 hover:bg-white/10 disabled:opacity-35">
          {"删除"}
        </button>
        <div className="ml-auto flex items-center gap-2 rounded-full bg-white/[0.055] px-2 py-1 text-[11px] text-white/54">
          <Volume2 className="h-3 w-3" />
          <input
            type="range"
            min={0}
            max={100}
            value={volume}
            onPointerDown={(event) => event.stopPropagation()}
            onChange={(event) => patchParams({ clipVolume: Number(event.target.value) })}
            className="nodrag w-20 accent-white"
            aria-label="Clip volume"
          />
          <span className="w-8 text-right font-mono">{volume}%</span>
        </div>
      </div>
      */}

      <div className="hidden">
        <span className="mr-1 max-w-[260px] truncate text-[11px] text-white/44">
          {activeClip ? activeClip.fileName ?? activeClip.label : "\u9009\u62e9\u65f6\u95f4\u8f74\u7247\u6bb5"}
        </span>
        <span className="rounded-full bg-white/[0.055] px-2 py-1 font-mono text-[11px] text-white/50">
          {cursorClip ? `${formatClockTime(cursorTime)} \u5207\u5272\u70b9` : "\u70b9\u51fb\u65f6\u95f4\u8f74\u9009\u62e9\u5207\u5272\u70b9"}
        </span>
        <button type="button" onClick={() => moveActiveClip(-1)} disabled={!activeClip || activeClipIndex === 0} className="rounded-lg bg-white/[0.055] px-2 py-1 text-[11px] text-white/62 hover:bg-white/10 disabled:opacity-35">
          {"\u5de6\u79fb"}
        </button>
        <button type="button" onClick={() => moveActiveClip(1)} disabled={!activeClip || activeClipIndex === displayClips.length - 1} className="rounded-lg bg-white/[0.055] px-2 py-1 text-[11px] text-white/62 hover:bg-white/10 disabled:opacity-35">
          {"\u53f3\u79fb"}
        </button>
        <button type="button" onClick={removeActiveClip} disabled={!activeClip} className="rounded-lg bg-white/[0.055] px-2 py-1 text-[11px] text-white/62 hover:bg-white/10 disabled:opacity-35">
          {"\u5220\u9664"}
        </button>
        <div className="ml-auto flex items-center gap-2 rounded-full bg-white/[0.055] px-2 py-1 text-[11px] text-white/54">
          <Volume2 className="h-3 w-3" />
          <input
            type="range"
            min={0}
            max={100}
            value={volume}
            onPointerDown={(event) => event.stopPropagation()}
            onChange={(event) => patchParams({ clipVolume: Number(event.target.value) })}
            className="nodrag w-20 accent-white"
            aria-label="Clip volume"
          />
          <span className="w-8 text-right font-mono">{volume}%</span>
        </div>
      </div>
    </div>
  );
}

function VideoEditTimeline({
  clips,
  activeIndex,
  cursorClipIndex,
  cursorTime,
  lastSplitClipId,
  totalDuration,
  onSelect,
  onPick,
  onSplit,
}: {
  clips: VideoClipSource[];
  activeIndex: number;
  cursorClipIndex: number;
  cursorTime: number;
  lastSplitClipId?: string;
  totalDuration: number;
  onSelect: (index: number) => void;
  onPick: (index: number, time: number) => void;
  onSplit: (index: number, time: number) => void;
}) {
  const tickCount = 5;
  const safeDuration = Math.max(5, totalDuration);
  const ticks = Array.from({ length: tickCount }, (_, index) => {
    const value = (safeDuration / (tickCount - 1)) * index;
    return {
      value,
      left: `${(index / (tickCount - 1)) * 100}%`,
    };
  });

  return (
    <div className="nodrag mb-2 overflow-hidden rounded-[18px] border border-white/12 bg-[#202020] p-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
      <div className="relative mb-2 h-5 border-t border-white/22">
        {ticks.map((tick) => (
          <div
            key={tick.left}
            className="absolute top-0 h-2 border-l border-white/24"
            style={{ left: tick.left }}
          >
            <span className="absolute left-1 top-1 font-mono text-[10px] text-white/34">
              {formatClockTime(tick.value)}
            </span>
          </div>
        ))}
      </div>

      <div className="flex min-h-[74px] items-center gap-1.5 overflow-x-auto pb-0.5">
        {clips.map((clip, index) => {
          const duration = clip.duration ?? 5;
          const trimDuration = clipTrimDuration(clip);
          const width = clampNumber((trimDuration / safeDuration) * 520, 96, 190);
          const trimStart = clip.trimStart ?? 0;
          const trimEnd = clip.trimEnd ?? duration;
          const cursorPercent =
            index === cursorClipIndex
              ? clampNumber(((cursorTime - trimStart) / Math.max(0.1, trimEnd - trimStart)) * 100, 0, 100)
              : undefined;
          const splitTime = typeof cursorPercent === "number" ? cursorTime : Number(((trimStart + trimEnd) / 2).toFixed(2));
          const wasJustSplit = clip.id === lastSplitClipId;
          return (
            <div key={`${clip.id}-${clip.src}`} className="flex shrink-0 items-center gap-1.5">
              {index > 0 && (
                <span className="h-11 w-px rounded-full bg-white/28 shadow-[0_0_10px_rgba(255,255,255,0.22)]" />
              )}
              <button
                type="button"
                onPointerDown={(event) => event.stopPropagation()}
                onClick={(event) => {
                  const rect = event.currentTarget.getBoundingClientRect();
                  const ratio = clampNumber((event.clientX - rect.left) / Math.max(1, rect.width), 0, 1);
                  onSelect(index);
                  onPick(index, Number((trimStart + ratio * (trimEnd - trimStart)).toFixed(2)));
                }}
                className={cn(
                  "group relative h-[58px] shrink-0 overflow-hidden rounded-lg border bg-black/55 transition-all",
                  index === activeIndex
                    ? "border-white/48 ring-1 ring-white/28"
                    : "border-white/10 hover:border-white/28",
                  wasJustSplit && "border-cyan-200/70 ring-2 ring-cyan-200/35",
                )}
                style={{ width }}
                title={clip.fileName ?? clip.label}
              >
                {clip.mediaKind === "video" && clip.src.startsWith("data:video/") ? (
                  <video src={clip.src} muted playsInline className="h-full w-full object-cover" />
                ) : (
                  <span
                    className="block h-full w-full bg-cover bg-center"
                    style={{ backgroundImage: `url("${clip.src}")` }}
                  />
                )}
                <span className="absolute left-1.5 top-1 rounded-full bg-black/72 px-1.5 py-0.5 font-mono text-[9px] text-white/72">
                  {index + 1}
                </span>
                <span
                  role="button"
                  tabIndex={0}
                  className={cn(
                    "absolute right-1.5 top-1 grid h-5 w-5 place-items-center rounded-full bg-black/72 text-white/72 opacity-70 transition-opacity hover:bg-white hover:text-black group-hover:opacity-100",
                    index === activeIndex && "opacity-100",
                  )}
                  title={"\u70b9\u51fb\u5207\u5272\u7247\u6bb5"}
                  onPointerDown={(event) => event.stopPropagation()}
                  onClick={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    onSelect(index);
                    onPick(index, splitTime);
                    onSplit(index, splitTime);
                  }}
                  onKeyDown={(event) => {
                    if (event.key !== "Enter" && event.key !== " ") return;
                    event.preventDefault();
                    event.stopPropagation();
                    onSelect(index);
                    onPick(index, splitTime);
                    onSplit(index, splitTime);
                  }}
                >
                  <Scissors className="h-3 w-3" />
                </span>
                {index === activeIndex && (
                  <>
                    <span className="absolute inset-y-2 left-1 w-1 rounded-full bg-white/80" />
                    <span className="absolute inset-y-2 right-1 w-1 rounded-full bg-white/80" />
                  </>
                )}
                {typeof cursorPercent === "number" && (
                  <span
                    className="absolute inset-y-1 w-px rounded-full bg-white shadow-[0_0_10px_rgba(255,255,255,0.75)]"
                    style={{ left: `${cursorPercent}%` }}
                  />
                )}
                {wasJustSplit && <span className="pointer-events-none absolute inset-0 bg-cyan-200/10" />}
                <span className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/80 to-transparent px-1.5 pb-1 pt-4">
                  <span className="max-w-[92px] truncate text-[9px] text-white/72">{clip.fileName ?? clip.label}</span>
                  <span className="font-mono text-[9px] text-white/56">
                    {formatClockTime(trimDuration)}
                    {trimDuration !== duration ? ` / ${formatClockTime(duration)}` : ""}
                  </span>
                </span>
              </button>
            </div>
          );
        })}

        <button
          type="button"
          onPointerDown={(event) => event.stopPropagation()}
          className="grid h-[58px] w-14 shrink-0 place-items-center rounded-lg border border-white/8 bg-white/8 text-white/72 transition-colors hover:bg-white/12 hover:text-white"
          title={"\u6dfb\u52a0\u7d20\u6750"}
        >
          <Plus className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}

function Composer({
  id,
  data,
  kind,
  running,
  onSend,
  onExpand,
}: {
  id: string;
  data: WorkflowNodeData;
  kind: "image" | "video";
  running: boolean;
  onSend: (prompt: string) => void;
  onExpand?: () => void;
}) {
  const def = NODE_DEFS[data.type];
  const updateParam = useWorkflowStore((s) => s.updateNodeParam);
  const isVideo = kind === "video";
  const textKey = def.params.find((p) => p.type === "textarea")?.key ?? "prompt";
  const aspectOptions = (def.params.find((p) => p.type === "aspect")?.options) ?? ["1:1", "16:9", "9:16", "4:3", "3:4"];
  const aspect = (data.params.aspect as string) ?? (isVideo ? "16:9" : "9:16");

  if (isVideo) {
    return (
      <VideoComposer
        id={id}
        data={data}
        running={running}
        textKey={textKey}
        aspect={aspect}
        aspectOptions={aspectOptions}
        onSend={onSend}
        onExpand={onExpand}
      />
    );
  }

  return (
    <div
      className={cn(
        "w-[560px] rounded-2xl p-2.5 shadow-float backdrop-blur-lg",
      )}
      style={{ backgroundColor: "color-mix(in srgb, #0c0d12 92%, transparent)", border: "0.5px solid rgba(255,255,255,0.1)" }}
    >
      {/* tabs / quick buttons */}
      <div className="mb-2 flex items-center gap-1.5">
        {isVideo ? (
          <>
            {["文生视频", "全能参考", "图生视频", "首尾帧", "图片参考"].map((t, i) => (
              <button
                key={t}
                className={cn(
                  "rounded-lg px-2 py-1 text-[11px] transition-colors",
                  i === 0 ? "bg-white/12 text-white" : "text-white/35 hover:bg-white/6 hover:text-white/70",
                )}
              >
                {t}
              </button>
            ))}
          </>
        ) : (
          <>
            <SquareBtn icon={Box} label="风格" />
            <SquareBtn icon={MapPin} label="标记" />
          </>
        )}
        <button className="ml-auto grid h-6 w-6 place-items-center rounded-md text-white/40 hover:bg-white/8 hover:text-white" title="展开">
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {isVideo && (
        <div className="mb-2 flex items-center gap-1.5">
          <SquareBtn icon={MapPin} label="标记" />
          <SquareBtn icon={Camera} label="运镜" />
          <SquareBtn icon={Users} label="角色库" />
        </div>
      )}

      {/* prompt */}
      <textarea
        value={(data.params[textKey] as string) ?? ""}
        placeholder={isVideo ? "描述你想要生成的画面内容，@引用素材" : "可直接文字生图，或上传图片输入文字指令对图片进行编辑，如：将背景改为雪夜"}
        onChange={(e) => updateParam(id, textKey, e.target.value)}
        onPointerDown={(e) => e.stopPropagation()}
        className="nodrag mb-2 max-h-28 min-h-[44px] w-full resize-none bg-transparent px-1 text-[11px] leading-relaxed text-white/85 outline-none placeholder:text-white/30"
      />

      {/* bottom bar */}
      <div className="flex items-center gap-1.5">
        <Chip>
          {isVideo ? <Sparkles className="h-3 w-3 text-[var(--violet)]" /> : <Box className="h-3 w-3 text-[var(--violet)]" />}
          {isVideo ? "Seedance 2.0 Fast" : "Banana Pro"}
          <ChevronDown className="h-3 w-3 opacity-50" />
        </Chip>

        <label className="inline-flex items-center gap-1 rounded-lg bg-white/6 px-2 py-1 text-[10px] text-white/65">
          <ImageGlyph className="h-3 w-3 opacity-70" />
          <select
            value={aspect}
            onChange={(e) => updateParam(id, "aspect", e.target.value)}
            onPointerDown={(e) => e.stopPropagation()}
            className="nodrag bg-transparent text-white/75 outline-none"
          >
            {aspectOptions.map((o) => (
              <option key={o} value={o} className="bg-[var(--bg-2)]">
                {o}
              </option>
            ))}
          </select>
          <span className="opacity-60">{isVideo ? "· 720P · 5s" : "· 2K"}</span>
          {isVideo && <Volume2 className="h-3 w-3 opacity-60" />}
        </label>

        {!isVideo && <Chip><ImageGlyph className="h-3 w-3 opacity-70" /> 风格</Chip>}
        {!isVideo && <Chip><Camera className="h-3 w-3 opacity-70" /> 摄影机控制</Chip>}

        <button className="ml-auto grid h-6 w-6 place-items-center rounded-md text-white/45 hover:bg-white/8 hover:text-white" title="翻译">
          <Languages className="h-3.5 w-3.5" />
        </button>
        {isVideo && (
          <button className="grid h-6 w-6 place-items-center rounded-md text-white/45 hover:bg-white/8 hover:text-white" title="设置">
            <Settings2 className="h-3.5 w-3.5" />
          </button>
        )}

        <span className="inline-flex items-center gap-0.5 text-[10px] text-white/45">
          ⚡ {data.estimatedCredits ?? 0}
        </span>

        <button
          onClick={() => onSend((data.params[textKey] as string) ?? "")}
          disabled={running}
          title="生成"
          className="btn-accent grid h-7 w-7 place-items-center rounded-lg transition-transform active:scale-95 disabled:opacity-50"
        >
          {running ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ArrowUp className="h-3.5 w-3.5" />}
        </button>
      </div>
    </div>
  );
}

function VideoComposer({
  id,
  data,
  running,
  textKey,
  aspect,
  aspectOptions,
  onSend,
  onExpand,
}: {
  id: string;
  data: WorkflowNodeData;
  running: boolean;
  textKey: string;
  aspect: string;
  aspectOptions: string[];
  onSend: (prompt: string) => void;
  onExpand?: () => void;
}) {
  const updateParam = useWorkflowStore((s) => s.updateNodeParam);
  const prompt = (data.params[textKey] as string) ?? "";
  const duration = Number(data.params.duration) || 5;
  const credits = data.estimatedCredits ?? 100;
  const activeReferenceMode = getStringParam(data.params.referenceMode) ?? "\u5168\u80fd\u53c2\u8003";
  const videoTabs = [
    "\u6587\u751f\u89c6\u9891",
    "\u5168\u80fd\u53c2\u8003",
    "\u56fe\u751f\u89c6\u9891",
    "\u9996\u5c3e\u5e27",
    "\u56fe\u7247\u53c2\u8003",
  ];

  if (Object.prototype.hasOwnProperty.call(data, "type")) {
    return (
      <div
        className="w-[560px] max-w-[calc(100vw-32px)] rounded-2xl p-2.5 shadow-float backdrop-blur-lg"
        style={{
          backgroundColor: "color-mix(in srgb, #0c0d12 92%, transparent)",
          border: "0.5px solid rgba(255,255,255,0.1)",
        }}
      >
        <div className="mb-2 flex items-center gap-1.5">
          <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden">
            {videoTabs.map((tab) => {
              const active = activeReferenceMode === tab;

              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => updateParam(id, "referenceMode", tab)}
                  onPointerDown={(event) => event.stopPropagation()}
                  className={cn(
                    "nodrag truncate rounded-lg px-2 py-1 text-[11px] transition-colors",
                    active ? "bg-white/12 text-white" : "text-white/35 hover:bg-white/6 hover:text-white/70",
                  )}
                >
                  {tab}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={onExpand}
            onPointerDown={(event) => event.stopPropagation()}
            className="nodrag grid h-6 w-6 shrink-0 place-items-center rounded-md text-white/40 transition-colors hover:bg-white/8 hover:text-white"
            title={"\u653e\u5927\u9884\u89c8"}
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mb-2 flex items-center gap-1.5">
          <SquareBtn icon={Sparkles} label={"\u667a\u80fd\u751f\u6210"} />
          <SquareBtn icon={Plus} label={"\u6dfb\u52a0\u7d20\u6750"} />
          <SquareBtn icon={Camera} label={"\u8fd0\u955c"} />
          <SquareBtn icon={Users} label={"\u89d2\u8272"} />
        </div>

        <textarea
          value={prompt}
          placeholder={"\u63cf\u8ff0\u4f60\u60f3\u751f\u6210\u7684\u753b\u9762\u5185\u5bb9\uff0c\u6216\u8f93\u5165 @ \u5524\u51fa\u7d20\u6750\u5e93\u4e0e\u5feb\u6377\u64cd\u4f5c"}
          onChange={(event) => updateParam(id, textKey, event.target.value)}
          onPointerDown={(event) => event.stopPropagation()}
          className="nodrag mb-2 max-h-28 min-h-[44px] w-full resize-none bg-transparent px-1 text-[11px] leading-relaxed text-white/85 outline-none placeholder:text-white/30"
        />

        <div className="flex flex-wrap items-center gap-1.5">
          <Chip>
            <Sparkles className="h-3 w-3 text-[var(--violet)]" />
            Seedance 2.0 Fast
            <ChevronDown className="h-3 w-3 opacity-50" />
          </Chip>

          <Chip>{activeReferenceMode}</Chip>

          <label className="inline-flex items-center gap-1 rounded-lg bg-white/6 px-2 py-1 text-[10px] text-white/65">
            <Play className="h-3 w-3 opacity-70" />
            <select
              value={aspect}
              onChange={(event) => updateParam(id, "aspect", event.target.value)}
              onPointerDown={(event) => event.stopPropagation()}
              className="nodrag bg-transparent text-white/75 outline-none"
            >
              {aspectOptions.map((option) => (
                <option key={option} value={option} className="bg-[var(--bg-2)]">
                  {option}
                </option>
              ))}
            </select>
            <span className="opacity-60">{"\u00b7 720p \u00b7 "}{duration}s</span>
            <Volume2 className="h-3 w-3 opacity-60" />
          </label>

          <button
            type="button"
            onPointerDown={(event) => event.stopPropagation()}
            className="nodrag ml-auto grid h-6 w-6 place-items-center rounded-md text-white/45 transition-colors hover:bg-white/8 hover:text-white"
            title={"\u7ffb\u8bd1"}
          >
            <Languages className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onPointerDown={(event) => event.stopPropagation()}
            className="nodrag grid h-6 w-6 place-items-center rounded-md text-white/45 transition-colors hover:bg-white/8 hover:text-white"
            title={"\u8bbe\u7f6e"}
          >
            <Settings2 className="h-3.5 w-3.5" />
          </button>

          <span className="px-1 text-[12px] font-semibold text-white/82">1x</span>
          <span className="inline-flex items-center gap-1 rounded-full bg-white/12 px-2 py-1 text-[10px] font-medium text-white/72">
            <Settings2 className="h-3 w-3 text-white/50" />
            {credits}
          </span>
          <button
            type="button"
            onClick={() => onSend(prompt)}
            onPointerDown={(event) => event.stopPropagation()}
            disabled={running}
            title={"\u751f\u6210"}
            className="btn-accent grid h-7 w-7 place-items-center rounded-lg transition-transform active:scale-95 disabled:opacity-50"
          >
            {running ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ArrowUp className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="w-[760px] rounded-[18px] p-4 shadow-float backdrop-blur-lg"
      style={{
        backgroundColor: "color-mix(in srgb, #202020 96%, transparent)",
        border: "0.5px solid rgba(255,255,255,0.12)",
      }}
    >
      <div className="mb-3 flex items-center gap-2">
        <button
          title="智能生成"
          className="grid h-10 w-10 place-items-center rounded-xl bg-white/8 text-white/58 transition-colors hover:bg-white/12 hover:text-white"
        >
          <Sparkles className="h-4 w-4" />
        </button>
        <button
          title="添加素材"
          className="grid h-10 w-10 place-items-center rounded-xl bg-white/8 text-white/58 transition-colors hover:bg-white/12 hover:text-white"
        >
          <Plus className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onExpand}
          className="ml-auto grid h-7 w-7 place-items-center rounded-md text-white/42 transition-colors hover:bg-white/8 hover:text-white"
          title="展开"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
      </div>

      <textarea
        value={prompt}
        placeholder="描述你想生成的内容，或输入 @ 唤出素材库与快捷操作"
        onChange={(event) => updateParam(id, textKey, event.target.value)}
        onPointerDown={(event) => event.stopPropagation()}
        className="nodrag mb-5 min-h-[86px] w-full resize-none bg-transparent text-[14px] leading-relaxed text-white/82 outline-none placeholder:text-white/36"
      />

      <div className="flex items-center gap-2">
        <Chip>
          <Sparkles className="h-3 w-3 text-[var(--violet)]" />
          Seedance 2.0 Fast
          <ChevronDown className="h-3 w-3 opacity-50" />
        </Chip>

        <Chip>全能参考</Chip>

        <label className="inline-flex items-center gap-1 rounded-lg bg-white/6 px-2 py-1 text-[11px] text-white/72">
          <select
            value={aspect}
            onChange={(event) => updateParam(id, "aspect", event.target.value)}
            onPointerDown={(event) => event.stopPropagation()}
            className="nodrag bg-transparent text-white/82 outline-none"
          >
            {aspectOptions.map((option) => (
              <option key={option} value={option} className="bg-[var(--bg-2)]">
                {option}
              </option>
            ))}
          </select>
          <span className="text-white/42">· 720p · {duration}s</span>
          <Volume2 className="h-3 w-3 text-white/42" />
        </label>

        <div className="ml-auto flex items-center gap-2">
          <button className="grid h-7 w-7 place-items-center rounded-md text-white/48 transition-colors hover:bg-white/8 hover:text-white" title="语音输入">
            <Volume2 className="h-3.5 w-3.5" />
          </button>
          <span className="h-4 w-px bg-white/10" />
          <span className="px-1 text-[13px] font-semibold text-white/86">1x</span>
          <span className="inline-flex items-center gap-1 rounded-full bg-white/12 px-2.5 py-1 text-[12px] font-medium text-white/78">
            <Settings2 className="h-3 w-3 text-white/55" /> {credits}
          </span>
          <button
            onClick={() => onSend(prompt)}
            disabled={running}
            title="生成"
            className="grid h-8 w-8 place-items-center rounded-xl bg-white text-black transition-transform hover:scale-105 active:scale-95 disabled:opacity-50"
          >
            {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowUp className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}

function AudioComposer({
  id,
  data,
  running,
  onSend,
}: {
  id: string;
  data: WorkflowNodeData;
  running: boolean;
  onSend: (prompt: string) => void;
}) {
  const updateParam = useWorkflowStore((s) => s.updateNodeParam);
  const textKey = "prompt";
  const prompt = (data.params[textKey] as string) ?? "";
  const credits = Math.max(25, data.estimatedCredits ?? 25);

  return (
    <div
      className="w-[560px] max-w-[calc(100vw-32px)] rounded-2xl p-2.5 shadow-float backdrop-blur-lg"
      style={{
        backgroundColor: "color-mix(in srgb, #0c0d12 92%, transparent)",
        border: "0.5px solid rgba(255,255,255,0.1)",
      }}
    >
      <div className="mb-2 flex items-center gap-1.5">
        <SquareBtn icon={Sparkles} label={"\u667a\u80fd\u751f\u6210"} />
        <SquareBtn icon={Plus} label={"\u6dfb\u52a0\u7d20\u6750"} />
        <button
          type="button"
          onPointerDown={(event) => event.stopPropagation()}
          className="nodrag ml-auto grid h-6 w-6 place-items-center rounded-md text-white/40 transition-colors hover:bg-white/8 hover:text-white"
          title={"\u5c55\u5f00"}
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
      </div>

      <textarea
        value={prompt}
        placeholder={"\u63cf\u8ff0\u4f60\u60f3\u751f\u6210\u7684\u4efb\u4f55\u5185\u5bb9"}
        onChange={(event) => updateParam(id, textKey, event.target.value)}
        onPointerDown={(event) => event.stopPropagation()}
        className="nodrag mb-2 max-h-28 min-h-[44px] w-full resize-none bg-transparent px-1 text-[11px] leading-relaxed text-white/85 outline-none placeholder:text-white/30"
      />

      <div className="flex flex-wrap items-center gap-1.5">
        <Chip>
          <Music className="h-3 w-3 text-[var(--h-audio)]" />
          MiniMax Music 2.6
          <ChevronDown className="h-3 w-3 opacity-50" />
        </Chip>
        <Chip>
          <Music className="h-3 w-3 opacity-70" />
          {"\u97f3\u4e50"}
        </Chip>
        <Chip>
          <List className="h-3 w-3 opacity-70" />
          {"\u81ea\u9002\u5e94"}
        </Chip>

        <div className="ml-auto flex items-center gap-1.5">
          <button
            type="button"
            onPointerDown={(event) => event.stopPropagation()}
            className="nodrag grid h-6 w-6 place-items-center rounded-md text-white/45 transition-colors hover:bg-white/8 hover:text-white"
            title={"\u58f0\u97f3\u53c2\u8003"}
          >
            <Volume2 className="h-3.5 w-3.5" />
          </button>
          <span className="h-4 w-px bg-white/10" />
          <span className="inline-flex items-center gap-1 rounded-full bg-white/12 px-2 py-1 text-[10px] font-medium text-white/72">
            <Settings2 className="h-3 w-3 text-white/50" />
            {credits}
          </span>
          <button
            type="button"
            onClick={() => onSend(prompt)}
            onPointerDown={(event) => event.stopPropagation()}
            disabled={running}
            title={"\u751f\u6210"}
            className="btn-accent grid h-7 w-7 place-items-center rounded-lg transition-transform active:scale-95 disabled:opacity-50"
          >
            {running ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ArrowUp className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>
    </div>
  );
}

function SquareBtn({ icon: Icon, label }: { icon: typeof Box; label: string }) {
  return (
    <button
      title={label}
      className="inline-flex flex-col items-center justify-center gap-0.5 rounded-lg border border-white/8 px-2.5 py-1 text-[9px] text-white/55 transition-colors hover:bg-white/8 hover:text-white"
    >
      <Icon className="h-3.5 w-3.5" />
      {label}
    </button>
  );
}

function ToggleChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-lg px-2.5 py-1 text-[11px] transition-colors",
        active ? "bg-white/12 text-white" : "bg-white/5 text-white/40 hover:bg-white/8 hover:text-white/72",
      )}
    >
      {children}
    </button>
  );
}

function Chip({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-lg bg-white/6 px-2 py-1 text-[10px] text-white/65">
      {children}
    </span>
  );
}

function TextComposer({
  id,
  data,
  running,
  onSend,
}: {
  id: string;
  data: WorkflowNodeData;
  running: boolean;
  onSend: (prompt: string) => void;
}) {
  const updateParam = useWorkflowStore((s) => s.updateNodeParam);
  const textKey = "text";
  return (
    <div
      className="w-[520px] rounded-2xl p-2.5 shadow-float backdrop-blur-lg"
      style={{ backgroundColor: "color-mix(in srgb, #0c0d12 92%, transparent)", border: "0.5px solid rgba(255,255,255,0.1)" }}
    >
      <textarea
        value={(data.params[textKey] as string) ?? ""}
        placeholder="描述任何你想要生成的内容"
        onChange={(e) => updateParam(id, textKey, e.target.value)}
        onPointerDown={(e) => e.stopPropagation()}
        className="nodrag mb-2 max-h-28 min-h-[44px] w-full resize-none bg-transparent px-1 text-[11px] leading-relaxed text-white/85 outline-none placeholder:text-white/30"
      />
      <div className="flex items-center gap-1.5">
        <Chip>
          <Sparkles className="h-3 w-3 text-[var(--violet)]" />
          Gemini 3.1 Flash Lite
          <ChevronDown className="h-3 w-3 opacity-50" />
        </Chip>
        <div className="flex-1" />
        <button className="ml-auto grid h-6 w-6 place-items-center rounded-md text-white/45 hover:bg-white/8 hover:text-white" title="翻译">
          <Languages className="h-3.5 w-3.5" />
        </button>
        <span className="inline-flex items-center gap-0.5 text-[10px] text-white/45">
          ⚡ {data.estimatedCredits ?? 1}
        </span>
        <button
          onClick={() => onSend((data.params[textKey] as string) ?? "")}
          disabled={running}
          title="生成"
          className="btn-accent grid h-7 w-7 place-items-center rounded-lg transition-transform active:scale-95 disabled:opacity-50"
        >
          {running ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ArrowUp className="h-3.5 w-3.5" />}
        </button>
      </div>
    </div>
  );
}
