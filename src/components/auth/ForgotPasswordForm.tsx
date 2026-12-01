"use client";

import { FormEvent, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, CheckCircle2, LoaderCircle, Mail } from "lucide-react";
import Link from "next/link";

import { requestPasswordReset } from "@/services/auth.service";

type Props = {
  initialEmail?: string;
  onBack?: (email: string) => void;
  onShake?: () => void;
};

function isOrganizationEmailNotFound(message: string) {
  const missing = /\b(?:not found|not exist(?:s)?|not registered|unknown)\b/i;
  const organization = /\b(?:email|account|user|organization|organisation)\b/i;

  return (
    (organization.test(message) && missing.test(message)) ||
    /\binvalid email\b/i.test(message) ||
    /\bdoesn['’]t belong\b.{0,40}\b(?:organization|organisation)\b/i.test(message) ||
    /\bno (?:account|user|organization|organisation)\b/i.test(message)
  );
}

export default function ForgotPasswordForm({ initialEmail = "", onBack, onShake }: Props) {
  const reduceMotion = useReducedMotion();
  const [email, setEmail] = useState(initialEmail);
  const [submitting, setSubmitting] = useState(false);
  const [invalidEmail, setInvalidEmail] = useState(false);
  const [fieldError, setFieldError] = useState("");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  const [shakeCount, setShakeCount] = useState(0);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalizedEmail = email.trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setFieldError("Enter a valid email address.");
      setInvalidEmail(true);
      setMessage("");
      setSent(false);
      return;
    }

    setFieldError("");
    setInvalidEmail(false);
    setMessage("");
    setSent(false);
    setSubmitting(true);

    try {
      const result = await requestPasswordReset(normalizedEmail);
      const resultMessage = [result?.message, result?.error]
        .filter((value): value is string => typeof value === "string")
        .join(" ");

      if (isOrganizationEmailNotFound(resultMessage)) {
        throw new Error(resultMessage);
      }

      setSent(true);
      setMessage("If this email belongs to an organization in Phause, password reset instructions have been sent.");
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "";
      if (isOrganizationEmailNotFound(errorMessage)) {
        setMessage("This email doesn't belong to any organization in Phause.");
        setInvalidEmail(true);
        setShakeCount((count) => count + 1);
        onShake?.();
      } else {
        setMessage(errorMessage || "We couldn't send a reset link. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  const shake = shakeCount && !reduceMotion
    ? [0, shakeCount % 2 ? -8 : 8, shakeCount % 2 ? 8 : -8, shakeCount % 2 ? -5 : 5, 0]
    : 0;

  return (
    <motion.div
      animate={{ x: shake }}
      transition={{ duration: reduceMotion ? 0 : 0.32 }}
    >
      <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl border border-phause-cyan/20 bg-phause-cyan/[0.08] text-phause-cyan">
        <Mail className="h-5 w-5" />
      </div>
      <h2 id="forgot-password-title" className="text-2xl font-bold text-white">Forgot your password?</h2>
      <p className="mt-2 text-sm leading-6 text-slate-400">
        Enter your organization email and we&apos;ll send a secure reset link.
      </p>

      <form onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate>
        <div>
          <label htmlFor="forgot-password-email" className="mb-2 block text-xs font-semibold text-slate-300">
            Email <span className="text-phause-cyan">*</span>
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              id="forgot-password-email"
              name="email"
              type="email"
              autoComplete="email"
              autoFocus
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setInvalidEmail(false);
                setFieldError("");
                setMessage("");
                setSent(false);
              }}
              placeholder="you@company.com"
              aria-invalid={invalidEmail || Boolean(fieldError)}
              aria-describedby={message ? "forgot-password-message" : fieldError ? "forgot-password-error" : undefined}
              className={`h-12 w-full rounded-xl border bg-white/[0.035] pl-11 pr-4 text-sm text-white outline-none transition-all placeholder:text-slate-600 focus:bg-white/[0.055] focus:ring-2 focus:ring-phause-cyan/10 ${
                invalidEmail || fieldError
                  ? "border-red-400/70 focus:border-red-400"
                  : "border-white/[0.09] focus:border-phause-cyan/60"
              }`}
              disabled={submitting || sent}
            />
          </div>
          <AnimatePresence>
            {fieldError && (
              <motion.p
                id="forgot-password-error"
                initial={{ opacity: 0, y: -3 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mt-1.5 text-xs text-red-400"
              >
                {fieldError}
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        <AnimatePresence>
          {message && (
            <motion.div
              id="forgot-password-message"
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              role={sent ? "status" : "alert"}
              className={`flex gap-2 rounded-xl border px-4 py-3 text-xs leading-5 ${
                sent
                  ? "border-emerald-400/20 bg-emerald-400/[0.07] text-emerald-200"
                  : "border-red-400/20 bg-red-400/[0.07] text-red-300"
              }`}
            >
              {sent && <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}
              <span>{message}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {!sent && (
          <motion.button
            whileHover={submitting ? undefined : { y: -2 }}
            whileTap={submitting ? undefined : { scale: 0.98 }}
            type="submit"
            disabled={submitting}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-phause-cyan to-phause-teal text-sm font-bold text-phause-dark shadow-[0_12px_35px_rgba(0,216,201,0.16)] transition-shadow hover:shadow-[0_16px_40px_rgba(0,216,201,0.28)] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {submitting
              ? <><LoaderCircle className="h-4 w-4 animate-spin" /> Sending...</>
              : <>Send reset link <ArrowRight className="h-4 w-4" /></>}
          </motion.button>
        )}
      </form>

      <div className="mt-5 text-center text-sm text-slate-400">
        {onBack ? (
          <button
            type="button"
            onClick={() => onBack(email)}
            className="inline-flex items-center gap-1.5 text-phause-cyan transition hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" /> Back to sign in
          </button>
        ) : (
          <Link href="/auth/login" className="inline-flex items-center gap-1.5 text-phause-cyan transition hover:text-white">
            <ArrowLeft className="h-4 w-4" /> Back to sign in
          </Link>
        )}
      </div>
    </motion.div>
  );
}
