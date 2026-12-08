"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { MediaField } from "@/components/docs/docs-media-field";
import { getVideoEmbed, type DocArticleView, type DocItem, type DocItemKind, type DocStep } from "@/features/docs/docs-types";

type Draft = Omit<DocArticleView, "id" | "updatedAt"> & { id?: string };
type Tab = "overview" | "sections" | "extras";
type Toast = { text: string; tone: "ok" | "error" } | null;

const KINDS: { value: DocItemKind; label: string }[] = [
  { value: "p", label: "Paragraph" },
  { value: "h", label: "Sub-heading" },
  { value: "bullet", label: "Bullet" },
  { value: "number", label: "Numbered step" },
  { value: "check", label: "Checkbox" },
  { value: "note", label: "Note box" },
  { value: "code", label: "Code" },
];

const inputCls =
  "w-full rounded-lg border border-white/10 bg-slate-950/70 px-3 py-2 text-sm text-white placeholder:text-slate-500 transition focus:border-cyan-400/70 focus:outline-none focus:ring-2 focus:ring-cyan-400/20";
const ghostBtn =
  "inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40";

const ICONS = {
  plus: <path d="M12 5v14M5 12h14" />,
  search: (<><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>),
  trash: <path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" />,
  up: <path d="m6 15 6-6 6 6" />,
  down: <path d="m6 9 6 6 6-6" />,
  chevron: <path d="m9 6 6 6-6 6" />,
  external: <path d="M14 4h6v6M20 4l-9 9M18 14v5H5V6h5" />,
  video: (<><rect x="3" y="5" width="13" height="14" rx="2" /><path d="m16 10 5-3v10l-5-3" /></>),
  image: (<><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="2" /><path d="m21 16-5-5-8 8" /></>),
  save: (<><path d="M5 4h11l3 3v13H5z" /><path d="M8 4v5h7V4M8 20v-6h8v6" /></>),
  doc: (<><path d="M7 3h8l4 4v14H7z" /><path d="M15 3v4h4M10 12h6M10 16h6" /></>),
} as const;

function Icon({ name, className = "h-4 w-4" }: { name: keyof typeof ICONS; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {ICONS[name]}
    </svg>
  );
}

const blank = (): Draft => ({
  slug: "", title: "", category: "General", summary: "", intro: "", steps: [], bestPractices: [],
  tipTitle: "", tipText: "", videoUrl: "", readMinutes: 3, position: 100, status: "DRAFT",
});

const toDraft = (a: DocArticleView): Draft => ({
  ...a,
  steps: a.steps.map((s) => ({ ...s, items: s.items.map((i) => ({ ...i })) })),
  bestPractices: a.bestPractices.map((i) => ({ ...i })),
});

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

async function call(method: "POST" | "PUT" | "DELETE", body: unknown) {
  const response = await fetch("/api/cms/docs", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.success) throw new Error(data.message ?? "Request failed");
  return data;
}

function VideoPreview({ url }: { url: string }) {
  const video = getVideoEmbed(url);
  if (!video) return null;
  if (video.kind === "file") return <video key={url} controls preload="metadata" className="mt-3 aspect-video w-full max-w-xl rounded-xl border border-white/10 bg-black" src={video.src} />;
  if (video.kind === "iframe") {
    return <iframe key={url} src={video.src} title="Video preview" loading="lazy" allowFullScreen className="mt-3 aspect-video w-full max-w-xl rounded-xl border border-white/10 bg-black" />;
  }
  return <p className="mt-2 text-xs text-amber-300">This link can&apos;t be embedded. Visitors will see a &quot;Watch the video tutorial&quot; button that opens it.</p>;
}

function Field({ label, hint, children, className = "" }: { label: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <label className="text-xs font-medium text-slate-300">{label}</label>
        {hint ? <span className="text-[11px] text-slate-500">{hint}</span> : null}
      </div>
      {children}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const live = status === "PUBLISHED";
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${live ? "bg-emerald-500/15 text-emerald-300" : "bg-amber-500/15 text-amber-300"}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${live ? "bg-emerald-400" : "bg-amber-400"}`} />
      {live ? "Published" : "Draft"}
    </span>
  );
}

function CategorySelect({ value, categories, onChange, className }: { value: string; categories: string[]; onChange: (next: string) => void; className: string }) {
  const [custom, setCustom] = useState<{ text: string; previous: string } | null>(null);
  const adding = custom !== null && custom.text === value;
  const options = Array.from(new Set([...categories, value].filter(Boolean)));

  if (adding) {
    return (
      <div className="flex gap-2">
        <input
          autoFocus
          className={className}
          value={value}
          placeholder="New category name"
          aria-label="New category name"
          onChange={(e) => { setCustom({ text: e.target.value, previous: custom.previous }); onChange(e.target.value); }}
          onBlur={() => {
            const match = categories.find((c) => c.toLowerCase() === value.trim().toLowerCase());
            if (match) { setCustom(null); onChange(match); }
          }}
        />
        <button type="button" onClick={() => { onChange(custom.previous); setCustom(null); }} className="shrink-0 rounded-xl border border-white/10 px-3 text-sm text-slate-300 hover:text-white">Cancel</button>
      </div>
    );
  }

  return (
    <select
      className={`${className} [color-scheme:dark]`}
      value={value}
      aria-label="Category"
      onChange={(e) => {
        if (e.target.value === "__new__") { setCustom({ text: "", previous: value }); onChange(""); }
        else onChange(e.target.value);
      }}
    >
      {options.map((c) => <option key={c} value={c}>{c}</option>)}
      <option value="__new__">+ New category…</option>
    </select>
  );
}

const normalizeTitle = (title: string) => title.trim().replace(/\s+/g, " ").toLowerCase();

function NumberInput({ value, min, onChange, className, label }: { value: number; min: number; onChange: (next: number) => void; className: string; label: string }) {
  const [text, setText] = useState<string | null>(null);
  return (
    <input
      type="text"
      inputMode="numeric"
      aria-label={label}
      className={className}
      value={text ?? String(value)}
      onChange={(e) => {
        if (!/^\d{0,4}$/.test(e.target.value)) return;
        const next = e.target.value.replace(/^0+(?=\d)/, "");
        setText(next);
        onChange(Math.max(min, Number(next)));
      }}
      onBlur={() => setText(null)}
    />
  );
}

export function DocsEditor({ initial }: { initial: DocArticleView[] }) {
  const [items, setItems] = useState(initial);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [baseline, setBaseline] = useState("");
  const [tab, setTab] = useState<Tab>("overview");
  const [open, setOpen] = useState<Record<number, boolean>>({});
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "PUBLISHED" | "DRAFT">("all");
  const [toast, setToast] = useState<Toast>(null);
  const [busy, setBusy] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveRef = useRef<() => void>(() => {});

  const dirty = draft !== null && JSON.stringify(draft) !== baseline;
  const titleTaken = draft !== null && items.some((x) => x.id !== draft.id && normalizeTitle(x.title) === normalizeTitle(draft.title));

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        saveRef.current();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const flash = (text: string, tone: "ok" | "error" = "ok", ms = 1500) => {
    setToast({ text, tone });
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), tone === "error" ? 6000 : ms);
  };

  const load = (next: Draft | null) => {
    if (dirty && !window.confirm("You have unsaved changes. Discard them?")) return;
    setDraft(next);
    setBaseline(next ? JSON.stringify(next) : "");
    setTab("overview");
    setOpen({ 0: true });
  };

  const mutate = (fn: (d: Draft) => Draft) => setDraft((d) => (d ? fn(d) : d));
  const patch = (p: Partial<Draft>) => mutate((d) => ({ ...d, ...p }));

  const updateStep = (i: number, p: Partial<DocStep>) => mutate((d) => ({ ...d, steps: d.steps.map((s, n) => (n === i ? { ...s, ...p } : s)) }));
  const addStep = () => {
    if (!draft) return;
    const index = draft.steps.length;
    mutate((d) => ({ ...d, steps: [...d.steps, { title: "", intro: "", image: "", caption: "", items: [] }] }));
    setOpen((o) => ({ ...o, [index]: true }));
  };
  const removeStep = (i: number) => {
    if (!window.confirm("Remove this section and everything in it?")) return;
    mutate((d) => ({ ...d, steps: d.steps.filter((_, n) => n !== i) }));
    setOpen((o) => {
      const next: Record<number, boolean> = {};
      Object.entries(o).forEach(([k, v]) => { const n = Number(k); if (n < i) next[n] = v; else if (n > i) next[n - 1] = v; });
      return next;
    });
  };
  const moveStep = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (!draft || j < 0 || j >= draft.steps.length) return;
    mutate((d) => { const steps = [...d.steps]; [steps[i], steps[j]] = [steps[j], steps[i]]; return { ...d, steps }; });
    setOpen((o) => ({ ...o, [i]: !!o[j], [j]: !!o[i] }));
  };

  const updateItem = (si: number, ii: number, p: Partial<DocItem>) =>
    mutate((d) => ({ ...d, steps: d.steps.map((s, n) => (n === si ? { ...s, items: s.items.map((it, m) => (m === ii ? { ...it, ...p } : it)) } : s)) }));
  const addItem = (si: number) =>
    mutate((d) => ({ ...d, steps: d.steps.map((s, n) => (n === si ? { ...s, items: [...s.items, { label: "", text: "", kind: "p" as DocItemKind }] } : s)) }));
  const removeItem = (si: number, ii: number) =>
    mutate((d) => ({ ...d, steps: d.steps.map((s, n) => (n === si ? { ...s, items: s.items.filter((_, m) => m !== ii) } : s)) }));

  const updateBest = (i: number, p: Partial<DocItem>) => mutate((d) => ({ ...d, bestPractices: d.bestPractices.map((it, n) => (n === i ? { ...it, ...p } : it)) }));
  const addBest = () => mutate((d) => ({ ...d, bestPractices: [...d.bestPractices, { label: "", text: "" }] }));
  const removeBest = (i: number) => mutate((d) => ({ ...d, bestPractices: d.bestPractices.filter((_, n) => n !== i) }));

  const save = async (status?: "DRAFT" | "PUBLISHED") => {
    if (!draft || busy) return;
    const tooLong = ([["Title", draft.title, 120], ["Summary", draft.summary, 600], ["Introduction", draft.intro, 3000]] as const)
      .find(([, text, limit]) => text.length > limit);
    if (tooLong) {
      flash(`${tooLong[0]} is too long. Maximum ${tooLong[2]} characters.`, "error");
      return;
    }
    if (titleTaken) {
      flash("This title already exists. Use a different title.", "error");
      return;
    }
    setBusy(true);
    try {
      const data = await call(draft.id ? "PUT" : "POST", { ...draft, status: status ?? draft.status });
      const saved = data.item as DocArticleView;
      const next = toDraft(saved);
      setItems((current) => (draft.id ? current.map((x) => (x.id === saved.id ? saved : x)) : [...current, saved]));
      setDraft(next);
      setBaseline(JSON.stringify(next));
      flash(status === "PUBLISHED" ? "Published" : status === "DRAFT" ? "Unpublished" : "Changes saved");
    } catch (error) {
      flash(error instanceof Error ? error.message : "Save failed", "error");
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    saveRef.current = () => { if (dirty) void save(); };
  });

  const remove = async () => {
    if (!draft?.id || busy) return;
    if (!window.confirm(`Delete "${draft.title}"? It will disappear from the public docs.`)) return;
    setBusy(true);
    try {
      await call("DELETE", { id: draft.id });
      setItems((current) => current.filter((x) => x.id !== draft.id));
      setDraft(null);
      setBaseline("");
      flash("Article deleted");
    } catch (error) {
      flash(error instanceof Error ? error.message : "Delete failed", "error");
    } finally {
      setBusy(false);
    }
  };

  const sorted = useMemo(() => [...items].sort((a, b) => a.position - b.position || a.title.localeCompare(b.title)), [items]);
  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const map = new Map<string, DocArticleView[]>();
    for (const a of sorted) {
      if (filter !== "all" && a.status !== filter) continue;
      if (q && !`${a.title} ${a.category} ${a.summary}`.toLowerCase().includes(q)) continue;
      map.set(a.category, [...(map.get(a.category) ?? []), a]);
    }
    return [...map.entries()];
  }, [sorted, query, filter]);
  const categories = useMemo(() => Array.from(new Set(items.map((x) => x.category))), [items]);

  const stats = [
    { label: "Total articles", value: items.length },
    { label: "Published", value: items.filter((x) => x.status === "PUBLISHED").length },
    { label: "Drafts", value: items.filter((x) => x.status !== "PUBLISHED").length },
    { label: "With video", value: items.filter((x) => x.videoUrl).length },
  ];

  return (
    <div className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div />
        <button type="button" onClick={() => load(blank())} className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:bg-cyan-400">
          <Icon name="plus" /> New article
        </button>
      </header>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border border-white/10 bg-slate-900/60 px-5 py-4">
            <div className="text-xs font-medium uppercase tracking-wider text-slate-500">{s.label}</div>
            <div className="mt-1 text-3xl font-bold text-white">{s.value}</div>
          </div>
        ))}
      </div>

      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[340px_minmax(0,1fr)]">
        <aside className="rounded-2xl border border-white/10 bg-slate-900/60 shadow-lg shadow-black/20 xl:sticky xl:top-4">
          <div className="space-y-3 border-b border-white/10 p-4">
            <div className="relative">
              <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input className={`${inputCls} pl-9`} placeholder="Search articles…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search articles" />
            </div>
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-950/70 p-1 text-xs">
              {([["all", "All"], ["PUBLISHED", "Published"], ["DRAFT", "Drafts"]] as const).map(([value, text]) => (
                <button key={value} type="button" onClick={() => setFilter(value)} className={`rounded-md py-1.5 font-medium transition ${filter === value ? "bg-cyan-500/20 text-cyan-100" : "text-slate-400 hover:text-white"}`}>{text}</button>
              ))}
            </div>
          </div>
          <div className="max-h-[calc(100vh-20rem)] min-h-[200px] overflow-y-auto p-2">
            {groups.map(([category, rows]) => (
              <div key={category}>
                <div className="flex items-center justify-between px-3 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <span>{category}</span><span>{rows.length}</span>
                </div>
                {rows.map((article) => {
                  const active = draft?.id === article.id;
                  return (
                    <button key={article.id} type="button" onClick={() => load(toDraft(article))}
                      className={`mb-1 flex w-full items-start gap-3 rounded-xl border-l-2 px-3 py-2.5 text-left transition ${active ? "border-cyan-400 bg-cyan-500/10" : "border-transparent hover:bg-white/5"}`}>
                      <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${article.status === "PUBLISHED" ? "bg-emerald-400" : "bg-amber-400"}`} title={article.status === "PUBLISHED" ? "Published" : "Draft"} />
                      <span className="min-w-0 flex-1">
                        <span className={`block text-sm font-medium leading-5 ${active ? "text-white" : "text-slate-200"}`}>{article.title}</span>
                        <span className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                          {plural(article.steps.length, "section")}
                          {article.videoUrl ? <Icon name="video" className="h-3.5 w-3.5 text-cyan-400" /> : null}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            ))}
            {groups.length === 0 ? <div className="px-4 py-10 text-center text-sm text-slate-500">No articles match.</div> : null}
          </div>
        </aside>

        {draft ? (
          <section className="min-w-0 rounded-2xl border border-white/10 bg-slate-900/60 shadow-lg shadow-black/20">
            <div className="sticky top-0 z-10 rounded-t-2xl border-b border-white/10 bg-slate-900/95 px-5 py-4 backdrop-blur">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate text-lg font-semibold text-white">{draft.title || "Untitled article"}</h2>
                    <StatusBadge status={draft.status} />
                    {dirty ? <span className="inline-flex items-center gap-1.5 text-xs text-amber-300"><span className="h-1.5 w-1.5 rounded-full bg-amber-400" />Unsaved changes</span> : null}
                  </div>
                  <div className="mt-0.5 truncate font-mono text-xs text-slate-500">/knowledge-base/{draft.slug || "…"}</div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {draft.id && draft.status === "PUBLISHED" ? (
                    <a href={`/knowledge-base/${draft.slug}`} target="_blank" rel="noreferrer" className={ghostBtn}><Icon name="external" /> View live</a>
                  ) : null}
                  <button type="button" disabled={busy || !dirty} onClick={() => save()} className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-40" title="Ctrl+S">
                    <Icon name="save" /> {busy ? "Saving…" : "Save changes"}
                  </button>
                  {draft.status === "PUBLISHED" ? (
                    <button type="button" disabled={busy} onClick={() => save("DRAFT")} className={ghostBtn}>Unpublish</button>
                  ) : (
                    <button type="button" disabled={busy} onClick={() => save("PUBLISHED")} className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/20 disabled:opacity-40">Publish</button>
                  )}
                  {draft.id ? (
                    <button type="button" disabled={busy} onClick={remove} className="inline-flex items-center rounded-lg border border-red-500/30 bg-red-500/10 p-2 text-red-300 transition hover:bg-red-500/20 disabled:opacity-40" aria-label="Delete article" title="Delete article"><Icon name="trash" /></button>
                  ) : null}
                </div>
              </div>
              <div className="mt-4 flex gap-1 border-b border-white/10 text-sm" role="tablist">
                {([["overview", "Overview"], ["sections", `Sections (${draft.steps.length})`], ["extras", "Tip & best practices"]] as const).map(([value, text]) => (
                  <button key={value} type="button" role="tab" aria-selected={tab === value} onClick={() => setTab(value)}
                    className={`-mb-px border-b-2 px-4 py-2.5 font-medium transition ${tab === value ? "border-cyan-400 text-cyan-100" : "border-transparent text-slate-400 hover:text-white"}`}>{text}</button>
                ))}
              </div>
            </div>

            <div className="space-y-6 p-5">
              {tab === "overview" ? (
                <div className="grid gap-5 md:grid-cols-2">
                  <Field label="Title" hint={`${draft.title.length}/120`} className="md:col-span-2"><input className={inputCls} aria-invalid={titleTaken} value={draft.title} onChange={(e) => patch({ title: e.target.value })} />{titleTaken ? <p className="mt-1.5 text-xs text-red-300">This title already exists.</p> : null}{draft.title.length > 120 ? <p role="alert" className="mt-1.5 text-xs text-red-300">Title is too long. Maximum 120 characters.</p> : null}</Field>
                  <Field label="URL slug" hint="auto-generated from the title if empty"><input className={`${inputCls} font-mono`} value={draft.slug} onChange={(e) => patch({ slug: e.target.value })} /></Field>
                  <Field label="Category" hint="sidebar group">
                    <CategorySelect value={draft.category} categories={categories} onChange={(category) => patch({ category })} className={inputCls} />
                  </Field>
                  <Field label="Summary" hint={`${draft.summary.length}/600 · shown on the card`} className="md:col-span-2"><textarea rows={2} className={inputCls} value={draft.summary} onChange={(e) => patch({ summary: e.target.value })} />{draft.summary.length > 600 ? <p role="alert" className="mt-1.5 text-xs text-red-300">Summary is too long. Maximum 600 characters.</p> : null}</Field>
                  <Field label="Introduction" hint={`${draft.intro.length}/3000`} className="md:col-span-2"><textarea rows={4} className={inputCls} value={draft.intro} onChange={(e) => patch({ intro: e.target.value })} />{draft.intro.length > 3000 ? <p role="alert" className="mt-1.5 text-xs text-red-300">Introduction is too long. Maximum 3000 characters.</p> : null}</Field>
                  <Field label="Video tutorial" hint="paste a YouTube, Vimeo, Loom, Google Drive or .mp4 link" className="md:col-span-2">
                    <MediaField kind="video" value={draft.videoUrl} onChange={(v) => patch({ videoUrl: v })} placeholder="Paste a link, or upload from your device" />
                    <VideoPreview url={draft.videoUrl} />
                  </Field>
                  <Field label="Order" hint="lower shows first"><NumberInput label="Order" min={0} className={inputCls} value={draft.position} onChange={(position) => patch({ position })} /></Field>
                  <Field label="Read time (minutes)"><NumberInput label="Read time in minutes" min={1} className={inputCls} value={draft.readMinutes} onChange={(readMinutes) => patch({ readMinutes })} /></Field>
                </div>
              ) : null}

              {tab === "sections" ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm text-slate-400">Each section is a numbered card on the public page.</p>
                    <div className="flex gap-2">
                      <button type="button" className={ghostBtn} onClick={() => setOpen(Object.fromEntries(draft.steps.map((_, i) => [i, true])))}>Expand all</button>
                      <button type="button" className={ghostBtn} onClick={() => setOpen({})}>Collapse all</button>
                      <button type="button" className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500/15 px-3 py-2 text-xs font-semibold text-cyan-100 transition hover:bg-cyan-500/25" onClick={addStep}><Icon name="plus" /> Add section</button>
                    </div>
                  </div>

                  {draft.steps.map((step, si) => {
                    const isOpen = !!open[si];
                    return (
                      <div key={si} className="rounded-xl border border-white/10 bg-slate-950/50">
                        <div className="flex items-center gap-3 px-4 py-3">
                          <button type="button" onClick={() => setOpen((o) => ({ ...o, [si]: !o[si] }))} className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-expanded={isOpen}>
                            <Icon name="chevron" className={`h-4 w-4 shrink-0 text-slate-500 transition ${isOpen ? "rotate-90" : ""}`} />
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-400 to-emerald-400 text-xs font-bold text-slate-950">{si + 1}</span>
                            <span className="min-w-0">
                              <span className="block truncate text-sm font-semibold text-white">{step.title || "Untitled section"}</span>
                              <span className="block text-xs text-slate-500">{plural(step.items.length, "item")}{step.image ? " · screenshot" : ""}</span>
                            </span>
                          </button>
                          <div className="flex shrink-0 gap-1">
                            <button type="button" className={ghostBtn} disabled={si === 0} onClick={() => moveStep(si, -1)} aria-label="Move up"><Icon name="up" /></button>
                            <button type="button" className={ghostBtn} disabled={si === draft.steps.length - 1} onClick={() => moveStep(si, 1)} aria-label="Move down"><Icon name="down" /></button>
                            <button type="button" className="inline-flex items-center rounded-lg border border-red-500/30 bg-red-500/10 p-2 text-red-300 hover:bg-red-500/20" onClick={() => removeStep(si)} aria-label="Remove section"><Icon name="trash" /></button>
                          </div>
                        </div>

                        {isOpen ? (
                          <div className="space-y-4 border-t border-white/10 p-4">
                            <Field label="Section title"><input className={inputCls} value={step.title} onChange={(e) => updateStep(si, { title: e.target.value })} /></Field>

                            <div className="space-y-2">
                              <div className="text-xs font-medium text-slate-300">Content</div>
                              {step.items.map((item, ii) => (
                                <div key={ii} className="grid gap-2 rounded-lg border border-white/5 bg-slate-900/60 p-3 md:grid-cols-[150px_minmax(0,1fr)_auto]">
                                  <div className="space-y-2">
                                    <select className={inputCls} value={item.kind ?? "bullet"} onChange={(e) => updateItem(si, ii, { kind: e.target.value as DocItemKind })} aria-label="Item type">
                                      {KINDS.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}
                                    </select>
                                    <input className={inputCls} placeholder="Bold lead-in (optional)" value={item.label} onChange={(e) => updateItem(si, ii, { label: e.target.value })} aria-label="Label" />
                                  </div>
                                  <textarea rows={item.kind === "code" ? 6 : 3} className={`${inputCls} ${item.kind === "code" ? "font-mono text-xs" : ""}`} placeholder="Text" value={item.text} onChange={(e) => updateItem(si, ii, { text: e.target.value })} aria-label="Text" />
                                  <button type="button" className="self-start rounded-lg border border-white/10 p-2 text-slate-400 hover:bg-red-500/10 hover:text-red-300" onClick={() => removeItem(si, ii)} aria-label="Remove item"><Icon name="trash" /></button>
                                </div>
                              ))}
                              <button type="button" className={ghostBtn} onClick={() => addItem(si)}><Icon name="plus" /> Add item</button>
                            </div>

                            <details className="rounded-lg border border-white/10 bg-slate-900/40 p-3" open={Boolean(step.image)}>
                              <summary className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-300"><Icon name="image" /> Screenshot (optional)</summary>
                              <div className="mt-3 grid gap-3 md:grid-cols-2">
                                <Field label="Image"><MediaField kind="image" value={step.image} onChange={(v) => updateStep(si, { image: v })} placeholder="Paste a link, or upload from your device" /></Field>
                                <Field label="Caption"><input className={inputCls} value={step.caption} onChange={(e) => updateStep(si, { caption: e.target.value })} /></Field>
                              </div>
                              {step.image ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={step.image} alt="Screenshot preview" className="mt-3 max-h-56 rounded-lg border border-white/10" />
                              ) : null}
                            </details>
                          </div>
                        ) : null}
                      </div>
                    );
                  })}

                  {draft.steps.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-white/15 p-10 text-center text-sm text-slate-400">No sections yet. Click “Add section” to start.</div>
                  ) : null}
                </div>
              ) : null}

              {tab === "extras" ? (
                <div className="space-y-8">
                  <div className="space-y-3">
                    <h3 className="text-sm font-semibold text-white">Tip box</h3>
                    <p className="text-xs text-slate-500">Shown as a highlighted callout after the sections. Leave empty to hide it.</p>
                    <Field label="Tip title"><input className={inputCls} value={draft.tipTitle} onChange={(e) => patch({ tipTitle: e.target.value })} /></Field>
                    <Field label="Tip text"><textarea rows={3} className={inputCls} value={draft.tipText} onChange={(e) => patch({ tipText: e.target.value })} /></Field>
                  </div>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-white">Best practices</h3>
                      <button type="button" className={ghostBtn} onClick={addBest}><Icon name="plus" /> Add</button>
                    </div>
                    {draft.bestPractices.map((item, i) => (
                      <div key={i} className="grid gap-2 rounded-lg border border-white/5 bg-slate-950/50 p-3 md:grid-cols-[220px_minmax(0,1fr)_auto]">
                        <input className={inputCls} placeholder="Title" value={item.label} onChange={(e) => updateBest(i, { label: e.target.value })} />
                        <textarea rows={2} className={inputCls} placeholder="Text" value={item.text} onChange={(e) => updateBest(i, { text: e.target.value })} />
                        <button type="button" className="self-start rounded-lg border border-white/10 p-2 text-slate-400 hover:bg-red-500/10 hover:text-red-300" onClick={() => removeBest(i)} aria-label="Remove"><Icon name="trash" /></button>
                      </div>
                    ))}
                    {draft.bestPractices.length === 0 ? <p className="text-xs text-slate-500">None. This block is hidden on the public page.</p> : null}
                  </div>
                </div>
              ) : null}
            </div>
          </section>
        ) : (
          <section className="flex min-h-[420px] flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-slate-900/30 p-10 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-500/10 text-cyan-300"><Icon name="doc" className="h-7 w-7" /></div>
            <h2 className="mt-5 text-lg font-semibold text-white">Select an article to edit</h2>
            <p className="mt-1 max-w-sm text-sm text-slate-400">Pick one from the list, or start a new guide. Changes go live only when the article is published.</p>
            <button type="button" onClick={() => load(blank())} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-400"><Icon name="plus" /> New article</button>
          </section>
        )}
      </div>

      {toast ? (
        <div role="status" className={`fixed bottom-6 right-6 z-50 max-w-sm rounded-xl border px-4 py-3 text-sm shadow-2xl ${toast.tone === "error" ? "border-red-500/40 bg-red-950/90 text-red-100" : "border-emerald-400/30 bg-slate-900/95 text-emerald-200"}`}>
          {toast.text}
        </div>
      ) : null}
    </div>
  );
}
