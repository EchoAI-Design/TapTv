"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Send,
  Sparkles,
  Layers,
  Workflow as WorkflowIcon,
  ArrowUpRight,
  Bot,
} from "lucide-react";
import { useAgentStore } from "@/stores/useAgentStore";
import { ModelSelector } from "@/components/ui/ModelSelector";
import { SkillChips, type Skill } from "./SkillChips";
import { applySuggestion } from "@/lib/agent/apply";
import { useI18n } from "@/lib/i18n";
import type { AgentMessage, AgentSuggestion } from "@/types";
import { cn } from "@/lib/utils";

export function AgentPanel() {
  const messages = useAgentStore((s) => s.messages);
  const thinking = useAgentStore((s) => s.thinking);
  const sendMessage = useAgentStore((s) => s.sendMessage);
  const model = useAgentStore((s) => s.model);
  const setModel = useAgentStore((s) => s.setModel);
  const { t } = useI18n();
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    const focusInput = () => document.getElementById("agent-input")?.focus();
    window.addEventListener("auralis:focus-agent", focusInput);
    return () => window.removeEventListener("auralis:focus-agent", focusInput);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const seed = params.get("prompt");
    if (seed) {
      sendMessage(seed);
      params.delete("prompt");
      const qs = params.toString();
      window.history.replaceState(null, "", window.location.pathname + (qs ? `?${qs}` : ""));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submit = () => {
    if (!input.trim()) return;
    sendMessage(input);
    setInput("");
  };

  const onSkill = (skill: Skill) => sendMessage(skill.prompt, skill.id);

  return (
    <div className="flex h-full flex-col border-l border-white/8 bg-[var(--bg-1)]/80 backdrop-blur-xl">
      <div className="flex items-center gap-2 border-b border-white/8 px-4 py-3">
        <span className="grid h-7 w-7 place-items-center rounded-lg bg-gradient-to-br from-[var(--violet)] to-[var(--cyan)]">
          <Sparkles className="h-3.5 w-3.5 text-white" />
        </span>
        <div className="flex-1">
          <div className="text-sm font-semibold text-white/90">{t("aiAgentTitle")}</div>
          <div className="text-[10px] text-white/40">{t("aiAgentSubtitle")}</div>
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
        {messages.map((m) => (
          <MessageBubble key={m.id} message={m} />
        ))}
        {thinking && <Thinking />}
      </div>

      <div className="border-t border-white/8 p-3">
        <div className="mb-2.5">
          <SkillChips onPick={onSkill} />
        </div>
        <div className="rounded-2xl bg-black/30 p-2 ring-1 ring-white/10 focus-within:ring-[var(--violet)]/40">
          <textarea
            id="agent-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                submit();
              }
            }}
            placeholder={t("agentInput")}
            className="max-h-28 min-h-[40px] w-full resize-none bg-transparent px-1.5 py-1 text-sm text-white/85 outline-none placeholder:text-white/30"
          />
          <div className="mt-1 flex items-center gap-2">
            <ModelSelector value={model} onChange={setModel} compact className="flex-1" />
            <button
              onClick={submit}
              disabled={!input.trim() || thinking}
              className="btn-accent grid h-8 w-8 shrink-0 place-items-center rounded-lg disabled:opacity-40"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function MessageBubble({ message }: { message: AgentMessage }) {
  const isUser = message.role === "user";
  if (message.pending) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn("flex gap-2.5", isUser && "flex-row-reverse")}
    >
      {!isUser && (
        <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-white/8">
          <Bot className="h-3.5 w-3.5 text-[var(--violet)]" />
        </span>
      )}
      <div className={cn("max-w-[85%]", isUser && "items-end")}>
        <div
          className={cn(
            "rounded-2xl px-3 py-2 text-[13px] leading-relaxed",
            isUser
              ? "bg-[var(--violet)]/20 text-white/90 ring-1 ring-[var(--violet)]/25"
              : "glass-soft text-white/80",
          )}
        >
          {message.content}
        </div>
        {message.suggestion && <SuggestionCard suggestion={message.suggestion} />}
      </div>
    </motion.div>
  );
}

function SuggestionCard({ suggestion }: { suggestion: AgentSuggestion }) {
  const { t } = useI18n();

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="mt-2 overflow-hidden rounded-xl glass shadow-soft"
    >
      <div className="border-b border-white/8 px-3 py-2">
        <div className="flex items-center gap-1.5 text-xs font-medium text-white/90">
          <Sparkles className="h-3 w-3 text-[var(--violet)]" />
          {suggestion.title}
        </div>
        <p className="mt-1 text-[11px] text-white/50">{suggestion.description}</p>
      </div>

      <div className="flex flex-wrap gap-1 px-3 py-2">
        {suggestion.aspect && <Tag label={`Aspect ${suggestion.aspect}`} />}
        {suggestion.camera && <Tag label={suggestion.camera} />}
        {suggestion.style && <Tag label={suggestion.style} />}
      </div>

      {suggestion.nodes && suggestion.nodes.length > 0 && (
        <div className="flex flex-wrap items-center gap-1 px-3 pb-2 text-[10px] text-white/45">
          {suggestion.nodes.map((n, i) => (
            <span key={n + i} className="flex items-center gap-1">
              <span className="rounded bg-white/6 px-1.5 py-0.5 text-white/60">{n}</span>
              {i < suggestion.nodes!.length - 1 && <ArrowUpRight className="h-2.5 w-2.5 rotate-45" />}
            </span>
          ))}
        </div>
      )}

      <div className="flex gap-1.5 border-t border-white/8 p-2">
        <button
          onClick={() => applySuggestion({ ...suggestion, action: "apply-canvas" })}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-white/8 py-1.5 text-[11px] text-white/80 transition-colors hover:bg-white/14"
        >
          <Layers className="h-3 w-3" /> {t("applyToCanvas")}
        </button>
        <button
          onClick={() => applySuggestion({ ...suggestion, action: "create-workflow" })}
          className="btn-accent inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 text-[11px] font-medium"
        >
          <WorkflowIcon className="h-3 w-3" /> {t("createWorkflow")}
        </button>
      </div>
    </motion.div>
  );
}

function Tag({ label }: { label: string }) {
  return (
    <span className="rounded-full bg-white/6 px-2 py-0.5 text-[10px] text-white/60">{label}</span>
  );
}

function Thinking() {
  return (
    <div className="flex gap-2.5">
      <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-white/8">
        <Bot className="h-3.5 w-3.5 text-[var(--violet)]" />
      </span>
      <div className="flex items-center gap-1 rounded-2xl glass-soft px-3 py-3">
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className="h-1.5 w-1.5 rounded-full bg-white/50"
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
          />
        ))}
      </div>
    </div>
  );
}
