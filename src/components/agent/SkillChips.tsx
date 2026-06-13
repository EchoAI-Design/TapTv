"use client";

import {
  Clapperboard,
  Image as ImageIcon,
  Film,
  Fingerprint,
  ShoppingBag,
  LayoutGrid,
  Scissors,
  Palette,
} from "lucide-react";
import { useI18n, type TranslationKey } from "@/lib/i18n";

export interface Skill {
  id: string;
  label: string;
  prompt: string;
  icon: typeof Film;
}

const SKILLS: Array<{
  id: string;
  labelKey: TranslationKey;
  promptKey: TranslationKey;
  icon: typeof Film;
}> = [
  { id: "short-video", labelKey: "shortVideo", promptKey: "shortVideoPrompt", icon: Clapperboard },
  { id: "poster", labelKey: "poster", promptKey: "posterPrompt", icon: ImageIcon },
  { id: "image-to-video", labelKey: "imageToVideo", promptKey: "imageToVideoPrompt", icon: Film },
  { id: "consistency", labelKey: "characterConsistency", promptKey: "characterConsistencyPrompt", icon: Fingerprint },
  { id: "product-ad", labelKey: "productAd", promptKey: "productAdPrompt", icon: ShoppingBag },
  { id: "storyboard", labelKey: "storyboard", promptKey: "storyboardPrompt", icon: LayoutGrid },
  { id: "remove-bg", labelKey: "cutout", promptKey: "cutoutPrompt", icon: Scissors },
  { id: "style-transfer", labelKey: "styleTransfer", promptKey: "styleTransferPrompt", icon: Palette },
];

export function SkillChips({ onPick }: { onPick: (skill: Skill) => void }) {
  const { t } = useI18n();

  return (
    <div className="flex flex-wrap gap-1.5">
      {SKILLS.map((s) => (
        <button
          key={s.id}
          onClick={() => onPick({ id: s.id, label: t(s.labelKey), prompt: t(s.promptKey), icon: s.icon })}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-1.5 text-[11px] text-white/70 transition-colors hover:border-[var(--violet)]/40 hover:bg-[var(--violet)]/12 hover:text-white"
        >
          <s.icon className="h-3 w-3 text-[var(--violet)]" />
          {t(s.labelKey)}
        </button>
      ))}
    </div>
  );
}
