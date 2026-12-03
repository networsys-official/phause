"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { DynamicForm } from "@/components/cms/DynamicForm";
import type { CmsFormField } from "@/features/cms/form-schema";
import type { PublicFormField } from "@/features/cms/public-form";

export type FormRow = { id: string; name: string; slug: string; status: string; fields: unknown[]; version?: number; usedOn?: string[] };
type EditorField = CmsFormField & { _auto?: boolean };
type Draft = { id?: string; name: string; slug: string; status: "DRAFT" | "PUBLISHED"; version: number; fields: EditorField[] };
type Tab = "settings" | "fields" | "preview";

const TYPES: Array<[CmsFormField["type"], string]> = [
  ["text", "Text"], ["email", "Email"], ["tel", "Phone number"], ["number", "Number"], ["textarea", "Long text"],
  ["select", "Dropdown"], ["radio", "Radio buttons"], ["checkbox", "Checkbox"], ["date", "Date"], ["url", "Web address"],
];
const TEXT_LIKE = ["text", "textarea", "email", "phone", "tel", "url"];
const HINTS: Record<string, string> = {
  email: "Visitors must enter a valid email address.",
  tel: "Accepts digits, +, spaces, dashes and brackets only (7 to 15 digits).",
  phone: "Accepts digits, +, spaces, dashes and brackets only (7 to 15 digits).",
  number: "Accepts numbers only.",
  url: "Must start with http:// or https://.",
};
const PRESETS = [
  { id: "letters", label: "Letters only", pattern: "^[A-Za-z\\s'.-]+$", message: "Use letters only." },
  { id: "digits", label: "Digits only", pattern: "^[0-9]+$", message: "Use digits only." },
  { id: "alnum", label: "Letters and numbers only", pattern: "^[A-Za-z0-9]+$", message: "Use letters and numbers only." },
];

const inputCls = "w-full rounded-lg border border-white/10 bg-slate-950/70 px-3 py-2 text-sm text-white placeholder:text-slate-500 transition focus:border-cyan-400/70 focus:outline-none focus:ring-2 focus:ring-cyan-400/20 disabled:opacity-50";
const ghostBtn = "inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40";

const str = (v: unknown) => (typeof v === "string" ? v : "");
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : undefined);
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

function toEditorField(raw: unknown): EditorField {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const type = TYPES.some(([v]) => v === r.type) ? (r.type as CmsFormField["type"]) : r.type === "phone" ? "tel" : "text";
  return {
    key: str(r.key), label: str(r.label), type, placeholder: str(r.placeholder), required: r.required === true,
    options: Array.isArray(r.options) ? r.options.filter((o): o is string => typeof o === "string") : [],
    helpText: str(r.helpText) || undefined,
    minLength: num(r.minLength), maxLength: num(r.maxLength), min: num(r.min), max: num(r.max),
    pattern: typeof r.pattern === "string" ? r.pattern : undefined,
    patternMessage: str(r.patternMessage) || undefined,
  };
}

function strip(field: EditorField): CmsFormField {
  const { _auto, ...rest } = field;
  void _auto;
  return rest;
}

const fromRow = (row: FormRow): Draft => ({
  id: row.id, name: row.name, slug: row.slug, status: row.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT",
  version: row.version ?? 0, fields: row.fields.map(toEditorField),
});

const blankDraft = (): Draft => ({ name: "", slug: "", status: "DRAFT", version: 0, fields: [] });

const slugify = (v: string) => v.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 120);

function makeKey(label: string, fields: EditorField[], index: number) {
  const base = label.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^[^a-z]+/, "").replace(/_+$/g, "") || `field_${index + 1}`;
  const used = new Set(fields.filter((_, i) => i !== index).map((f) => f.key.toLowerCase()));
  let key = base;
  let n = 2;
  while (used.has(key)) key = `${base}_${n++}`;
  return key;
}

async function request(method: "POST" | "PUT" | "DELETE", body: unknown) {
  const response = await fetch("/api/cms/forms", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.success) throw new Error(data.message ?? "Request failed");
  return data as { success: true; form: { id: string; name: string; slug: string; status: string; fields: unknown[]; version: number } };
}

function Field({ label, hint, error, children, className = "" }: { label: string; hint?: string; error?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <label className="text-xs font-medium text-slate-300">{label}</label>
        {hint ? <span className="text-[11px] text-slate-500">{hint}</span> : null}
      </div>
      {children}
      {error ? <p className="mt-1 text-xs text-rose-300" role="alert">{error}</p> : null}
    </div>
  );
}

function NumberBox({ label, value, onChange, min, placeholder }: { label: string; value: number | undefined; onChange: (v: number | undefined) => void; min?: number; placeholder?: string }) {
  return (
    <Field label={label}>
      <input type="number" className={inputCls} value={value ?? ""} min={min} placeholder={placeholder} onChange={(e) => onChange(e.target.value === "" ? undefined : Number(e.target.value))} />
    </Field>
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

export function FormsManager({ forms }: { forms: FormRow[] }) {
  const [items, setItems] = useState<FormRow[]>(forms);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [baseline, setBaseline] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [tab, setTab] = useState<Tab>("settings");
  const [open, setOpen] = useState<number | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "PUBLISHED" | "DRAFT">("all");
  const [toast, setToast] = useState<{ text: string; tone: "ok" | "error" } | null>(null);
  const [busy, setBusy] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveRef = useRef<() => void>(() => {});

  const dirty = draft !== null && JSON.stringify(draft) !== baseline;
  const current = draft?.id ? items.find((x) => x.id === draft.id) : undefined;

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

  const flash = (text: string, tone: "ok" | "error" = "ok") => {
    setToast({ text, tone });
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), tone === "error" ? 6000 : 1800);
  };

  const load = (next: Draft | null, touched = true) => {
    if (dirty && !window.confirm("You have unsaved changes. Discard them?")) return;
    setDraft(next);
    setBaseline(next ? JSON.stringify(next) : "");
    setSlugTouched(touched);
    setErrors({});
    setTab("settings");
    setOpen(null);
  };

  const patch = (p: Partial<Draft>) => setDraft((d) => (d ? { ...d, ...p } : d));
  const setFields = (fn: (fields: EditorField[]) => EditorField[]) => setDraft((d) => (d ? { ...d, fields: fn(d.fields) } : d));

  const updateField = (index: number, p: Partial<EditorField>) =>
    setFields((fields) => fields.map((f, i) => {
      if (i !== index) return f;
      let next: EditorField = { ...f, ...p };
      if (p.label !== undefined && f._auto === true) next.key = makeKey(p.label, fields, index);
      if (p.type !== undefined) {
        if (!TEXT_LIKE.includes(p.type)) next = { ...next, minLength: undefined, maxLength: undefined, pattern: undefined, patternMessage: undefined };
        if (p.type !== "number") next = { ...next, min: undefined, max: undefined };
      }
      return next;
    }));

  const addField = () => {
    if (!draft) return;
    const index = draft.fields.length;
    setFields((fields) => [...fields, { key: `field_${index + 1}`, label: "", type: "text", placeholder: "", required: false, options: [], _auto: true }]);
    setTab("fields");
    setOpen(index);
  };
  const removeField = (index: number) => {
    if (!window.confirm("Remove this field? Existing submissions keep their data.")) return;
    setFields((fields) => fields.filter((_, i) => i !== index));
    setOpen(null);
  };
  const moveField = (index: number, dir: -1 | 1) => {
    const j = index + dir;
    if (!draft || j < 0 || j >= draft.fields.length) return;
    setFields((fields) => { const next = [...fields]; [next[index], next[j]] = [next[j], next[index]]; return next; });
    setOpen(j);
  };
  const duplicateField = (index: number) => {
    setFields((fields) => {
      const copy: EditorField = { ...fields[index], options: [...fields[index].options], _auto: false };
      copy.label = `${copy.label} (copy)`;
      copy.key = makeKey(`${fields[index].key}_copy`, [...fields, copy], fields.length);
      const next = [...fields];
      next.splice(index + 1, 0, copy);
      return next;
    });
    setOpen(index + 1);
  };

  const validate = (d: Draft, target: "DRAFT" | "PUBLISHED") => {
    const e: Record<string, string> = {};
    if (!d.name.trim()) e.name = "Name is required.";
    if (!d.id) {
      if (!d.slug) e.slug = "Slug is required.";
      else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(d.slug)) e.slug = "Use lowercase letters, numbers and hyphens only.";
      else if (items.some((x) => x.slug === d.slug)) e.slug = "This slug is already in use.";
    }
    const keys = new Set<string>();
    d.fields.forEach((f, i) => {
      if (!f.label.trim()) e[`f${i}_label`] = "Label is required.";
      if (!/^[a-z][a-z0-9_]*$/.test(f.key)) e[`f${i}_key`] = "Start with a letter. Use lowercase letters, numbers and underscores.";
      else if (keys.has(f.key)) e[`f${i}_key`] = "Keys must be unique.";
      keys.add(f.key);
      if ((f.type === "select" || f.type === "radio") && f.options.length === 0) e[`f${i}_options`] = "Add at least one option.";
      if (f.minLength !== undefined && f.maxLength !== undefined && f.minLength > f.maxLength) e[`f${i}_len`] = "Minimum cannot be larger than maximum.";
      if (f.min !== undefined && f.max !== undefined && f.min > f.max) e[`f${i}_range`] = "Minimum cannot be larger than maximum.";
      if (f.pattern) { try { new RegExp(f.pattern); } catch { e[`f${i}_pattern`] = "This pattern is not valid."; } }
    });
    if (target === "PUBLISHED" && d.fields.length === 0) e.fields = "Add at least one field before publishing.";
    return e;
  };

  const save = async (status?: "DRAFT" | "PUBLISHED") => {
    if (!draft || busy) return;
    const target = status ?? draft.status;
    const found = validate(draft, target);
    setErrors(found);
    if (Object.keys(found).length) {
      if (Object.keys(found).some((k) => k.startsWith("f"))) setTab("fields");
      else setTab("settings");
      flash("Please fix the highlighted problems.", "error");
      return;
    }
    if (status === "DRAFT" && current?.usedOn?.length && !window.confirm(`This form is used on ${current.usedOn.join(", ")}. Unpublishing will hide it there. Continue?`)) return;
    setBusy(true);
    try {
      const data = await request(draft.id ? "PUT" : "POST", {
        id: draft.id, version: draft.version, name: draft.name.trim(), slug: draft.slug, status: target, fields: draft.fields.map(strip),
      });
      const row: FormRow = { ...data.form, usedOn: current?.usedOn };
      setItems((list) => (draft.id ? list.map((x) => (x.id === row.id ? row : x)) : [row, ...list]));
      const next = fromRow(row);
      setDraft(next);
      setBaseline(JSON.stringify(next));
      flash(status === "PUBLISHED" ? "Form published" : status === "DRAFT" ? "Form unpublished" : "Changes saved");
    } catch (error) {
      flash(error instanceof Error ? error.message : "Save failed", "error");
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => { saveRef.current = () => { if (dirty) void save(); }; });

  const duplicateForm = async () => {
    if (!draft?.id || busy) return;
    const source = items.find((x) => x.id === draft.id);
    if (!source) return;
    if (dirty && !window.confirm("The copy uses the last saved version. Unsaved changes are not copied. Continue?")) return;
    let slug = `${source.slug}-copy`;
    let n = 2;
    while (items.some((x) => x.slug === slug)) slug = `${source.slug}-copy-${n++}`;
    setBusy(true);
    try {
      const data = await request("POST", { name: `${source.name} (copy)`, slug, status: "DRAFT", fields: source.fields.map(toEditorField).map(strip) });
      const row: FormRow = { ...data.form, usedOn: [] };
      setItems((list) => [row, ...list]);
      const next = fromRow(row);
      setDraft(next);
      setBaseline(JSON.stringify(next));
      setTab("settings");
      flash("Copy created as a draft");
    } catch (error) {
      flash(error instanceof Error ? error.message : "Could not duplicate", "error");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!draft?.id || busy) return;
    const used = current?.usedOn?.length ? ` It is used on ${current.usedOn.join(", ")}.` : "";
    if (!window.confirm(`Delete "${draft.name}"?${used} Existing leads are kept.`)) return;
    setBusy(true);
    try {
      await request("DELETE", { id: draft.id });
      setItems((list) => list.filter((x) => x.id !== draft.id));
      setDraft(null);
      setBaseline("");
      flash("Form deleted");
    } catch (error) {
      flash(error instanceof Error ? error.message : "Delete failed", "error");
    } finally {
      setBusy(false);
    }
  };

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((x) => (filter === "all" || x.status === filter) && (!q || `${x.name} ${x.slug}`.toLowerCase().includes(q)));
  }, [items, query, filter]);

  const previewFields = useMemo(
    () => (draft ? draft.fields.filter((f) => f.key && f.label && ((f.type !== "select" && f.type !== "radio") || f.options.length > 0)).map((f) => strip(f) as PublicFormField) : []),
    [draft],
  );

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
      <aside className="rounded-2xl border border-white/10 bg-slate-900/60 lg:sticky lg:top-4">
        <div className="space-y-3 border-b border-white/10 p-4">
          <button type="button" onClick={() => load({ ...blankDraft() }, false)} className="w-full rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-400">+ New form</button>
          <input className={inputCls} placeholder="Search forms…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search forms" />
          <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-950/70 p-1 text-xs">
            {([["all", "All"], ["PUBLISHED", "Published"], ["DRAFT", "Drafts"]] as const).map(([value, text]) => (
              <button key={value} type="button" onClick={() => setFilter(value)} className={`rounded-md py-1.5 font-medium ${filter === value ? "bg-cyan-500/20 text-cyan-100" : "text-slate-400 hover:text-white"}`}>{text}</button>
            ))}
          </div>
        </div>
        <div className="max-h-[calc(100vh-18rem)] min-h-[160px] overflow-y-auto p-2">
          {visible.map((form) => {
            const active = draft?.id === form.id;
            return (
              <button key={form.id} type="button" onClick={() => load(fromRow(form))} className={`mb-1 flex w-full items-start gap-3 rounded-xl border-l-2 px-3 py-2.5 text-left transition ${active ? "border-cyan-400 bg-cyan-500/10" : "border-transparent hover:bg-white/5"}`}>
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${form.status === "PUBLISHED" ? "bg-emerald-400" : "bg-amber-400"}`} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-slate-100">{form.name}</span>
                  <span className="block truncate text-xs text-slate-500">/{form.slug} · {plural(form.fields.length, "field")}</span>
                </span>
              </button>
            );
          })}
          {visible.length === 0 ? <p className="px-4 py-10 text-center text-sm text-slate-500">No forms match.</p> : null}
        </div>
      </aside>

      {draft ? (
        <section className="min-w-0 rounded-2xl border border-white/10 bg-slate-900/60">
          <div className="sticky top-0 z-10 rounded-t-2xl border-b border-white/10 bg-slate-900/95 px-5 py-4 backdrop-blur">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-lg font-semibold text-white">{draft.name || "Untitled form"}</h2>
                  <StatusBadge status={draft.status} />
                  {dirty ? <span className="text-xs text-amber-300">● Unsaved changes</span> : null}
                </div>
                <div className="mt-0.5 truncate font-mono text-xs text-slate-500">/forms/{draft.slug || "…"}</div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {draft.id && draft.status === "PUBLISHED" ? <a href={`/forms/${draft.slug}`} target="_blank" rel="noreferrer" className={ghostBtn}>View live</a> : null}
                <button type="button" disabled={busy || !dirty} onClick={() => void save()} title="Ctrl+S" className="rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-40">{busy ? "Saving…" : "Save changes"}</button>
                {draft.status === "PUBLISHED" ? (
                  <button type="button" disabled={busy || !draft.id} onClick={() => void save("DRAFT")} className={ghostBtn}>Unpublish</button>
                ) : (
                  <button type="button" disabled={busy} onClick={() => void save("PUBLISHED")} className="rounded-lg border border-emerald-400/40 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/20 disabled:opacity-40">Publish</button>
                )}
                {draft.id ? <button type="button" disabled={busy} onClick={() => void duplicateForm()} className={ghostBtn}>Duplicate</button> : null}
                {draft.id ? <button type="button" disabled={busy} onClick={() => void remove()} className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300 hover:bg-red-500/20 disabled:opacity-40">Delete</button> : null}
              </div>
            </div>
            <div className="mt-4 flex gap-1 border-b border-white/10 text-sm" role="tablist">
              {([["settings", "Settings"], ["fields", `Fields (${draft.fields.length})`], ["preview", "Preview"]] as const).map(([value, text]) => (
                <button key={value} type="button" role="tab" aria-selected={tab === value} onClick={() => setTab(value)} className={`-mb-px border-b-2 px-4 py-2.5 font-medium transition ${tab === value ? "border-cyan-400 text-cyan-100" : "border-transparent text-slate-400 hover:text-white"}`}>{text}</button>
              ))}
            </div>
          </div>

          <div className="space-y-5 p-5">
            {tab === "settings" ? (
              <div className="grid gap-5 md:grid-cols-2">
                <Field label="Form name" error={errors.name} className="md:col-span-2">
                  <input className={inputCls} aria-label="Form name" value={draft.name} onChange={(e) => { patch({ name: e.target.value }); if (!draft.id && !slugTouched) patch({ name: e.target.value, slug: slugify(e.target.value) }); }} />
                </Field>
                <Field label="URL slug" hint={draft.id ? "locked after the first save" : "lowercase, hyphens"} error={errors.slug} className="md:col-span-2">
                  <input className={`${inputCls} font-mono`} aria-label="URL slug" value={draft.slug} disabled={Boolean(draft.id)} onChange={(e) => { setSlugTouched(true); patch({ slug: slugify(e.target.value) }); }} />
                  <p className="mt-1.5 text-xs text-cyan-200">Public link: /forms/{draft.slug || "…"}</p>
                </Field>
                {current?.usedOn?.length ? <p className="text-xs text-slate-400 md:col-span-2">Used on: {current.usedOn.join(", ")}</p> : null}
                {draft.id && draft.status === "PUBLISHED" ? (
                  <div className="md:col-span-2">
                    <button type="button" className={ghostBtn} onClick={() => void navigator.clipboard?.writeText(`${window.location.origin}/forms/${draft.slug}`).then(() => flash("Link copied"))}>Copy public link</button>
                  </div>
                ) : null}
                <p className="rounded-lg border border-white/10 bg-slate-950/50 p-3 text-xs text-slate-400 md:col-span-2">
                  Drafts are not visible to the public. Submissions arrive in Leads. Field names such as <span className="font-mono">name</span>, <span className="font-mono">email</span>, <span className="font-mono">phone</span>, <span className="font-mono">company</span> and <span className="font-mono">message</span> fill the matching Lead columns.
                </p>
              </div>
            ) : null}

            {tab === "fields" ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm text-slate-400">Rules are checked in the browser and again on the server.</p>
                  <button type="button" onClick={addField} className="rounded-lg bg-cyan-500/15 px-3 py-2 text-xs font-semibold text-cyan-100 hover:bg-cyan-500/25">+ Add field</button>
                </div>
                {errors.fields ? <p className="text-xs text-rose-300" role="alert">{errors.fields}</p> : null}

                {draft.fields.map((f, i) => {
                  const isOpen = open === i;
                  const textLike = TEXT_LIKE.includes(f.type);
                  const presetId = f.pattern === undefined ? "none" : PRESETS.find((p) => p.pattern === f.pattern)?.id ?? "custom";
                  const hasErr = Object.keys(errors).some((k) => k.startsWith(`f${i}_`));
                  return (
                    <div key={i} className={`rounded-xl border bg-slate-950/50 ${hasErr ? "border-rose-500/50" : "border-white/10"}`}>
                      <div className="flex items-center gap-3 px-4 py-3">
                        <button type="button" onClick={() => setOpen(isOpen ? null : i)} className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-expanded={isOpen}>
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-400 to-emerald-400 text-xs font-bold text-slate-950">{i + 1}</span>
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-semibold text-white">{f.label || "Untitled field"}{f.required ? <span className="text-rose-300"> *</span> : null}</span>
                            <span className="block text-xs text-slate-500">{TYPES.find(([v]) => v === f.type)?.[1] ?? f.type}{f.required ? " · required" : " · optional"}</span>
                          </span>
                        </button>
                        <div className="flex shrink-0 gap-1">
                          <button type="button" className={ghostBtn} disabled={i === 0} onClick={() => moveField(i, -1)} aria-label="Move up">↑</button>
                          <button type="button" className={ghostBtn} disabled={i === draft.fields.length - 1} onClick={() => moveField(i, 1)} aria-label="Move down">↓</button>
                          <button type="button" className={ghostBtn} onClick={() => duplicateField(i)}>Copy</button>
                          <button type="button" className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300 hover:bg-red-500/20" onClick={() => removeField(i)}>Remove</button>
                        </div>
                      </div>

                      {isOpen ? (
                        <div className="grid gap-4 border-t border-white/10 p-4 md:grid-cols-2">
                          <Field label="Label" error={errors[`f${i}_label`]}><input className={inputCls} value={f.label} onChange={(e) => updateField(i, { label: e.target.value })} /></Field>
                          <Field label="Field type">
                            <select className={inputCls} value={f.type === "phone" ? "tel" : f.type} onChange={(e) => updateField(i, { type: e.target.value as CmsFormField["type"] })}>
                              {TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                            </select>
                            {HINTS[f.type] ? <p className="mt-1.5 text-xs text-cyan-200">{HINTS[f.type]}</p> : null}
                          </Field>
                          <Field label="Placeholder"><input className={inputCls} value={f.placeholder} onChange={(e) => updateField(i, { placeholder: e.target.value })} /></Field>
                          <Field label="Help text" hint="shown under the label"><input className={inputCls} value={f.helpText ?? ""} maxLength={300} onChange={(e) => updateField(i, { helpText: e.target.value || undefined })} /></Field>
                          <label className="flex items-center gap-2 text-sm text-slate-200 md:col-span-2">
                            <input type="checkbox" checked={f.required} onChange={(e) => updateField(i, { required: e.target.checked })} /> Required
                          </label>

                          {f.type === "select" || f.type === "radio" ? (
                            <Field label="Options" hint="one per line" error={errors[`f${i}_options`]} className="md:col-span-2">
                              <textarea rows={4} className={inputCls} value={f.options.join("\n")} onChange={(e) => updateField(i, { options: e.target.value.split("\n").map((o) => o.trim()).filter(Boolean) })} />
                            </Field>
                          ) : null}

                          {textLike && f.type !== "email" ? (
                            <>
                              <NumberBox label="Minimum characters" min={0} value={f.minLength} onChange={(v) => updateField(i, { minLength: v })} placeholder="No minimum" />
                              <NumberBox label="Maximum characters" min={1} value={f.maxLength} onChange={(v) => updateField(i, { maxLength: v })} placeholder="Default limit" />
                              {errors[`f${i}_len`] ? <p className="text-xs text-rose-300 md:col-span-2">{errors[`f${i}_len`]}</p> : null}
                            </>
                          ) : null}

                          {f.type === "number" ? (
                            <>
                              <NumberBox label="Minimum value" value={f.min} onChange={(v) => updateField(i, { min: v })} placeholder="No minimum" />
                              <NumberBox label="Maximum value" value={f.max} onChange={(v) => updateField(i, { max: v })} placeholder="No maximum" />
                              {errors[`f${i}_range`] ? <p className="text-xs text-rose-300 md:col-span-2">{errors[`f${i}_range`]}</p> : null}
                            </>
                          ) : null}

                          {textLike ? (
                            <>
                              <Field label="Allowed characters / format">
                                <select className={inputCls} value={presetId} onChange={(e) => {
                                  const v = e.target.value;
                                  if (v === "none") updateField(i, { pattern: undefined, patternMessage: undefined });
                                  else if (v === "custom") updateField(i, { pattern: f.pattern ?? "" });
                                  else { const p = PRESETS.find((x) => x.id === v)!; updateField(i, { pattern: p.pattern, patternMessage: p.message }); }
                                }}>
                                  <option value="none">No extra rule</option>
                                  {PRESETS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
                                  <option value="custom">Custom pattern…</option>
                                </select>
                              </Field>
                              {presetId !== "none" ? (
                                <Field label="Error message" hint="shown when the rule fails"><input className={inputCls} value={f.patternMessage ?? ""} maxLength={200} onChange={(e) => updateField(i, { patternMessage: e.target.value || undefined })} /></Field>
                              ) : <div />}
                              {presetId === "custom" ? (
                                <Field label="Custom pattern (regular expression)" error={errors[`f${i}_pattern`]} className="md:col-span-2">
                                  <input className={`${inputCls} font-mono`} value={f.pattern ?? ""} maxLength={200} placeholder="^[A-Z]{2}[0-9]{4}$" onChange={(e) => updateField(i, { pattern: e.target.value })} />
                                </Field>
                              ) : null}
                            </>
                          ) : null}

                          <Field label="Field key" hint={f._auto === undefined ? "locked once saved" : "used in lead data"} error={errors[`f${i}_key`]} className="md:col-span-2">
                            <input className={`${inputCls} font-mono`} value={f.key} disabled={f._auto === undefined} onChange={(e) => updateField(i, { key: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""), _auto: false })} />
                          </Field>
                        </div>
                      ) : null}
                    </div>
                  );
                })}
                {draft.fields.length === 0 ? <div className="rounded-xl border border-dashed border-white/15 p-10 text-center text-sm text-slate-400">No fields yet. Click “Add field”.</div> : null}
              </div>
            ) : null}

            {tab === "preview" ? (
              <div className="mx-auto max-w-xl rounded-2xl border border-white/10 bg-slate-950/60 p-6">
                <p className="mb-4 text-xs text-amber-300">Preview only. Rules are checked, but nothing is submitted.</p>
                <h3 className="mb-5 text-xl font-bold text-white">{draft.name || "Untitled form"}</h3>
                {previewFields.length ? (
                  <DynamicForm key={previewFields.map((f) => f.key + f.type).join("|")} slug={draft.slug || "preview"} fields={previewFields} preview />
                ) : <p className="text-sm text-slate-400">Add a field with a label to see the preview.</p>}
              </div>
            ) : null}
          </div>
        </section>
      ) : (
        <section className="flex min-h-[380px] flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-slate-900/30 p-10 text-center">
          <h2 className="text-lg font-semibold text-white">Select a form to edit</h2>
          <p className="mt-1 max-w-sm text-sm text-slate-400">Pick a form from the list, or create a new one. A form is public only when it is published.</p>
        </section>
      )}

      {toast ? (
        <div role="status" className={`fixed bottom-6 right-6 z-50 max-w-sm rounded-xl border px-4 py-3 text-sm shadow-2xl ${toast.tone === "error" ? "border-red-500/40 bg-red-950/90 text-red-100" : "border-emerald-400/30 bg-slate-900/95 text-emerald-200"}`}>{toast.text}</div>
      ) : null}
    </div>
  );
}
