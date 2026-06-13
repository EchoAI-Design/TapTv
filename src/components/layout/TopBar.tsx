"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Check,
  CloudUpload,
  Loader2,
  Share2,
  Layers,
  Workflow as WorkflowIcon,
  Coins,
  PanelRightOpen,
} from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/Button";
import { PreferenceControls } from "@/components/layout/PreferenceControls";
import { useWorkspaceStore } from "@/stores/useWorkspaceStore";
import { useI18n } from "@/lib/i18n";
import { saveCurrentProject } from "@/lib/persistence/sync";
import { cn } from "@/lib/utils";
import type { TranslationKey } from "@/lib/i18n";
import type { WorkspaceMode } from "@/types";

function SaveIndicator() {
  const status = useWorkspaceStore((s) => s.saveStatus);
  const { t } = useI18n();
  const map = {
    saved: { icon: Check, text: t("saved"), cls: "text-[var(--status-success)]" },
    saving: { icon: Loader2, text: t("saving"), cls: "text-[var(--status-run)]" },
    unsaved: { icon: CloudUpload, text: t("unsaved"), cls: "text-white/45" },
  } as const;
  const { icon: Icon, text, cls } = map[status];

  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs", cls)}>
      <Icon className={cn("h-3.5 w-3.5", status === "saving" && "animate-spin")} />
      {text}
    </span>
  );
}

const MODES: { id: WorkspaceMode; labelKey: TranslationKey; icon: typeof Layers }[] = [
  { id: "magic-canvas", labelKey: "magicCanvas", icon: Layers },
  { id: "workflow-nodes", labelKey: "workflow", icon: WorkflowIcon },
];

function ModeSwitch() {
  const mode = useWorkspaceStore((s) => s.mode);
  const setMode = useWorkspaceStore((s) => s.setMode);
  const { t } = useI18n();

  return (
    <div className="relative flex items-center gap-1 rounded-xl glass-soft p-1">
      {MODES.map((m) => {
        const active = mode === m.id;

        return (
          <button
            key={m.id}
            onClick={() => setMode(m.id)}
            className={cn(
              "relative z-10 flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
              active ? "text-white" : "text-white/50 hover:text-white/80",
            )}
          >
            {active && (
              <motion.span
                layoutId="mode-pill"
                className="absolute inset-0 -z-10 rounded-lg btn-accent"
                transition={{ type: "spring", stiffness: 380, damping: 30 }}
              />
            )}
            <m.icon className="h-3.5 w-3.5" />
            {t(m.labelKey)}
          </button>
        );
      })}
    </div>
  );
}

export function TopBar() {
  const projectName = useWorkspaceStore((s) => s.projectName);
  const setProjectName = useWorkspaceStore((s) => s.setProjectName);
  const credits = useWorkspaceStore((s) => s.credits);
  const toggleAgent = useWorkspaceStore((s) => s.toggleAgent);
  const { t } = useI18n();
  const [editing, setEditing] = useState(false);

  const commitProjectName = async () => {
    const next = projectName.trim() || t("untitledProject");
    if (next !== projectName) setProjectName(next);
    setEditing(false);
    await saveCurrentProject();
  };

  return (
    <header className="relative z-30 flex h-14 items-center gap-3 border-b border-white/8 bg-[var(--bg-1)]/80 px-3 backdrop-blur-xl">
      <Link href="/" className="shrink-0">
        <Logo showText={false} size={26} />
      </Link>

      <div className="flex items-center gap-2">
        {editing ? (
          <input
            autoFocus
            value={projectName}
            onChange={(e) => setProjectName(e.target.value)}
            onBlur={commitProjectName}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
              if (e.key === "Escape") setEditing(false);
            }}
            className="w-44 rounded-md bg-white/8 px-2 py-1 text-sm text-white outline-none ring-1 ring-[var(--violet)]/50"
          />
        ) : (
          <button
            onClick={() => setEditing(true)}
            className="rounded-md px-2 py-1 text-sm font-medium text-white/85 hover:bg-white/6"
          >
            {projectName}
          </button>
        )}
        <SaveIndicator />
      </div>

      <div className="absolute left-1/2 -translate-x-1/2">
        <ModeSwitch />
      </div>

      <div className="ml-auto flex items-center gap-2">
        <div className="flex items-center gap-1.5 rounded-lg glass-soft px-2.5 py-1.5 text-xs text-white/70">
          <Coins className="h-3.5 w-3.5 text-[var(--status-warn)]" />
          <span className="font-medium text-white/90">{credits.toLocaleString()}</span>
          <span className="text-white/40">{t("credits")}</span>
        </div>
        <PreferenceControls compact />
        <Button
          variant="outline"
          size="sm"
          onClick={() => saveCurrentProject()}
          leftIcon={<Share2 className="h-3.5 w-3.5" />}
        >
          {t("share")}
        </Button>
        <button
          onClick={toggleAgent}
          title={t("toggleAgent")}
          className="grid h-8 w-8 place-items-center rounded-lg text-white/55 hover:bg-white/8 hover:text-white"
        >
          <PanelRightOpen className="h-4 w-4" />
        </button>
        <div className="ml-1 grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-[var(--violet)] to-[var(--cyan)] text-xs font-semibold text-white">
          A
        </div>
      </div>
    </header>
  );
}
