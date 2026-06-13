"use client";

import { Theme } from "@radix-ui/themes";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { useWorkspaceStore } from "@/stores/useWorkspaceStore";
import type { LanguageMode, ThemeMode } from "@/types";

const PREF_KEY = "auralis:preferences";

function PreferenceRuntime() {
  const theme = useWorkspaceStore((s) => s.theme);
  const language = useWorkspaceStore((s) => s.language);
  const setTheme = useWorkspaceStore((s) => s.setTheme);
  const setLanguage = useWorkspaceStore((s) => s.setLanguage);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(PREF_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<{ theme: ThemeMode; language: LanguageMode }>;
      if (parsed.theme === "dark" || parsed.theme === "light") setTheme(parsed.theme);
      if (parsed.language === "zh" || parsed.language === "en") setLanguage(parsed.language);
    } catch {
      // Ignore invalid local preference payloads.
    }
  }, [setLanguage, setTheme]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.lang = language === "zh" ? "zh-CN" : "en";
    try {
      localStorage.setItem(PREF_KEY, JSON.stringify({ theme, language }));
    } catch {
      // localStorage can be unavailable in restricted browser contexts.
    }
  }, [language, theme]);

  return null;
}

export function Providers({ children }: { children: ReactNode }) {
  const theme = useWorkspaceStore((s) => s.theme);
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 30_000, refetchOnWindowFocus: false },
        },
      }),
  );

  return (
    <QueryClientProvider client={client}>
      <PreferenceRuntime />
      <Theme
        appearance={theme}
        accentColor="violet"
        grayColor="slate"
        radius="large"
        scaling="100%"
        panelBackground="translucent"
        style={{ minHeight: "100%", background: "transparent" }}
      >
        {children}
      </Theme>
    </QueryClientProvider>
  );
}
