"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

import { isProtectedSettingKey, knownSettingKeys, publishingModes, validateSettingValue } from "@/features/cms/settings-schema";

type Row = { id: string; key: string; slug: string; value: string; status: string; version: number };
type Values = Record<string, string>;
type Meta = Record<string, { id: string; version: number }>;

const KNOWN = knownSettingKeys as readonly string[];
const CUSTOM_KEY_RE = /^[A-Za-z][A-Za-z0-9_.-]{0,63}$/;
const TIMEZONES = [
  "UTC", "Asia/Kolkata", "Asia/Dubai", "Asia/Singapore", "Asia/Tokyo", "Asia/Shanghai", "Asia/Karachi", "Asia/Dhaka",
  "Europe/London", "Europe/Dublin", "Europe/Paris", "Europe/Berlin", "Europe/Madrid", "Europe/Rome", "Europe/Moscow",
  "Africa/Cairo", "Africa/Lagos", "Africa/Johannesburg",
  "America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles", "America/Toronto", "America/Sao_Paulo", "America/Mexico_City",
  "Australia/Sydney", "Australia/Perth", "Pacific/Auckland",
];

const inputCls = "w-full rounded-lg border border-white/10 bg-slate-950/70 px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400/70 focus:outline-none focus:ring-2 focus:ring-cyan-400/20 disabled:opacity-50";
const ghostBtn = "rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40";

function omit<T>(obj: Record<string, T>, key: string): Record<string, T> {
  const copy = { ...obj };
  delete copy[key];
  return copy;
}

function Section({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-white/10 bg-slate-900/60 p-6">
      <h2 className="text-base font-semibold text-white">{title}</h2>
      <p className="mt-1 text-xs text-slate-400">{description}</p>
      <div className="mt-5">{children}</div>
    </section>
  );
}

export function SettingsManager({ settings, canEdit }: { settings: Row[]; canEdit: boolean }) {
  const protectedRows = settings.filter((row) => isProtectedSettingKey(row.key));
  const [saved, setSaved] = useState<Values>(() => Object.fromEntries(settings.filter((r) => !isProtectedSettingKey(r.key)).map((r) => [r.key, r.value])));
  const [values, setValues] = useState<Values>(() => Object.fromEntries(settings.filter((r) => !isProtectedSettingKey(r.key)).map((r) => [r.key, r.value])));
  const [meta, setMeta] = useState<Meta>(() => Object.fromEntries(settings.filter((r) => !isProtectedSettingKey(r.key)).map((r) => [r.key, { id: r.id, version: r.version }])));
  const [adding, setAdding] = useState({ key: "", value: "" });
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  const get = (key: string) => values[key] ?? "";
  const set = (key: string, value: string) => setValues((prev) => ({ ...prev, [key]: value }));
  const flash = (tone: "ok" | "error", text: string) => {
    setToast({ tone, text });
    setTimeout(() => setToast(null), tone === "error" ? 7000 : 2500);
  };

  const changed = Object.keys(values).filter((key) => values[key] !== saved[key]);
  const errors: Record<string, string> = {};
  for (const key of Object.keys(values)) {
    const message = validateSettingValue(key, values[key] ?? "");
    if (message) errors[key] = message;
  }
  const blocking = changed.filter((key) => errors[key]);
  const dirty = changed.length > 0;
  const customKeys = Object.keys(values).filter((key) => !KNOWN.includes(key)).sort();

  const save = async () => {
    if (!canEdit || busy || !dirty) return;
    if (blocking.length > 0) {
      flash("error", errors[blocking[0]] ?? "Fix the highlighted fields first.");
      return;
    }
    const risky: string[] = [];
    if (changed.includes("cmsApiEnabled") && get("cmsApiEnabled") === "false") risky.push("turn off the CMS API");
    if (changed.includes("publishingMode")) risky.push(`change the publishing mode to ${get("publishingMode")}`);
    if (risky.length > 0 && !window.confirm(`You are about to ${risky.join(" and ")}. This affects the whole site. Continue?`)) return;

    setBusy(true);
    try {
      const payload = changed.map((key) => ({ key, value: get(key), status: "PUBLISHED", ...(meta[key] ? { id: meta[key].id, version: meta[key].version } : {}) }));
      const response = await fetch("/api/cms/settings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ settings: payload }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message ?? "Save failed");

      const returned = (data.settings ?? []) as Row[];
      setSaved((prev) => ({ ...prev, ...Object.fromEntries(returned.map((r) => [r.key, r.value])) }));
      setValues((prev) => ({ ...prev, ...Object.fromEntries(returned.map((r) => [r.key, r.value])) }));
      setMeta((prev) => ({ ...prev, ...Object.fromEntries(returned.map((r) => [r.key, { id: r.id, version: r.version }])) }));
      flash("ok", "Settings saved");
    } catch (error) {
      flash("error", error instanceof Error ? error.message : "Save failed");
    } finally {
      setBusy(false);
    }
  };

  const saveRef = useRef<() => void>(() => undefined);
  useEffect(() => {
    saveRef.current = () => void save();
  });

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        saveRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!dirty) return;
    const onUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onUnload);
    return () => window.removeEventListener("beforeunload", onUnload);
  }, [dirty]);

  const addCustom = () => {
    const key = adding.key.trim();
    if (!CUSTOM_KEY_RE.test(key)) return flash("error", "Key must start with a letter and use letters, numbers, dot, dash or underscore (max 64).");
    if (key in values || isProtectedSettingKey(key)) return flash("error", "That key already exists.");
    const message = validateSettingValue(key, adding.value);
    if (message) return flash("error", message);
    set(key, adding.value.trim());
    setAdding({ key: "", value: "" });
  };

  const removeCustom = async (key: string) => {
    const known = meta[key];
    if (!known) {
      setValues((prev) => omit(prev, key));
      return;
    }
    if (!window.confirm(`Delete the setting ${key}? This cannot be undone from this screen.`)) return;
    setBusy(true);
    try {
      const response = await fetch("/api/cms/settings", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: known.id }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message ?? "Delete failed");
      setValues((prev) => omit(prev, key));
      setSaved((prev) => omit(prev, key));
      setMeta((prev) => Object.fromEntries(Object.entries(prev).filter(([k]) => k !== key)));
      flash("ok", "Setting deleted");
    } catch (error) {
      flash("error", error instanceof Error ? error.message : "Delete failed");
    } finally {
      setBusy(false);
    }
  };

  const field = (key: string, label: string, hint: string, extra: { type?: string; placeholder?: string; list?: string } = {}) => (
    <label className="block" key={key}>
      <span className="mb-1.5 flex items-center gap-2 text-xs font-medium text-slate-300">
        {label}
        {changed.includes(key) ? <span className="text-amber-300">● modified</span> : null}
      </span>
      <input className={`${inputCls} ${errors[key] ? "border-rose-500/60" : ""}`} type={extra.type ?? "text"} list={extra.list} placeholder={extra.placeholder} disabled={!canEdit} value={get(key)} onChange={(e) => set(key, e.target.value)} />
      {errors[key] ? <span className="mt-1 block text-xs text-rose-300">{errors[key]}</span> : <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  );

  const toggle = (key: string, title: string, text: string) => {
    const on = get(key) === "true";
    return (
      <div key={key} className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-slate-950/50 px-4 py-3">
        <div>
          <div className="text-sm font-medium text-white">
            {title}
            {changed.includes(key) ? <span className="ml-2 text-xs text-amber-300">● modified</span> : null}
          </div>
          <div className="text-xs text-slate-400">{text}</div>
        </div>
        <button type="button" role="switch" aria-checked={on} aria-label={title} disabled={!canEdit} onClick={() => set(key, on ? "false" : "true")} className={`relative h-6 w-11 shrink-0 rounded-full transition disabled:opacity-50 ${on ? "bg-cyan-500" : "bg-slate-700"}`}>
          <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${on ? "left-[22px]" : "left-0.5"}`} />
        </button>
      </div>
    );
  };

  const logo = get("logoUrl").trim();
  const logoOk = /^(\/|https?:\/\/)/.test(logo) && !errors.logoUrl;
  const modes: string[] = [...publishingModes];
  if (get("publishingMode") && !modes.includes(get("publishingMode"))) modes.push(get("publishingMode"));

  return (
    <div className="space-y-6">
      {canEdit ? (
        <div className="sticky top-4 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-slate-900/90 px-5 py-3 backdrop-blur">
          <p className="text-sm text-slate-300">{dirty ? `${changed.length} unsaved ${changed.length === 1 ? "change" : "changes"}` : "All changes saved"} <span className="ml-2 text-xs text-slate-500">Ctrl+S to save</span></p>
          <div className="flex gap-2">
            <button type="button" className={ghostBtn} disabled={!dirty || busy} onClick={() => setValues({ ...saved })}>Reset</button>
            <button type="button" onClick={() => void save()} disabled={!dirty || busy || blocking.length > 0} className="rounded-lg bg-cyan-500 px-5 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-40">{busy ? "Saving…" : "Save changes"}</button>
          </div>
        </div>
      ) : (
        <p className="rounded-2xl border border-amber-500/30 bg-amber-950/30 px-5 py-3 text-sm text-amber-200">Only a super administrator can change settings. You can view them here.</p>
      )}

      <Section title="General" description="Name and time zone used across the site.">
        <div className="grid gap-4 md:grid-cols-2">
          {field("siteName", "Site name", "Shown in the header, footer and browser title.")}
          {field("timezone", "Time zone", "Any IANA zone, for example Asia/Kolkata. Pick from the list or type one.", { list: "tz-list" })}
        </div>
        <datalist id="tz-list">{TIMEZONES.map((zone) => <option key={zone} value={zone} />)}</datalist>
      </Section>

      <Section title="Branding" description="Logo shown in the header and footer.">
        <div className="grid items-start gap-4 md:grid-cols-[minmax(0,1fr)_200px]">
          {field("logoUrl", "Logo URL", "A path such as /logo/phause-logo.png or a full https:// address.")}
          <div>
            <span className="mb-1.5 block text-xs font-medium text-slate-300">Preview</span>
            <div role="img" aria-label="Logo preview" className="flex h-24 items-center justify-center rounded-lg border border-white/10 bg-slate-950/70 bg-contain bg-center bg-no-repeat" style={logoOk ? { backgroundImage: `url(${JSON.stringify(logo)})`, backgroundOrigin: "content-box", padding: 12 } : undefined}>
              {logoOk ? null : <span className="text-xs text-slate-500">No preview</span>}
            </div>
          </div>
        </div>
      </Section>

      <Section title="Contact" description="Support details shown in the site footer. Leave the phone empty to hide it.">
        <div className="grid gap-4 md:grid-cols-2">
          {field("supportEmail", "Support email", "Shown in the footer.", { type: "email", placeholder: "hello@example.com" })}
          {field("supportPhone", "Support phone", "Digits, spaces, + ( ) and - only.", { placeholder: "+91 98765 43210" })}
        </div>
      </Section>

      <Section title="Publishing" description="How new content moves to the live site.">
        <label className="block max-w-sm">
          <span className="mb-1.5 flex items-center gap-2 text-xs font-medium text-slate-300">Publishing mode{changed.includes("publishingMode") ? <span className="text-amber-300">● modified</span> : null}</span>
          <select className={inputCls} disabled={!canEdit} value={get("publishingMode")} onChange={(e) => set("publishingMode", e.target.value)}>
            {modes.map((mode) => <option key={mode} value={mode}>{mode}</option>)}
          </select>
          {errors.publishingMode ? <span className="mt-1 block text-xs text-rose-300">{errors.publishingMode}</span> : null}
        </label>
      </Section>

      <Section title="Features" description="Switch parts of the platform on or off. Changes ask for confirmation when risky.">
        <div className="space-y-3">
          {toggle("cmsApiEnabled", "CMS API", "Lets the site and tools read and write content through the API.")}
          {toggle("mediaPipelineEnabled", "Media pipeline", "Processes uploaded images and files.")}
          {toggle("seoSyncEnabled", "SEO sync", "Keeps SEO fields in step with page content.")}
        </div>
      </Section>

      <Section title="Custom settings" description="Extra key and value pairs for your own use. Do not store passwords, tokens or secrets here.">
        <div className="space-y-3">
          {customKeys.length === 0 ? <p className="text-sm text-slate-500">No custom settings yet.</p> : null}
          {customKeys.map((key) => (
            <div key={key} className="grid items-start gap-2 md:grid-cols-[220px_minmax(0,1fr)_auto]">
              <div className="truncate rounded-lg border border-white/10 bg-slate-950/50 px-3 py-2.5 font-mono text-xs text-slate-300">{key}{meta[key] ? "" : " (new, unsaved)"}</div>
              <div>
                <input className={`${inputCls} ${errors[key] ? "border-rose-500/60" : ""}`} aria-label={`Value for ${key}`} disabled={!canEdit} value={get(key)} onChange={(e) => set(key, e.target.value)} />
                {errors[key] ? <span className="mt-1 block text-xs text-rose-300">{errors[key]}</span> : null}
              </div>
              <button type="button" className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-200 hover:bg-red-500/20 disabled:opacity-40" disabled={!canEdit || busy} onClick={() => void removeCustom(key)}>{meta[key] ? "Delete" : "Remove"}</button>
            </div>
          ))}
          {canEdit ? (
            <div className="grid gap-2 border-t border-white/10 pt-4 md:grid-cols-[220px_minmax(0,1fr)_auto]">
              <input className={inputCls} aria-label="New setting key" placeholder="newSettingKey" value={adding.key} onChange={(e) => setAdding({ ...adding, key: e.target.value })} />
              <input className={inputCls} aria-label="New setting value" placeholder="Value" value={adding.value} onChange={(e) => setAdding({ ...adding, value: e.target.value })} />
              <button type="button" className={ghostBtn} onClick={addCustom}>Add</button>
            </div>
          ) : null}
        </div>
      </Section>

      {protectedRows.length > 0 ? (
        <details className="rounded-2xl border border-white/10 bg-slate-900/40 p-6">
          <summary className="cursor-pointer text-sm font-semibold text-slate-200">System records ({protectedRows.length}) · read-only</summary>
          <p className="mt-2 text-xs text-slate-500">Used internally by seeding and content packs. They cannot be edited or deleted here.</p>
          <div className="mt-4 space-y-2">
            {protectedRows.map((row) => (
              <div key={row.id} className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-slate-950/50 px-4 py-2.5 text-xs">
                <span className="font-mono text-slate-200">{row.key}</span>
                <span className="min-w-0 flex-1 truncate text-slate-500">{row.value.slice(0, 80)}</span>
                <span className="shrink-0 text-slate-500">{row.status} · v{row.version}</span>
              </div>
            ))}
          </div>
        </details>
      ) : null}

      {toast ? <div role="status" className={`fixed bottom-6 right-6 z-50 max-w-sm rounded-xl border px-4 py-3 text-sm shadow-2xl ${toast.tone === "error" ? "border-red-500/40 bg-red-950/90 text-red-100" : "border-emerald-400/30 bg-slate-900/95 text-emerald-200"}`}>{toast.text}</div> : null}
    </div>
  );
}
