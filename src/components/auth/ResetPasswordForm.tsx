"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { passwordStrength } from "@/lib/security";

export default function ResetPasswordForm({
  token,
  initialToken,
}: {
  token?: string;
  initialToken?: string | null;
}) {
  const resetToken = token?.trim() || initialToken?.trim() || null;
  const [resetTokenState, setResetTokenState] = useState(resetToken);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const strength = useMemo(() => passwordStrength(password), [password]);

  useEffect(() => {
    if (!resetToken) return;
    const url = new URL(window.location.href);
    if (url.searchParams.has("token")) {
      url.searchParams.delete("token");
      window.history.replaceState(
        window.history.state,
        "",
        `${url.pathname}${url.search}${url.hash}`,
      );
    }
  }, [resetToken]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!resetTokenState) {
      setError("This reset link is missing or invalid. Request a new reset link.");
      return;
    }

    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: resetTokenState, password }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        const message = result?.message;
        throw new Error(
          Array.isArray(message)
            ? message.join(" ")
            : message || "Unable to reset your password. Request a new reset link.",
        );
      }

      setSuccess(
        result?.message || "Password updated. You can now sign in with your new password.",
      );
      setResetTokenState(null);
      setPassword("");
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Unable to reset your password. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-12">
      <div className="w-full max-w-md rounded-[28px] border border-slate-800 bg-slate-900/80 p-8 shadow-2xl shadow-cyan-950/20">
        <p className="text-xs font-medium uppercase tracking-[0.32em] text-cyan-300">
          Security
        </p>
        <h1 className="mt-3 text-3xl font-semibold text-white">Reset password</h1>
        <p className="mt-2 text-sm text-slate-400">
          Choose a new password for your account.
        </p>

        {error ? (
          <div role="alert" className="mt-5 rounded-xl border border-red-700 bg-red-950/50 px-3 py-2 text-sm text-red-200">
            {error}
          </div>
        ) : null}
        {success ? (
          <div role="status" className="mt-5 rounded-xl border border-emerald-700 bg-emerald-950/50 px-3 py-2 text-sm text-emerald-200">
            {success}
          </div>
        ) : null}
        {!resetTokenState && !success ? (
          <div role="alert" className="mt-5 rounded-xl border border-amber-700 bg-amber-950/50 px-3 py-2 text-sm text-amber-200">
            This reset link is missing or invalid. Request a new reset link to continue.
          </div>
        ) : null}

        {!success ? (
          <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            <label className="block space-y-2 text-sm text-slate-300">
              <span>New Password</span>
              <input
                type="password"
                autoComplete="new-password"
                minLength={8}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="At least 8 characters"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-white outline-none focus:border-cyan-500"
                required
                disabled={!resetTokenState || submitting}
              />
            </label>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Password strength</span>
                <span className="font-medium text-white">{strength.label}</span>
              </div>
              <div className="h-2 rounded-full bg-slate-800">
                <div
                  className={`h-2 rounded-full ${strength.color}`}
                  style={{ width: `${Math.min((password.length / 18) * 100, 100)}%` }}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={!resetTokenState || submitting}
              className="w-full rounded-xl bg-cyan-400 px-4 py-3 font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? "Updating password..." : "Update password"}
            </button>
          </form>
        ) : null}

        <div className="mt-5 text-center text-sm text-slate-400">
          <Link href="/auth/login" className="text-cyan-300 hover:text-cyan-200">
            Back to login
          </Link>
        </div>
      </div>
    </div>
  );
}
