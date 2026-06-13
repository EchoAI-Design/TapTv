"use client";

import { Globe2, Moon, Sun } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useWorkspaceStore } from "@/stores/useWorkspaceStore";
import { cn } from "@/lib/utils";

export function PreferenceControls({ compact = false }: { compact?: boolean }) {
  const theme = useWorkspaceStore((s) => s.theme);
  const setTheme = useWorkspaceStore((s) => s.setTheme);
  const language = useWorkspaceStore((s) => s.language);
  const setLanguage = useWorkspaceStore((s) => s.setLanguage);
  const { t } = useI18n();

  return (
    <div className={cn("flex items-center gap-1.5", compact && "gap-1")}>
      <div
        className="inline-flex items-center gap-0.5 rounded-lg glass-soft p-0.5"
        aria-label={t("language")}
      >
        <span className="grid h-6 w-6 place-items-center text-white/48">
          <Globe2 className="h-3.5 w-3.5" />
        </span>
        {(["zh", "en"] as const).map((next) => (
          <button
            key={next}
            type="button"
            onClick={() => setLanguage(next)}
            className={cn(
              "rounded-md px-2 py-1 text-[11px] font-medium transition-colors",
              language === next ? "bg-white/12 text-white" : "text-white/48 hover:bg-white/8 hover:text-white/78",
            )}
          >
            {next === "zh" ? t("chinese") : t("english")}
          </button>
        ))}
      </div>

      <div className="inline-flex items-center gap-0.5 rounded-lg glass-soft p-0.5" aria-label={t("theme")}>
        {(["dark", "light"] as const).map((next) => {
          const Icon = next === "dark" ? Moon : Sun;

          return (
            <button
              key={next}
              type="button"
              onClick={() => setTheme(next)}
              title={next === "dark" ? t("dark") : t("light")}
              className={cn(
                "grid h-7 w-7 place-items-center rounded-md transition-colors",
                theme === next ? "bg-white/12 text-white" : "text-white/48 hover:bg-white/8 hover:text-white/78",
              )}
            >
              <Icon className="h-3.5 w-3.5" />
            </button>
          );
        })}
      </div>
    </div>
  );
}
