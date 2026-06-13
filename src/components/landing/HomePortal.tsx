"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Bell,
  ChevronRight,
  Crown,
  Download,
  Mic,
  Plus,
  Search,
  Send,
  Sparkles,
  Workflow,
} from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { PreferenceControls } from "@/components/layout/PreferenceControls";
import { useI18n } from "@/lib/i18n";
import { mockImage } from "@/lib/ai/mockAssets";
import { cn } from "@/lib/utils";
import { useProjectStore } from "@/stores/useProjectStore";

const RECOMMENDS = [
  {
    title: "Introduce Auralis Agent",
    subtitle: "欢迎进入 Agentic Canvas 时代",
    seed: "auralis-agent-launch",
    wide: true,
  },
  {
    title: "Prompt to Sign",
    subtitle: "3 天内完成 1000 万级短片测试",
    seed: "prompt-to-sign-cinematic",
  },
  {
    title: "Cinema Lab",
    subtitle: "把分镜、镜头和节点连接起来",
    seed: "cinema-lab-desert",
  },
];

const CATEGORIES = ["全部", "大乱斗", "精选画布", "专业影视", "短剧短剧", "商业广告", "动画游戏", "教育生活", "TV 工具箱"];

const SHOWS = [
  ["野狗", "暗黑武侠 AI 预告片", "Forest诗"],
  ["Wrong Room", "悬疑空间短片", "尚恩"],
  ["Untouchable", "音乐 MV 视觉实验", "Zeno"],
  ["Cat County", "角色一致性挑战", "微信用户"],
  ["The Fourth Day", "黑白科幻分镜", "Tassi"],
  ["Remember", "赛博角色群像", "星YY虾"],
  ["Mirror Sale", "电商商品大片", "BIRBIA"],
  ["One of Wonder", "奇幻世界观预告", "Mira"],
];

export function HomePortal() {
  const router = useRouter();
  const [prompt, setPrompt] = useState("");
  const [category, setCategory] = useState("全部");
  const createProject = useProjectStore((s) => s.createProject);
  const loadProjects = useProjectStore((s) => s.load);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const start = async (name?: string) => {
    const id = await createProject(name || prompt.trim() || undefined);
    const value = (name ?? prompt).trim();
    router.push(
      value
        ? `/studio?id=${id}&prompt=${encodeURIComponent(value)}`
        : `/studio?id=${id}`,
    );
  };

  return (
    <div className="min-h-screen bg-[var(--bg-base)] text-white">
      <PortalNav />

      <main className="relative overflow-hidden">
        <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(139,125,255,0.12),transparent_34%),linear-gradient(180deg,#0b0b0c_0%,#0a0a0b_50%,#101011_100%)]" />
        <div className="pointer-events-none fixed inset-0 opacity-70 [background-image:radial-gradient(rgba(255,255,255,0.075)_1px,transparent_1px)] [background-size:22px_22px]" />

        <section className="relative mx-auto max-w-[1360px] px-6 pb-10 pt-24">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="mx-auto flex max-w-[760px] flex-col items-center"
          >
            <div className="mb-5 inline-flex items-center gap-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-white text-black">
                <Sparkles className="h-5 w-5" />
              </span>
              今天要做点什么？
            </div>

            <div className="w-full rounded-2xl border border-white/10 bg-[#1b1b1d]/95 p-3 shadow-[0_24px_80px_rgba(0,0,0,0.45)]">
              <textarea
                value={prompt}
                onChange={(event) => setPrompt(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    start();
                  }
                }}
                rows={3}
                placeholder="开始一段灵感对话，例如：做一条电商新品发布短片..."
                className="max-h-40 min-h-[76px] w-full resize-none bg-transparent px-2 py-1 text-sm text-white/86 outline-none placeholder:text-white/36"
              />
              <div className="flex items-center justify-between border-t border-white/8 pt-2">
                <button className="grid h-8 w-8 place-items-center rounded-full text-white/44 transition-colors hover:bg-white/8 hover:text-white">
                  <Mic className="h-4 w-4" />
                </button>
                <button
                  onClick={() => start()}
                  className="grid h-8 w-8 place-items-center rounded-full bg-white/12 text-white shadow-soft transition-colors hover:bg-white hover:text-black"
                  aria-label="开始创作"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
            </div>

            <RecentProjects onStart={start} />
          </motion.div>
        </section>

        <section className="relative mx-auto max-w-[1360px] px-6 py-7">
          <SectionHeader title="精选推荐" />
          <div className="grid gap-3 lg:grid-cols-[1.12fr_1fr_1fr]">
            {RECOMMENDS.map((item, index) => (
              <FeatureCard key={item.title} item={item} index={index} />
            ))}
          </div>
        </section>

        <section id="tv" className="relative mx-auto max-w-[1360px] px-6 pb-20 pt-5">
          <div className="mb-4 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-white">探索 Auralis TV</h2>
              <p className="mt-1 text-sm text-white/42">从公开作品、模板和工作流里寻找下一条视频的起点。</p>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2">
              <Search className="h-4 w-4 text-white/35" />
              <input
                placeholder="请输入搜索内容"
                className="w-52 bg-transparent text-sm text-white/75 outline-none placeholder:text-white/30"
              />
            </div>
          </div>

          <div className="mb-5 flex flex-wrap gap-2">
            {CATEGORIES.map((item) => (
              <button
                key={item}
                onClick={() => setCategory(item)}
                className={cn(
                  "rounded-lg border px-3 py-1.5 text-xs transition-colors",
                  category === item
                    ? "border-white/16 bg-white/12 text-white"
                    : "border-white/8 bg-white/[0.03] text-white/52 hover:bg-white/[0.07] hover:text-white/78",
                )}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="grid gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
            {SHOWS.map(([title, subtitle, author], index) => (
              <ShowCard key={title} title={title} subtitle={subtitle} author={author} index={index} />
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

function PortalNav() {
  const { t } = useI18n();

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-white/6 bg-[#0a0a0b]/82 backdrop-blur-2xl">
      <div className="mx-auto flex h-14 max-w-[1760px] items-center px-5">
        <Link href="/" className="flex items-center gap-3">
          <Logo size={26} />
          <Download className="h-3.5 w-3.5 text-white/38" />
        </Link>

        <div className="ml-auto flex items-center gap-2">
          <PreferenceControls compact />
          <Link href="/studio" className="hidden text-sm text-white/56 transition-colors hover:text-white lg:block">
            {t("pricing")}
          </Link>
          <button className="grid h-9 w-9 place-items-center rounded-xl border border-white/8 bg-white/[0.04] text-white/55">
            <Bell className="h-4 w-4" />
          </button>
          <button className="hidden items-center gap-1.5 rounded-xl border border-white/8 bg-white/[0.04] px-3 py-2 text-xs text-white/70 sm:inline-flex">
            <Crown className="h-3.5 w-3.5 text-amber-200" />
            {t("memberCenter")}
            <span className="text-white/35">3,520</span>
          </button>
          <Link
            href="/studio"
            className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-[var(--violet)] to-[var(--cyan)] text-xs font-semibold text-white"
          >
            A
          </Link>
        </div>
      </div>
    </header>
  );
}

function RecentProjects({ onStart }: { onStart: (name?: string) => void }) {
  const router = useRouter();
  const projects = useProjectStore((s) => s.projects);
  const renameProject = useProjectStore((s) => s.renameProject);

  const ACCENT_CYCLE = [
    "from-sky-500/30",
    "from-white/18",
    "from-cyan-400/25",
    "from-amber-300/25",
    "from-pink-300/25",
    "from-violet-400/25",
  ];

  const formatDate = (ts: number) => {
    const d = new Date(ts);
    return `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getDate()).padStart(2, "0")}`;
  };

  return (
    <div className="mt-4 grid w-full grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      <button
        onClick={() => onStart()}
        className="group flex h-[132px] flex-col items-center justify-center rounded-2xl border border-white/10 bg-white/[0.055] text-center transition-colors hover:border-white/22 hover:bg-white/[0.08]"
      >
        <Plus className="h-5 w-5 text-white/72 transition-transform group-hover:scale-110" />
        <span className="mt-3 text-sm font-medium text-white/88">新建项目</span>
      </button>
      {projects.slice(0, 4).map((item, index) => (
        <button
          key={item.id}
          onClick={() => router.push(`/studio?id=${item.id}`)}
          className="group overflow-hidden rounded-2xl border border-white/8 bg-[#1c1c1f] text-left transition-colors hover:border-white/20"
        >
          <div className="relative h-[82px] overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={mockImage(item.id, 420, 170)} alt="" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
            <div className={cn("absolute inset-0 bg-gradient-to-br to-transparent", ACCENT_CYCLE[index % ACCENT_CYCLE.length])} />
          </div>
          <div className="px-2.5 py-2">
            <EditableProjectTitle
              value={item.name}
              onRename={(name) => renameProject(item.id, name)}
            />
            <div className="mt-1 text-[10px] text-white/38">{formatDate(item.updatedAt)}</div>
          </div>
        </button>
      ))}
    </div>
  );
}

function EditableProjectTitle({
  value,
  onRename,
}: {
  value: string;
  onRename: (title: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  const commit = () => {
    const next = draft.trim() || value;
    onRename(next);
    setDraft(next);
    setEditing(false);
  };

  if (editing) {
    return (
      <input
        autoFocus
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onClick={(event) => event.stopPropagation()}
        onPointerDown={(event) => event.stopPropagation()}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") commit();
          if (event.key === "Escape") {
            setDraft(value);
            setEditing(false);
          }
        }}
        className="block w-full rounded bg-white/10 px-1 py-0.5 text-xs font-medium text-white outline-none ring-1 ring-[var(--violet)]/50"
      />
    );
  }

  return (
    <span
      role="button"
      tabIndex={0}
      title="点击重命名"
      onClick={(event) => {
        event.stopPropagation();
        setDraft(value);
        setEditing(true);
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.stopPropagation();
          setDraft(value);
          setEditing(true);
        }
      }}
      className="block truncate text-xs font-medium text-white/82 transition-colors hover:text-white hover:underline"
    >
      {value}
    </span>
  );
}

function SectionHeader({ title }: { title: string }) {
  return (
    <div className="mb-4 flex items-center justify-between">
      <h2 className="text-lg font-semibold text-white">{title}</h2>
      <Link href="/studio" className="inline-flex items-center gap-1 text-sm text-white/52 transition-colors hover:text-white">
        查看全部
        <ChevronRight className="h-4 w-4" />
      </Link>
    </div>
  );
}

function FeatureCard({
  item,
  index,
}: {
  item: { title: string; subtitle: string; seed: string };
  index: number;
}) {
  return (
    <motion.button
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.45, delay: index * 0.05 }}
      whileHover={{ y: -3 }}
      className="group relative h-[260px] overflow-hidden rounded-2xl border border-white/8 bg-white/[0.04] text-left shadow-soft"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={mockImage(item.seed, 820, 460)} alt="" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/82 via-black/28 to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 p-5">
        <h3 className="text-base font-semibold text-white">{item.title}</h3>
        <p className="mt-1 text-sm text-white/62">{item.subtitle}</p>
      </div>
    </motion.button>
  );
}

function ShowCard({
  title,
  subtitle,
  author,
  index,
}: {
  title: string;
  subtitle: string;
  author: string;
  index: number;
}) {
  return (
    <motion.button
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.38, delay: (index % 4) * 0.04 }}
      className="group text-left"
    >
      <div className="relative aspect-[16/9] overflow-hidden rounded-xl border border-white/8 bg-white/[0.04]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={mockImage(`show-${title}-${index}`, 560, 315)} alt="" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/58 to-transparent opacity-80" />
        <div className="absolute bottom-3 left-3 rounded-full bg-black/55 px-2 py-1 text-[10px] text-white/70 backdrop-blur-md">
          <Workflow className="mr-1 inline h-3 w-3 text-[var(--violet)]" />
          workflow
        </div>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <span className="grid h-6 w-6 place-items-center rounded-full bg-white/10 text-[10px] font-semibold text-white/72">
          {author.slice(0, 1)}
        </span>
        <span className="text-xs font-medium text-white/78">{author}</span>
      </div>
      <h3 className="mt-1 truncate text-sm font-medium text-white/86">{title}</h3>
      <p className="mt-0.5 truncate text-xs text-white/44">{subtitle}</p>
    </motion.button>
  );
}
