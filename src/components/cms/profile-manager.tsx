"use client";

import { useEffect, useState } from "react";

import { passwordStrength } from "@/lib/security";

type Profile = { id: string; name: string | null; email: string; role: string; status: string; lastLoginAt: string | null; createdAt: string };
type Msg = { tone: "ok" | "error"; text: string } | null;

const inputCls = "w-full rounded-lg border border-white/10 bg-slate-950/70 px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400/70 focus:outline-none focus:ring-2 focus:ring-cyan-400/20";
const RULES: Array<[string, (p: string) => boolean]> = [
  ["At least 12 characters", (p) => p.length >= 12],
  ["An upper case letter", (p) => /[A-Z]/.test(p)],
  ["A lower case letter", (p) => /[a-z]/.test(p)],
  ["A number", (p) => /\d/.test(p)],
  ["A symbol", (p) => /[^A-Za-z0-9]/.test(p)],
];

async function send(body: Record<string, unknown>) {
  const response = await fetch("/api/cms/profile", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? "Request failed");
  return data as { user: Profile; signInAgain?: boolean };
}

function Banner({ msg }: { msg: Msg }) {
  if (!msg) return null;
  return <div role={msg.tone === "error" ? "alert" : "status"} className={`rounded-lg border px-3 py-2 text-sm ${msg.tone === "error" ? "border-red-500/40 bg-red-950/50 text-red-200" : "border-emerald-500/40 bg-emerald-950/40 text-emerald-200"}`}>{msg.text}</div>;
}

function Label({ text, children }: { text: string; children: React.ReactNode }) {
  return <label className="block"><span className="mb-1.5 block text-xs font-medium text-slate-300">{text}</span>{children}</label>;
}

export function ProfileManager() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [tab, setTab] = useState<"details" | "security">("details");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [detailsPw, setDetailsPw] = useState("");
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void fetch("/api/cms/profile").then((r) => (r.ok ? r.json() : null)).then((p: Profile | null) => {
      if (!p) return;
      setProfile(p);
      setName(p.name ?? "");
      setEmail(p.email);
    });
  }, []);

  const emailChanged = profile ? email.trim().toLowerCase() !== profile.email : false;
  const nameChanged = profile ? name.trim() !== (profile.name ?? "") : false;
  const strength = next ? passwordStrength(next) : null;
  const allRules = RULES.every(([, test]) => test(next));

  const run = async (body: Record<string, unknown>, done: (r: Awaited<ReturnType<typeof send>>) => void) => {
    setBusy(true);
    setMsg(null);
    try {
      done(await send(body));
    } catch (error) {
      setMsg({ tone: "error", text: error instanceof Error ? error.message : "Request failed" });
    } finally {
      setBusy(false);
    }
  };

  const saveDetails = (event: React.FormEvent) => {
    event.preventDefault();
    void run({ name, email, currentPassword: detailsPw }, (r) => {
      setProfile(r.user);
      setDetailsPw("");
      setMsg({ tone: "ok", text: r.signInAgain ? "Saved. Your email changed, so please sign out and sign in again with the new address." : "Profile saved." });
    });
  };

  const savePassword = (event: React.FormEvent) => {
    event.preventDefault();
    void run({ currentPassword: current, newPassword: next, confirmPassword: confirm }, () => {
      setCurrent(""); setNext(""); setConfirm("");
      setMsg({ tone: "ok", text: "Password changed. Use it the next time you sign in." });
    });
  };

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <section className="rounded-2xl border border-white/10 bg-slate-900/60">
        <div className="flex gap-1 border-b border-white/10 px-4 pt-3 text-sm" role="tablist">
          {([["details", "Details"], ["security", "Security"]] as const).map(([value, text]) => (
            <button key={value} type="button" role="tab" aria-selected={tab === value} onClick={() => { setTab(value); setMsg(null); }} className={`-mb-px border-b-2 px-4 py-2.5 font-medium ${tab === value ? "border-cyan-400 text-cyan-100" : "border-transparent text-slate-400 hover:text-white"}`}>{text}</button>
          ))}
        </div>

        <div className="space-y-4 p-6">
          <Banner msg={msg} />

          {tab === "details" ? (
            <form onSubmit={saveDetails} className="space-y-4">
              <Label text="Display name"><input className={inputCls} value={name} maxLength={80} onChange={(e) => setName(e.target.value)} /></Label>
              <Label text="Email address"><input type="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></Label>
              {emailChanged ? (
                <Label text="Current password (required to change your email)">
                  <input type="password" className={inputCls} value={detailsPw} onChange={(e) => setDetailsPw(e.target.value)} autoComplete="current-password" />
                </Label>
              ) : null}
              <button type="submit" disabled={busy || !profile || (!nameChanged && !emailChanged) || (emailChanged && !detailsPw)} className="rounded-lg bg-cyan-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-40">{busy ? "Saving…" : "Save changes"}</button>
            </form>
          ) : (
            <form onSubmit={savePassword} className="space-y-4">
              <Label text="Current password"><input type={show ? "text" : "password"} className={inputCls} value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" /></Label>
              <Label text="New password"><input type={show ? "text" : "password"} className={inputCls} value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" /></Label>
              {strength ? (
                <div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-white/10"><div className={`h-full ${strength.color}`} style={{ width: strength.label === "Weak" ? "33%" : strength.label === "Good" ? "66%" : "100%" }} /></div>
                  <p className="mt-1 text-xs text-slate-400">Strength: {strength.label}</p>
                </div>
              ) : null}
              <ul className="grid gap-1 text-xs sm:grid-cols-2">
                {RULES.map(([label, test]) => <li key={label} className={test(next) ? "text-emerald-300" : "text-slate-500"}>{test(next) ? "✓" : "○"} {label}</li>)}
              </ul>
              <Label text="Confirm new password"><input type={show ? "text" : "password"} className={inputCls} value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" /></Label>
              {confirm && next !== confirm ? <p className="text-xs text-rose-300">The passwords do not match.</p> : null}
              <label className="flex items-center gap-2 text-xs text-slate-300"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> Show passwords</label>
              <button type="submit" disabled={busy || !current || !allRules || next !== confirm} className="rounded-lg bg-cyan-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-40">{busy ? "Changing…" : "Change password"}</button>
            </form>
          )}
        </div>
      </section>

      <aside className="space-y-3 rounded-2xl border border-white/10 bg-slate-900/60 p-6">
        <h2 className="text-lg font-semibold text-white">Account</h2>
        {([["Email", profile?.email], ["Role", profile?.role], ["Status", profile?.status], ["Member since", profile ? new Date(profile.createdAt).toLocaleDateString() : undefined], ["Last login", profile?.lastLoginAt ? new Date(profile.lastLoginAt).toLocaleString() : "Not recorded"]] as const).map(([label, value]) => (
          <div key={label} className="rounded-xl border border-white/10 bg-slate-950/50 px-4 py-3">
            <div className="text-xs text-slate-400">{label}</div>
            <div className="mt-0.5 break-all text-sm font-medium text-white">{value ?? "…"}</div>
          </div>
        ))}
      </aside>
    </div>
  );
}
