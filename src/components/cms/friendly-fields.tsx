"use client";

import { useEffect, useState } from "react";

const LABELS: Record<string, string> = {
  closingNote: "Closing note",
  ctaPrimary: "Primary button text",
  ctaPrimaryHref: "Primary button link",
  ctaSecondary: "Secondary button text",
  ctaSecondaryHref: "Secondary button link",
  slug: "Page address",
  href: "Link",
  desc: "Short description",
  description: "Short description",
  imageUrl: "Image",
  articles: "Articles",
  faq: "Questions and answers",
  heading: "Section heading",
  steps: "Steps",
  sections: "Sections",
  status: "Status",
  bodyProvided: "Article text has been written",
};

const HINTS: Record<string, string> = {
  closingNote: "Shown at the bottom of the page.",
  slug: "The last part of the web address. Filled in from the title.",
  articles: "Each card is one article shown on this page.",
  steps: "Type one step per line.",
  icon: "Small picture shown beside the text.",
};

const ALWAYS_SHOWN = new Set(["title", "name", "label", "heading", "steps"]);

export function humanLabel(key: string): string {
  if (LABELS[key]) return LABELS[key];
  const words = key.replace(/[_-]+/g, " ").replace(/([a-z0-9])([A-Z])/g, "$1 $2").trim().toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

const isHidden = (key: string) => key === "id" || key.startsWith("_");
const isEmpty = (v: unknown) => v === "" || v === null || v === undefined || (Array.isArray(v) && v.length === 0);
const slugify = (t: string) => t.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const inputCls = "mt-1 w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-sm text-white";

function Hint({ name }: { name: string }) {
  return HINTS[name] ? <span className="mt-0.5 block text-xs text-slate-500">{HINTS[name]}</span> : null;
}

function AdvancedJson({ value, onChange }: { value: unknown; onChange: (v: unknown) => void }) {
  const [text, setText] = useState(JSON.stringify(value, null, 2));
  const [bad, setBad] = useState(false);
  return (
    <div>
      <textarea
        rows={5}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          try { onChange(JSON.parse(e.target.value)); setBad(false); } catch { setBad(true); }
        }}
        className={`${inputCls} font-mono text-xs ${bad ? "border-red-500" : ""}`}
      />
      {bad ? <p className="mt-1 text-xs text-red-300">This isn&apos;t complete yet. Check commas and quotes. Your last good version is kept until it is fixed.</p> : null}
    </div>
  );
}

function ObjectCards({ name, list, onChange }: { name: string; list: Record<string, unknown>[]; onChange: (next: Record<string, unknown>[]) => void }) {
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= list.length) return;
    const next = [...list];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  const add = () => {
    const blank: Record<string, unknown> = {};
    Object.keys(list[0] ?? { title: "" }).forEach((k) => {
      const v = list[0]?.[k];
      blank[k] = k === "id" ? `${name}-${Date.now()}` : typeof v === "boolean" ? false : Array.isArray(v) ? [] : "";
    });
    onChange([...list, blank]);
  };
  return (
    <div className="rounded-2xl border border-cyan-500/20 p-4">
      <div className="mb-3 flex items-center justify-between">
        <b className="text-white">{humanLabel(name)}</b>
        <button type="button" onClick={add} className="rounded border border-cyan-400/40 px-3 py-1 text-sm text-cyan-200">Add</button>
      </div>
      <Hint name={name} />
      <div className="mt-3 space-y-3">
        {list.map((entry, i) => (
          <div key={String(entry.id ?? i)} className="rounded-xl border border-white/10 p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-white">{String(entry.title || entry.name || entry.label || entry.heading || `Item ${i + 1}`)}</span>
              <span className="flex gap-2">
                <button type="button" aria-label="Move up" onClick={() => move(i, -1)} className="rounded border border-white/10 px-2 text-white">↑</button>
                <button type="button" aria-label="Move down" onClick={() => move(i, 1)} className="rounded border border-white/10 px-2 text-white">↓</button>
                <button type="button" onClick={() => { if (window.confirm("Remove this item? You can still cancel by not saving.")) onChange(list.filter((_, x) => x !== i)); }} className="rounded border border-red-500/40 px-2 text-red-200">Remove</button>
              </span>
            </div>
            <FriendlyItemFields
              item={entry}
              onChange={(patch) => {
                const merged = { ...entry, ...patch };
                if ("title" in patch && "slug" in entry && (!entry.slug || entry.slug === slugify(String(entry.title ?? "")))) merged.slug = slugify(String(patch.title ?? ""));
                onChange(list.map((x, idx) => (idx === i ? merged : x)));
              }}
            />
          </div>
        ))}
        {list.length === 0 ? <p className="text-sm text-slate-400">Nothing here yet. Click Add.</p> : null}
      </div>
    </div>
  );
}

export function FriendlyField({ name, value, onChange, wide }: { name: string; value: unknown; onChange: (v: unknown) => void; wide?: boolean }) {
  const span = wide ? "md:col-span-2" : "";
  if (isHidden(name)) return null;
  if (typeof value === "boolean") {
    return <label className={`flex items-center gap-2 text-sm text-slate-300 ${span}`}><input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} />{humanLabel(name)}</label>;
  }
  if (Array.isArray(value) && value.every((v) => v && typeof v === "object" && !Array.isArray(v)) && (value.length > 0 || name === "articles" || name === "items")) {
    return <div className={span || "md:col-span-2"}><ObjectCards name={name} list={value as Record<string, unknown>[]} onChange={onChange} /></div>;
  }
  if (Array.isArray(value) && value.every((v) => typeof v === "string")) {
    return (
      <label className={`text-sm text-slate-300 ${span}`}>{humanLabel(name)}<Hint name={name} />
        <textarea rows={3} value={(value as string[]).join("\n")} onChange={(e) => onChange(e.target.value.split("\n"))} className={inputCls} />
        <span className="text-xs text-slate-500">One per line.</span>
      </label>
    );
  }
  if (value && typeof value === "object") {
    return (
      <details className={`text-sm text-slate-300 ${span}`}>
        <summary className="cursor-pointer">{humanLabel(name)} (advanced)</summary>
        <AdvancedJson value={value} onChange={onChange} />
      </details>
    );
  }
  if (name === "status" && (value === "PUBLISHED" || value === "DRAFT")) {
    return (
      <label className={`text-sm text-slate-300 ${span}`}>{humanLabel(name)}
        <select value={String(value)} onChange={(e) => onChange(e.target.value)} className={inputCls}>
          <option value="PUBLISHED">Published (visible on the site)</option>
          <option value="DRAFT">Draft (hidden for now)</option>
        </select>
      </label>
    );
  }
  const text = value === null || value === undefined ? "" : String(value);
  const long = text.length > 80 || text.includes("\n");
  return (
    <label className={`text-sm text-slate-300 ${span}`}>{humanLabel(name)}<Hint name={name} />
      {long
        ? <textarea rows={4} value={text} onChange={(e) => onChange(e.target.value)} className={inputCls} />
        : <input value={text} type={typeof value === "number" ? "number" : "text"} onChange={(e) => onChange(typeof value === "number" ? Number(e.target.value) : e.target.value)} className={inputCls} />}
    </label>
  );
}

export function FriendlyItemFields({ item, onChange }: { item: Record<string, unknown>; onChange: (patch: Record<string, unknown>) => void }) {
  const entries = Object.entries(item).filter(([k]) => !isHidden(k) && k !== "customFields");
  const main = entries.filter(([k, v]) => ALWAYS_SHOWN.has(k) || !isEmpty(v));
  const extra = entries.filter(([k, v]) => !ALWAYS_SHOWN.has(k) && isEmpty(v));
  return (
    <div className="space-y-3">
      <div className="grid gap-3 md:grid-cols-2">
        {main.map(([k, v]) => <FriendlyField key={k} name={k} value={v} onChange={(next) => onChange({ [k]: next })} />)}
      </div>
      <details className="text-sm text-slate-400">
        <summary className="cursor-pointer">More options</summary>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {extra.map(([k, v]) => <FriendlyField key={k} name={k} value={v} onChange={(next) => onChange({ [k]: next })} />)}
        </div>
        <div className="mt-4">
          <p className="mb-2 font-semibold text-white">Add your own fields</p>
          <CustomFieldsEditor value={item.customFields} onChange={(customFields) => onChange({ customFields })} />
        </div>
      </details>
    </div>
  );
}

type CustomField = { label: string; value: string; show?: string; where?: string };

export function CustomFieldsEditor({ value, onChange, placement = false }: { value: unknown; onChange: (next: CustomField[]) => void; placement?: boolean }) {
  const fields = Array.isArray(value) ? (value as CustomField[]) : [];
  // Fields being named or renamed. Everything else looks like a normal CMS field.
  const [editing, setEditing] = useState<number[]>([]);
  useEffect(() => {
    const done = () => setEditing([]);
    window.addEventListener("cms-saved", done);
    return () => window.removeEventListener("cms-saved", done);
  }, []);
  const edit = (at: number, patch: Partial<CustomField>) => onChange(fields.map((field, i) => (i === at ? { ...field, ...patch } : field)));
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {fields.map((field, at) => {
        const naming = editing.includes(at) || !field.label;
        const long = field.value.length > 70 || field.value.includes("\n");
        return (
          <div key={at} className={long ? "md:col-span-2" : ""}>
            {naming ? (
              <input aria-label="Field name" placeholder="Field name, e.g. Duration" value={field.label} onFocus={() => setEditing((current) => (current.includes(at) ? current : [...current, at]))} onChange={(event) => edit(at, { label: event.target.value })} className={inputCls} />
            ) : (
              <span className="text-sm text-slate-300">{field.label}</span>
            )}
            {long ? (
              <textarea aria-label={field.label || "Field value"} rows={3} value={field.value} onChange={(event) => edit(at, { value: event.target.value })} className={inputCls} />
            ) : (
              <input aria-label={field.label || "Field value"} placeholder="Value" value={field.value} onChange={(event) => edit(at, { value: event.target.value })} className={inputCls} />
            )}
            {placement ? (
              <div className="mt-2 grid grid-cols-2 gap-2">
                <label className="text-xs text-slate-400">Show as
                  <select value={field.show ?? "bullet"} onChange={(event) => edit(at, { show: event.target.value })} className={inputCls}>
                    <option value="bullet">Bullet point</option>
                    <option value="card">Card</option>
                    <option value="text">Paragraph</option>
                    <option value="stat">Small stat</option>
                  </select>
                </label>
                <label className="text-xs text-slate-400">Where
                  <select value={field.where ?? "bottom"} onChange={(event) => edit(at, { where: event.target.value })} className={inputCls}>
                    <option value="bottom">End of the section</option>
                    <option value="top">Under the heading</option>
                  </select>
                </label>
              </div>
            ) : null}
          </div>
        );
      })}
      <div className="md:col-span-2">
        <button type="button" onClick={() => { setEditing((current) => [...current, fields.length]); onChange([...fields, { label: "", value: "" }]); }} className="rounded border border-cyan-400/40 px-3 py-1 text-sm text-cyan-200">+ Add field</button>
      </div>
    </div>
  );
}
