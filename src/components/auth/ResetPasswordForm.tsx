"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Check, Eye, EyeOff, KeyRound, LoaderCircle, ShieldCheck } from "lucide-react";

import { resetPassword } from "@/services/auth.service";
import { passwordMeetsRequirements, passwordStrength } from "@/lib/security";

const PASSWORD_RULES = [
  { label: "At least 12 characters", test: (password: string) => password.length >= 12 },
  { label: "One uppercase letter", test: (password: string) => /[A-Z]/.test(password) },
  { label: "One lowercase letter", test: (password: string) => /[a-z]/.test(password) },
  { label: "One number and one symbol", test: (password: string) => /\d/.test(password) && /[^A-Za-z0-9]/.test(password) },
];

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
}

export default function ResetPasswordForm({ token: initialToken }: { token: string }) {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const token = initialToken.trim();
  const [secondsLeft, setSecondsLeft] = useState(120);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [complete, setComplete] = useState(false);
  const strength = useMemo(() => passwordStrength(newPassword), [newPassword]);
  const passwordValid = passwordMeetsRequirements(newPassword);

  useEffect(() => {
    if (!token) return;

    const expiresAt = Date.now() + 2 * 60 * 1000;
    let redirected = false;
    const updateCountdown = () => {
      const remaining = Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining === 0 && !redirected) {
        redirected = true;
        router.replace("/");
      }
    };

    updateCountdown();
    const intervalId = window.setInterval(updateCountdown, 1000);
    return () => window.clearInterval(intervalId);
  }, [router, token]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || !token || secondsLeft === 0) return;
    setError("");

    if (!passwordValid) {
      setError("Choose a password that meets all the requirements.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      await resetPassword(token, newPassword);
      setComplete(true);
      setNewPassword("");
      setConfirmPassword("");
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "We couldn't reset your password. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const inputClass = "h-12 w-full rounded-xl border border-white/[0.09] bg-white/[0.035] px-4 pr-12 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-phause-cyan/60 focus:bg-white/[0.055] focus:ring-2 focus:ring-phause-cyan/10";

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#02070c] px-4 py-10 text-white">
      <div aria-hidden="true" className="pointer-events-none absolute -left-40 top-[-10rem] h-[28rem] w-[28rem] rounded-full bg-cyan-500/[0.08] blur-[120px]" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-48 -right-36 h-[30rem] w-[30rem] rounded-full bg-teal-500/[0.07] blur-[130px]" />

      <motion.section
        initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduceMotion ? 0.1 : 0.35 }}
        className="relative w-full max-w-[470px] overflow-hidden rounded-[28px] border border-white/[0.1] bg-[#091720]/95 px-6 py-7 shadow-[0_32px_120px_rgba(0,0,0,0.65)] backdrop-blur-2xl sm:px-9 sm:py-9"
      >
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-phause-cyan/70 to-transparent" />
        <div className="flex items-start justify-between gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-phause-cyan/20 bg-phause-cyan/[0.08] text-phause-cyan">
            {complete ? <ShieldCheck className="h-5 w-5" /> : <KeyRound className="h-5 w-5" />}
          </div>
          {token && !complete ? (
            <div className={`flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-semibold tabular-nums ${secondsLeft <= 30 ? "border-amber-400/25 bg-amber-400/[0.08] text-amber-200" : "border-white/[0.08] bg-white/[0.035] text-slate-300"}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${secondsLeft <= 30 ? "bg-amber-300" : "bg-phause-cyan"}`} />
              Time left · {formatTime(secondsLeft)}
            </div>
          ) : null}
        </div>

        <div className="mt-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-phause-cyan">Account security</p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight">
            {complete ? "Password updated" : "Create a new password"}
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-400">
            {complete
              ? "Your password has been changed. You can now sign in with your new password."
              : "Choose a strong password within two minutes. If time runs out, you’ll be returned to the home page."}
          </p>
        </div>

        {!token ? (
          <div className="mt-7 rounded-2xl border border-amber-300/15 bg-amber-300/[0.06] p-4">
            <p className="text-sm leading-6 text-amber-100">This reset link is missing its token. Request a new link to continue.</p>
            <Link href="/forgot-password" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-phause-cyan transition hover:text-white">
              Request a new link <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : complete ? (
          <div className="mt-7 space-y-4">
            <div role="status" className="rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.07] px-4 py-3 text-sm leading-6 text-emerald-200">
              Password updated successfully.
            </div>
            <Link href="/auth/login" className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-phause-cyan to-phause-teal text-sm font-bold text-phause-dark transition hover:brightness-110">
              Continue to sign in <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <>
            <div className="mt-6 h-1 overflow-hidden rounded-full bg-white/[0.07]" aria-hidden="true">
              <div className={`h-full transition-[width] duration-1000 ${secondsLeft <= 30 ? "bg-amber-300" : "bg-gradient-to-r from-phause-cyan to-phause-teal"}`} style={{ width: `${(secondsLeft / 120) * 100}%` }} />
            </div>
            <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
              <input type="hidden" name="token" value={token} />
              <div>
                <label htmlFor="reset-new-password" className="mb-2 block text-xs font-semibold text-slate-300">
                  New Password <span className="text-phause-cyan">*</span>
                </label>
                <div className="relative">
                  <input
                    id="reset-new-password"
                    name="newPassword"
                    type={showNewPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(event) => { setNewPassword(event.target.value); setError(""); }}
                    className={inputClass}
                    placeholder="Enter your new password"
                    minLength={12}
                    required
                    disabled={submitting || secondsLeft === 0}
                  />
                  <button type="button" onClick={() => setShowNewPassword((shown) => !shown)} aria-label={showNewPassword ? "Hide new password" : "Show new password"} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-500 transition hover:text-white">
                    {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="reset-confirm-password" className="mb-2 block text-xs font-semibold text-slate-300">
                  Confirm Password <span className="text-phause-cyan">*</span>
                </label>
                <div className="relative">
                  <input
                    id="reset-confirm-password"
                    name="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(event) => { setConfirmPassword(event.target.value); setError(""); }}
                    className={inputClass}
                    placeholder="Re-enter your new password"
                    required
                    disabled={submitting || secondsLeft === 0}
                  />
                  <button type="button" onClick={() => setShowConfirmPassword((shown) => !shown)} aria-label={showConfirmPassword ? "Hide confirmation password" : "Show confirmation password"} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-500 transition hover:text-white">
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-400">Password strength</span>
                  <span className={`font-semibold ${passwordValid ? "text-emerald-300" : "text-slate-300"}`}>{strength.label}</span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.08]">
                  <div className={`h-full rounded-full transition-all duration-300 ${strength.color}`} style={{ width: `${(newPassword.length ? Math.min(newPassword.length / 16, 1) * 100 : 0)}%` }} />
                </div>
                <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {PASSWORD_RULES.map((rule) => {
                    const met = rule.test(newPassword);
                    return (
                      <li key={rule.label} className={`flex items-center gap-2 text-[11px] ${met ? "text-emerald-300" : "text-slate-500"}`}>
                        <Check className={`h-3.5 w-3.5 shrink-0 ${met ? "opacity-100" : "opacity-30"}`} />
                        {rule.label}
                      </li>
                    );
                  })}
                </ul>
              </div>

              {error ? <div role="alert" className="rounded-xl border border-red-400/20 bg-red-400/[0.07] px-4 py-3 text-sm leading-5 text-red-300">{error}</div> : null}

              <button
                type="submit"
                disabled={submitting || secondsLeft === 0}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-phause-cyan to-phause-teal text-sm font-bold text-phause-dark shadow-[0_12px_35px_rgba(0,216,201,0.16)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? <><LoaderCircle className="h-4 w-4 animate-spin" /> Updating password…</> : <>Update password <ArrowRight className="h-4 w-4" /></>}
              </button>
            </form>
          </>
        )}

        <div className="mt-6 border-t border-white/[0.07] pt-5 text-center text-xs text-slate-500">
          Need help? <Link href="/auth/login" className="font-medium text-slate-300 transition hover:text-phause-cyan">Back to sign in</Link>
        </div>
      </motion.section>
    </main>
  );
}
