"use client";

import { useEffect, useMemo, useState } from "react";

import { passwordMeetsRequirements } from "@/lib/security";

type UserRow = { id: string; name: string | null; email: string; role: string; status: string; lastLoginAt: string | null; createdAt: string };
type Form = { name: string; email: string; role: string; status: string; password: string };

const ALL_ROLES = ["SUPER_ADMIN", "ADMIN", "EDITOR", "AUTHOR", "VIEWER"];
const inputCls = "w-full rounded-lg border border-white/10 bg-slate-950/70 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400/70 focus:outline-none focus:ring-2 focus:ring-cyan-400/20 disabled:opacity-50";
const ghostBtn = "rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/10 disabled:opacity-40";
const blank: Form = { name: "", email: "", role: "VIEWER", status: "ACTIVE", password: "" };
const pretty = (role: string) => role.replace("_", " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase());

function generatePassword() {
  const sets = ["ABCDEFGHJKLMNPQRSTUVWXYZ", "abcdefghijkmnopqrstuvwxyz", "23456789", "!@#$%^&*-_=+"];
  const all = sets.join("");
  const rnd = (n: number) => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };
  const chars = sets.map((s) => s[rnd(s.length)]);
  while (chars.length < 16) chars.push(all[rnd(all.length)]);
  for (let i = chars.length - 1; i > 0; i--) { const j = rnd(i + 1); [chars[i], chars[j]] = [chars[j], chars[i]]; }
  return chars.join("");
}

async function call(method: "POST" | "PATCH", body: unknown) {
  const response = await fetch("/api/cms/users", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? "Request failed");
  return data as { user: UserRow };
}

function Badge({ text, tone }: { text: string; tone: "cyan" | "green" | "amber" | "red" }) {
  const cls = { cyan: "bg-cyan-500/15 text-cyan-200", green: "bg-emerald-500/15 text-emerald-300", amber: "bg-amber-500/15 text-amber-300", red: "bg-red-500/15 text-red-300" }[tone];
  return <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${cls}`}>{text}</span>;
}
const statusTone = (s: string) => (s === "ACTIVE" ? "green" : s === "DISABLED" ? "red" : "amber");

export function UsersManager() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [me, setMe] = useState<{ id: string; role: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [sel, setSel] = useState<string | null>(null);
  const [form, setForm] = useState<Form>(blank);
  const [base, setBase] = useState("");
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("all");
  const [status, setStatus] = useState("all");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  const flash = (tone: "ok" | "error", text: string) => { setToast({ tone, text }); setTimeout(() => setToast(null), tone === "error" ? 6000 : 2500); };

  const reload = async () => {
    const r = await fetch("/api/cms/users");
    if (r.ok) setUsers(await r.json());
    setLoading(false);
  };

  useEffect(() => {
    void fetch("/api/cms/users")
      .then((r) => (r.ok ? r.json() : null))
      .then((list: UserRow[] | null) => {
        if (list) setUsers(list);
        setLoading(false);
      });
    void fetch("/api/cms/profile").then((r) => (r.ok ? r.json() : null)).then((p) => p && setMe({ id: p.id, role: p.role }));
  }, []);

  const dirty = sel !== null && JSON.stringify(form) !== base;
  const isNew = sel === "new";
  const current = users.find((u) => u.id === sel);
  const isSelf = Boolean(current && me && current.id === me.id);
  const isSuper = me?.role === "SUPER_ADMIN";
  const locked = Boolean(current && !isSuper && ["SUPER_ADMIN", "ADMIN"].includes(current.role));
  const roles = isSuper ? ALL_ROLES : ALL_ROLES.slice(2);

  const open = (row: UserRow | "new") => {
    if (dirty && !window.confirm("Discard unsaved changes?")) return;
    const next: Form = row === "new" ? blank : { name: row.name ?? "", email: row.email, role: row.role, status: row.status, password: "" };
    setSel(row === "new" ? "new" : row.id);
    setForm(next);
    setBase(JSON.stringify(next));
  };

  const save = async () => {
    if (busy || !sel) return;
    if (form.password && !passwordMeetsRequirements(form.password)) { flash("error", "Password needs 12+ characters with upper case, lower case, a number and a symbol."); return; }
    if (isNew && !form.password) { flash("error", "Set a password for the new user."); return; }
    setBusy(true);
    try {
      let saved: UserRow;
      if (isNew) {
        saved = (await call("POST", { name: form.name, email: form.email, role: form.role, password: form.password })).user;
      } else if (current) {
        const body: Record<string, unknown> = { id: current.id };
        if (form.name !== (current.name ?? "")) body.name = form.name;
        if (form.email !== current.email) body.email = form.email;
        if (form.role !== current.role) body.role = form.role;
        if (form.status !== current.status) body.status = form.status;
        if (form.password) body.newPassword = form.password;
        saved = (await call("PATCH", body)).user;
      } else return;
      await reload();
      const next: Form = { name: saved.name ?? "", email: saved.email, role: saved.role, status: saved.status, password: "" };
      setSel(saved.id); setForm(next); setBase(JSON.stringify(next));
      flash("ok", isNew ? "User created" : "Changes saved");
    } catch (error) {
      flash("error", error instanceof Error ? error.message : "Save failed");
    } finally {
      setBusy(false);
    }
  };

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => (role === "all" || u.role === role) && (status === "all" || u.status === status) && (!q || `${u.name ?? ""} ${u.email}`.toLowerCase().includes(q)));
  }, [users, query, role, status]);

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
      <aside className="rounded-2xl border border-white/10 bg-slate-900/60">
        <div className="space-y-3 border-b border-white/10 p-4">
          <button type="button" onClick={() => open("new")} className="w-full rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-400">+ New user</button>
          <input className={inputCls} placeholder="Search name or email…" aria-label="Search users" value={query} onChange={(e) => setQuery(e.target.value)} />
          <div className="grid grid-cols-2 gap-2">
            <select className={inputCls} aria-label="Filter by role" value={role} onChange={(e) => setRole(e.target.value)}><option value="all">All roles</option>{ALL_ROLES.map((r) => <option key={r} value={r}>{pretty(r)}</option>)}</select>
            <select className={inputCls} aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}><option value="all">All statuses</option><option value="ACTIVE">Active</option><option value="DISABLED">Disabled</option><option value="LOCKED">Locked</option></select>
          </div>
          <p className="text-xs text-slate-500">{users.length} {users.length === 1 ? "user" : "users"}</p>
        </div>
        <div className="max-h-[calc(100vh-24rem)] min-h-[140px] overflow-y-auto p-2">
          {loading ? <p className="p-6 text-center text-sm text-slate-500">Loading…</p> : null}
          {visible.map((u) => (
            <button key={u.id} type="button" onClick={() => open(u)} className={`mb-1 w-full rounded-xl border-l-2 px-3 py-2.5 text-left ${sel === u.id ? "border-cyan-400 bg-cyan-500/10" : "border-transparent hover:bg-white/5"}`}>
              <div className="truncate text-sm font-medium text-slate-100">{u.name || u.email}</div>
              <div className="truncate text-xs text-slate-500">{u.email}</div>
              <div className="mt-1.5 flex gap-1.5"><Badge text={pretty(u.role)} tone="cyan" /><Badge text={pretty(u.status)} tone={statusTone(u.status)} /></div>
            </button>
          ))}
          {!loading && visible.length === 0 ? <p className="p-6 text-center text-sm text-slate-500">No users match.</p> : null}
        </div>
      </aside>

      {sel ? (
        <section className="rounded-2xl border border-white/10 bg-slate-900/60 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-white">{isNew ? "New user" : current?.name || current?.email}</h2>
              {current ? <p className="mt-0.5 text-xs text-slate-500">Last login: {current.lastLoginAt ? new Date(current.lastLoginAt).toLocaleString() : "never"} · Created {new Date(current.createdAt).toLocaleDateString()}</p> : null}
            </div>
            <button type="button" onClick={() => void save()} disabled={busy || locked || (!isNew && !dirty)} className="rounded-lg bg-cyan-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-40">{busy ? "Saving…" : isNew ? "Create user" : "Save changes"}</button>
          </div>

          {isSelf ? <p className="mt-4 rounded-lg border border-white/10 bg-slate-950/50 p-3 text-xs text-slate-400">This is your account. Role and status are locked, and your password is changed from the Profile page.</p> : null}
          {locked ? <p className="mt-4 rounded-lg border border-amber-500/30 bg-amber-950/30 p-3 text-xs text-amber-200">Only a super admin can change this account.</p> : null}

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <label className="block"><span className="mb-1.5 block text-xs font-medium text-slate-300">Name</span><input className={inputCls} value={form.name} maxLength={80} disabled={locked} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
            <label className="block"><span className="mb-1.5 block text-xs font-medium text-slate-300">Email</span><input type="email" className={inputCls} value={form.email} disabled={locked} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
            <label className="block"><span className="mb-1.5 block text-xs font-medium text-slate-300">Role</span>
              <select className={inputCls} value={form.role} disabled={locked || isSelf} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                {!roles.includes(form.role) ? <option value={form.role}>{pretty(form.role)}</option> : null}
                {roles.map((r) => <option key={r} value={r}>{pretty(r)}</option>)}
              </select>
            </label>
            {!isNew ? (
              <label className="block"><span className="mb-1.5 block text-xs font-medium text-slate-300">Status</span>
                <select className={inputCls} value={form.status} disabled={locked || isSelf} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  <option value="ACTIVE">Active</option><option value="DISABLED">Disabled (cannot sign in)</option>
                  {form.status === "LOCKED" ? <option value="LOCKED" disabled>Locked (choose Active to unlock)</option> : null}
                </select>
              </label>
            ) : null}
            {!isSelf ? (
              <div className="md:col-span-2">
                <span className="mb-1.5 block text-xs font-medium text-slate-300">{isNew ? "Password" : "Set a new password (optional)"}</span>
                <div className="flex gap-2">
                  <input className={`${inputCls} font-mono`} value={form.password} disabled={locked} autoComplete="off" placeholder="12+ characters, upper, lower, number, symbol" onChange={(e) => setForm({ ...form, password: e.target.value })} />
                  <button type="button" className={ghostBtn} disabled={locked} onClick={() => setForm({ ...form, password: generatePassword() })}>Generate</button>
                  <button type="button" className={ghostBtn} disabled={!form.password} onClick={() => void navigator.clipboard?.writeText(form.password).then(() => flash("ok", "Password copied"))}>Copy</button>
                </div>
                <p className="mt-1.5 text-xs text-slate-500">Shown so you can pass it on. It is not stored in readable form and can&apos;t be viewed again.</p>
              </div>
            ) : null}
          </div>
        </section>
      ) : (
        <section className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-slate-900/30 p-10 text-center">
          <h2 className="text-lg font-semibold text-white">Select a user</h2>
          <p className="mt-1 max-w-sm text-sm text-slate-400">Pick someone from the list to edit their role, status or password, or create a new user.</p>
        </section>
      )}

      {toast ? <div role="status" className={`fixed bottom-6 right-6 z-50 max-w-sm rounded-xl border px-4 py-3 text-sm shadow-2xl ${toast.tone === "error" ? "border-red-500/40 bg-red-950/90 text-red-100" : "border-emerald-400/30 bg-slate-900/95 text-emerald-200"}`}>{toast.text}</div> : null}
    </div>
  );
}
