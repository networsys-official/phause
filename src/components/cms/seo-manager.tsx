"use client";

import { useState } from "react";

import { ROBOTS_OPTIONS, SEO_FIELDS, SEO_LIMITS, validateSeoValues, type SeoField, type SeoValues } from "@/features/seo/seo-rules";

export type SeoRow = SeoValues & {
  id: string;
  slug: string;
  status: string;
  version: number;
  kind: "page" | "post" | "orphan";
  label: string;
  path: string;
};

const input = "w-full rounded-lg border border-white/10 bg-slate-950/70 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400/70 focus:outline-none disabled:opacity-50";

const pick = (row: SeoValues) => Object.fromEntries(SEO_FIELDS.map((f) => [f, row[f]])) as SeoValues;

function Count({ n, max }: { n: number; max: number }) {
  return <span className={`text-xs ${n > max ? "text-amber-300" : "text-slate-500"}`}>{n}/{max}</span>;
}

function SeoCard({ row, canEdit }: { row: SeoRow; canEdit: boolean }) {
  const [saved, setSaved] = useState(pick(row));
  const [values, setValues] = useState(pick(row));
  const [version, setVersion] = useState(row.version);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const errors = validateSeoValues(values);
  const firstError = Object.values(errors)[0];
  const dirty = JSON.stringify(values) !== JSON.stringify(saved);
  const set = (field: SeoField, value: string) => { setValues((v) => ({ ...v, [field]: value })); setMsg(null); };

  const save = async () => {
    if (!canEdit || busy || !dirty || firstError) return;
    const clean = Object.fromEntries(SEO_FIELDS.map((f) => [f, values[f].trim()])) as SeoValues;
    setBusy(true);
    try {
      const res = await fetch("/api/cms/seo", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: row.id, version, ...clean }),
      });
      const data = (await res.json().catch(() => ({}))) as { message?: string; entry?: { version?: number } };
      if (!res.ok) throw new Error(data.message ?? "Save failed");
      setVersion(data.entry?.version ?? version + 1);
      setSaved(clean);
      setValues(clean);
      setMsg({ ok: true, text: "Saved" });
    } catch (error) {
      setMsg({ ok: false, text: error instanceof Error ? error.message : "Save failed" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-4 rounded-2xl border border-white/10 bg-slate-900/60 p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-white">{row.path}</h2>
          <p className="text-xs text-slate-500">
            {row.kind === "orphan" ? "Not linked to any page" : row.label} · {row.status.toLowerCase()}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {msg ? <span className={`text-xs ${msg.ok ? "text-emerald-300" : "text-rose-300"}`}>{msg.text}</span> : null}
          <button type="button" onClick={() => void save()} disabled={!canEdit || !dirty || busy || Boolean(firstError)} className="rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-40">
            {busy ? "Saving…" : "Save"}
          </button>
        </div>
      </div>

      <label className="block">
        <span className="mb-1 flex justify-between text-xs font-medium text-slate-300">Title <Count n={values.title.trim().length} max={SEO_LIMITS.titleMax} /></span>
        <input className={input} disabled={!canEdit} value={values.title} onChange={(e) => set("title", e.target.value)} />
      </label>

      <label className="block">
        <span className="mb-1 flex justify-between text-xs font-medium text-slate-300">Description <Count n={values.description.trim().length} max={SEO_LIMITS.descMax} /></span>
        <textarea rows={2} className={input} disabled={!canEdit} value={values.description} onChange={(e) => set("description", e.target.value)} />
      </label>

      <div className="grid gap-4 md:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-slate-300">Canonical URL</span>
          <input className={input} disabled={!canEdit} placeholder={`https://phause.com${row.path}`} value={values.canonical} onChange={(e) => set("canonical", e.target.value)} />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-slate-300">Search engines</span>
          <select className={input} disabled={!canEdit} value={values.robots} onChange={(e) => set("robots", e.target.value)}>
            {ROBOTS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            {values.robots && !ROBOTS_OPTIONS.some((o) => o.value === values.robots) ? <option value={values.robots}>{values.robots} (current)</option> : null}
          </select>
        </label>
      </div>

      <details className="text-sm">
        <summary className="cursor-pointer text-xs font-medium text-slate-400 hover:text-white">More options (keywords, social sharing)</summary>
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          {([["keywords", "Keywords"], ["ogTitle", "Social title"], ["ogDescription", "Social description"], ["ogImage", "Social image (path or https://)"]] as Array<[SeoField, string]>).map(([field, label]) => (
            <label key={field} className="block">
              <span className="mb-1 block text-xs font-medium text-slate-300">{label}</span>
              <input className={input} disabled={!canEdit} value={values[field]} onChange={(e) => set(field, e.target.value)} />
            </label>
          ))}
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-300">Card style</span>
            <select className={input} disabled={!canEdit} value={values.twitterCard} onChange={(e) => set("twitterCard", e.target.value)}>
              <option value="">Default</option>
              <option value="summary">Small card</option>
              <option value="summary_large_image">Large image card</option>
            </select>
          </label>
        </div>
      </details>

      {firstError ? <p className="text-xs text-rose-300">{firstError}</p> : null}
    </section>
  );
}

export function SeoManager({ initialRows, canEdit }: { initialRows: SeoRow[]; canEdit: boolean; canArchive?: boolean }) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const rows = initialRows.filter((r) => !q || `${r.path} ${r.label} ${r.title}`.toLowerCase().includes(q));

  return (
    <div className="space-y-4">
      <input className={input} placeholder="Search pages…" aria-label="Search SEO entries" value={query} onChange={(e) => setQuery(e.target.value)} />
      {rows.map((row) => <SeoCard key={row.id} row={row} canEdit={canEdit} />)}
      {rows.length === 0 ? <p className="p-6 text-center text-sm text-slate-500">Nothing matches.</p> : null}
    </div>
  );
}
