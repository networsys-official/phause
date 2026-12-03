"use client";

import { useEffect, useRef, useState } from "react";
import type { DocArticleView, DocItem, DocItemKind, DocStep } from "@/features/docs/docs-types";

type Draft = Omit<DocArticleView, "id" | "updatedAt"> & { id?: string };

const field =
  "w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none";
const smallButton = "rounded-lg border border-white/10 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-white/10 disabled:opacity-30";
const label = "mb-1 block text-xs font-medium text-slate-400";

const blank = (): Draft => ({
  slug: "",
  title: "",
  category: "General",
  summary: "",
  intro: "",
  steps: [],
  bestPractices: [],
  tipTitle: "",
  tipText: "",
  videoUrl: "",
  readMinutes: 3,
  position: 100,
  status: "DRAFT",
});

const toDraft = (article: DocArticleView): Draft => ({ ...article, steps: article.steps.map((s) => ({ ...s, items: s.items.map((i) => ({ ...i })) })), bestPractices: article.bestPractices.map((i) => ({ ...i })) });

async function call(method: "POST" | "PUT" | "DELETE", body: unknown) {
  const response = await fetch("/api/cms/docs", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.success) throw new Error(data.message ?? "Request failed");
  return data;
}

export function DocsEditor({ initial }: { initial: DocArticleView[] }) {
  const [items, setItems] = useState(initial);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const flash = (text: string, ms = 1000) => {
    setMessage(text);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(""), ms);
  };

  const mutate = (fn: (d: Draft) => Draft) => setDraft((d) => (d ? fn(d) : d));
  const patch = (p: Partial<Draft>) => mutate((d) => ({ ...d, ...p }));

  const updateStep = (i: number, p: Partial<DocStep>) => mutate((d) => ({ ...d, steps: d.steps.map((s, n) => (n === i ? { ...s, ...p } : s)) }));
  const addStep = () => mutate((d) => ({ ...d, steps: [...d.steps, { title: "", intro: "", image: "", caption: "", items: [] }] }));
  const removeStep = (i: number) => {
    if (!window.confirm("Remove this step?")) return;
    mutate((d) => ({ ...d, steps: d.steps.filter((_, n) => n !== i) }));
  };
  const moveStep = (i: number, dir: -1 | 1) =>
    mutate((d) => {
      const j = i + dir;
      if (j < 0 || j >= d.steps.length) return d;
      const steps = [...d.steps];
      [steps[i], steps[j]] = [steps[j], steps[i]];
      return { ...d, steps };
    });

  const updateItem = (si: number, ii: number, p: Partial<DocItem>) =>
    updateStep(si, { items: draft?.steps[si]?.items.map((it, n) => (n === ii ? { ...it, ...p } : it)) ?? [] });
  const addItem = (si: number) => updateStep(si, { items: [...(draft?.steps[si]?.items ?? []), { label: "", text: "" }] });
  const removeItem = (si: number, ii: number) => updateStep(si, { items: draft?.steps[si]?.items.filter((_, n) => n !== ii) ?? [] });

  const updateBest = (i: number, p: Partial<DocItem>) => mutate((d) => ({ ...d, bestPractices: d.bestPractices.map((it, n) => (n === i ? { ...it, ...p } : it)) }));
  const addBest = () => mutate((d) => ({ ...d, bestPractices: [...d.bestPractices, { label: "", text: "" }] }));
  const removeBest = (i: number) => mutate((d) => ({ ...d, bestPractices: d.bestPractices.filter((_, n) => n !== i) }));

  const save = async (status?: "DRAFT" | "PUBLISHED") => {
    if (!draft || busy) return;
    setBusy(true);
    try {
      const data = await call(draft.id ? "PUT" : "POST", { ...draft, status: status ?? draft.status });
      const saved = data.item as DocArticleView;
      setItems((current) => (draft.id ? current.map((x) => (x.id === saved.id ? saved : x)) : [...current, saved]));
      setDraft(toDraft(saved));
      flash(status === "PUBLISHED" ? "Published." : status === "DRAFT" ? "Unpublished." : "Saved.");
    } catch (error) {
      flash(error instanceof Error ? error.message : "Save failed.", 6000);
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!draft?.id || busy) return;
    if (!window.confirm(`Delete "${draft.title}"? It will disappear from the public docs.`)) return;
    setBusy(true);
    try {
      await call("DELETE", { id: draft.id });
      setItems((current) => current.filter((x) => x.id !== draft.id));
      setDraft(null);
      flash("Deleted.");
    } catch (error) {
      flash(error instanceof Error ? error.message : "Delete failed.", 6000);
    } finally {
      setBusy(false);
    }
  };

  const sorted = [...items].sort((a, b) => a.position - b.position || a.title.localeCompare(b.title));
  const categories = Array.from(new Set(items.map((x) => x.category)));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Docs</h1>
          <p className="text-sm text-slate-400">Guides shown at /docs. Only Published articles are public.</p>
        </div>
        <div className="flex items-center gap-3">
          {message ? <span className="rounded-lg border border-cyan-400/30 bg-cyan-500/10 px-3 py-1.5 text-sm text-cyan-200">{message}</span> : null}
          <button type="button" onClick={() => setDraft(blank())} className="rounded-xl bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950">
            + New article
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <div className="space-y-2">
          {sorted.map((article) => (
            <button
              key={article.id}
              type="button"
              onClick={() => setDraft(toDraft(article))}
              className={`w-full rounded-xl border p-4 text-left transition ${draft?.id === article.id ? "border-cyan-400/60 bg-cyan-500/10" : "border-white/10 bg-slate-900/80 hover:border-white/25"}`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-sm font-semibold text-white">{article.title}</span>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${article.status === "PUBLISHED" ? "bg-emerald-500/15 text-emerald-300" : "bg-amber-500/15 text-amber-300"}`}>
                  {article.status === "PUBLISHED" ? "Published" : "Draft"}
                </span>
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {article.category} · {article.steps.length} sections
              </div>
            </button>
          ))}
          {sorted.length === 0 ? <div className="rounded-xl border border-dashed border-white/15 p-6 text-sm text-slate-400">No articles yet. Click “New article”.</div> : null}
        </div>

        {draft ? (
          <div className="space-y-6 rounded-3xl border border-white/10 bg-slate-900/80 p-6">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="md:col-span-2">
                <label className={label}>Title</label>
                <input className={field} value={draft.title} onChange={(e) => patch({ title: e.target.value })} />
              </div>
              <div>
                <label className={label}>Slug (URL)</label>
                <input className={field} value={draft.slug} placeholder="auto from title" onChange={(e) => patch({ slug: e.target.value })} />
              </div>
              <div>
                <label className={label}>Category (sidebar group)</label>
                <input className={field} list="doc-categories" value={draft.category} onChange={(e) => patch({ category: e.target.value })} />
                <datalist id="doc-categories">{categories.map((c) => <option key={c} value={c} />)}</datalist>
              </div>
              <div>
                <label className={label}>Read time (minutes)</label>
                <input type="number" className={field} value={draft.readMinutes} onChange={(e) => patch({ readMinutes: Number(e.target.value) })} />
              </div>
              <div>
                <label className={label}>Order (lower shows first)</label>
                <input type="number" className={field} value={draft.position} onChange={(e) => patch({ position: Number(e.target.value) })} />
              </div>
              <div className="md:col-span-2">
                <label className={label}>Video tutorial (optional: path like /docs/videos/name.mp4 or an https:// link)</label>
                <input className={field} value={draft.videoUrl} onChange={(e) => patch({ videoUrl: e.target.value })} />
              </div>
              <div className="md:col-span-2">
                <label className={label}>Summary (shown on the card)</label>
                <textarea rows={2} className={field} value={draft.summary} onChange={(e) => patch({ summary: e.target.value })} />
              </div>
              <div className="md:col-span-2">
                <label className={label}>Introduction</label>
                <textarea rows={3} className={field} value={draft.intro} onChange={(e) => patch({ intro: e.target.value })} />
              </div>
            </div>

            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-white">Sections</h2>
                <button type="button" onClick={addStep} className={smallButton}>+ Add section</button>
              </div>
              {draft.steps.map((step, si) => (
                <div key={si} className="space-y-3 rounded-2xl border border-white/10 bg-slate-950 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-cyan-200">Section {si + 1}</span>
                    <div className="flex gap-2">
                      <button type="button" className={smallButton} disabled={si === 0} onClick={() => moveStep(si, -1)}>↑ Up</button>
                      <button type="button" className={smallButton} disabled={si === draft.steps.length - 1} onClick={() => moveStep(si, 1)}>↓ Down</button>
                      <button type="button" className="rounded-lg border border-red-500/40 bg-red-500/10 px-2.5 py-1.5 text-xs text-red-200" onClick={() => removeStep(si)}>Remove</button>
                    </div>
                  </div>
                  <input className={field} placeholder="Section title" value={step.title} onChange={(e) => updateStep(si, { title: e.target.value })} />
                  <textarea rows={2} className={field} placeholder="Optional text above the points" value={step.intro} onChange={(e) => updateStep(si, { intro: e.target.value })} />

                  <div className="space-y-2">
                    {step.items.map((item, ii) => (
                      <div key={ii} className="grid gap-2 md:grid-cols-[120px_200px_minmax(0,1fr)_auto]">
                        <select className={field} value={item.kind ?? "bullet"} onChange={(e) => updateItem(si, ii, { kind: e.target.value as DocItemKind })}>
                          <option value="p">Paragraph</option>
                          <option value="h">Sub-heading</option>
                          <option value="bullet">Bullet</option>
                          <option value="number">Numbered</option>
                          <option value="check">Checkbox</option>
                          <option value="note">Note box</option>
                          <option value="code">Code</option>
                        </select>
                        <input className={field} placeholder="Label" value={item.label} onChange={(e) => updateItem(si, ii, { label: e.target.value })} />
                        <textarea rows={item.kind === "code" ? 6 : 3} className={field} placeholder="Text" value={item.text} onChange={(e) => updateItem(si, ii, { text: e.target.value })} />
                        <button type="button" className={smallButton} onClick={() => removeItem(si, ii)}>✕</button>
                      </div>
                    ))}
                    <button type="button" className={smallButton} onClick={() => addItem(si)}>+ Add point</button>
                  </div>

                  <div className="grid gap-2 md:grid-cols-2">
                    <div>
                      <label className={label}>Screenshot (path like /docs/… or https:// link)</label>
                      <input className={field} value={step.image} onChange={(e) => updateStep(si, { image: e.target.value })} />
                    </div>
                    <div>
                      <label className={label}>Caption</label>
                      <input className={field} value={step.caption} onChange={(e) => updateStep(si, { caption: e.target.value })} />
                    </div>
                  </div>
                  {step.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={step.image} alt="Screenshot preview" className="max-h-48 rounded-lg border border-white/10" />
                  ) : null}
                </div>
              ))}
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-semibold text-white">Tip box (optional)</h2>
              <input className={field} placeholder="Tip title" value={draft.tipTitle} onChange={(e) => patch({ tipTitle: e.target.value })} />
              <textarea rows={2} className={field} placeholder="Tip text" value={draft.tipText} onChange={(e) => patch({ tipText: e.target.value })} />
            </section>

            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-white">Best practices</h2>
                <button type="button" onClick={addBest} className={smallButton}>+ Add</button>
              </div>
              {draft.bestPractices.map((item, i) => (
                <div key={i} className="grid gap-2 md:grid-cols-[200px_minmax(0,1fr)_auto]">
                  <input className={field} placeholder="Label" value={item.label} onChange={(e) => updateBest(i, { label: e.target.value })} />
                  <textarea rows={2} className={field} placeholder="Text" value={item.text} onChange={(e) => updateBest(i, { text: e.target.value })} />
                  <button type="button" className={smallButton} onClick={() => removeBest(i)}>✕</button>
                </div>
              ))}
            </section>

            <div className="sticky bottom-0 -mx-6 -mb-6 flex flex-wrap items-center gap-3 rounded-b-3xl border-t border-white/10 bg-slate-900/95 p-4 backdrop-blur">
              <button type="button" disabled={busy} onClick={() => save()} className="rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-slate-950 disabled:opacity-50">
                Save changes
              </button>
              {draft.status === "PUBLISHED" ? (
                <button type="button" disabled={busy} onClick={() => save("DRAFT")} className="rounded-xl border border-white/15 px-4 py-2.5 text-sm text-white disabled:opacity-50">Unpublish</button>
              ) : (
                <button type="button" disabled={busy} onClick={() => save("PUBLISHED")} className="rounded-xl border border-emerald-400/40 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-200 disabled:opacity-50">Publish</button>
              )}
              {draft.id && draft.status === "PUBLISHED" ? (
                <a href={`/docs/${draft.slug}`} target="_blank" rel="noreferrer" className="text-sm text-cyan-300 hover:underline">View live ↗</a>
              ) : null}
              {draft.id ? (
                <button type="button" disabled={busy} onClick={remove} className="ml-auto rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-sm text-red-200 disabled:opacity-50">Delete</button>
              ) : null}
            </div>
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed border-white/15 p-12 text-center text-slate-400">Select an article on the left, or create a new one.</div>
        )}
      </div>
    </div>
  );
}
