"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { CircleX } from "lucide-react";

export const PAYMENT_REDIRECT_URL = "https://phause.webandappdevelopmenttech.com";

function SuccessMark() {
  return (
    <motion.svg
      role="img"
      aria-label="Payment successful"
      viewBox="0 0 100 100"
      className="h-20 w-20"
      initial="hidden"
      animate="visible"
    >
      <motion.circle
        cx="50"
        cy="50"
        r="43"
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.65, ease: "easeOut" }}
      />
      <motion.path
        d="m29 51 14 14 29-31"
        fill="none"
        stroke="currentColor"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.45, delay: 0.45, ease: "easeOut" }}
      />
    </motion.svg>
  );
}

export default function PaymentResult({ successful }: { successful: boolean }) {
  const [secondsLeft, setSecondsLeft] = useState(5);

  useEffect(() => {
    const countdownId = window.setInterval(() => {
      setSecondsLeft((seconds) => Math.max(0, seconds - 1));
    }, 1000);
    const redirectId = window.setTimeout(() => {
      window.location.replace(PAYMENT_REDIRECT_URL);
    }, 5000);

    return () => {
      window.clearInterval(countdownId);
      window.clearTimeout(redirectId);
    };
  }, []);

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#02070c] px-4 py-10 text-white">
      <div aria-hidden="true" className={`pointer-events-none absolute -left-40 -top-40 h-[28rem] w-[28rem] rounded-full blur-[130px] ${successful ? "bg-emerald-500/[0.12]" : "bg-red-500/[0.12]"}`} />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-48 -right-36 h-[30rem] w-[30rem] rounded-full bg-cyan-500/[0.06] blur-[130px]" />

      <motion.section
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35 }}
        className={`relative w-full max-w-lg overflow-hidden rounded-[28px] border bg-[#091720]/95 px-6 py-9 text-center shadow-[0_32px_120px_rgba(0,0,0,0.65)] backdrop-blur-2xl sm:px-10 ${successful ? "border-emerald-400/20" : "border-red-400/20"}`}
      >
        <div className={`absolute inset-x-0 top-0 h-px ${successful ? "bg-gradient-to-r from-transparent via-emerald-300/80 to-transparent" : "bg-gradient-to-r from-transparent via-red-400/80 to-transparent"}`} />

        <div className={`mx-auto flex h-28 w-28 items-center justify-center rounded-full border ${successful ? "border-emerald-400/20 bg-emerald-400/[0.08] text-emerald-300 shadow-[0_0_55px_rgba(52,211,153,0.12)]" : "border-red-400/20 bg-red-400/[0.08] text-red-300 shadow-[0_0_55px_rgba(248,113,113,0.12)]"}`}>
          {successful ? (
            <SuccessMark />
          ) : (
            <motion.div
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 220, damping: 16 }}
            >
              <CircleX aria-label="Payment failed" role="img" className="h-20 w-20 stroke-[1.7]" />
            </motion.div>
          )}
        </div>

        <p className={`mt-7 text-[11px] font-semibold uppercase tracking-[0.28em] ${successful ? "text-emerald-300" : "text-red-300"}`}>
          {successful ? "Payment confirmed" : "Payment not completed"}
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
          {successful ? "Thank you for being a member of Phause!" : "Payment failed"}
        </h1>
        <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-slate-400">
          {successful
            ? "Your payment was successful. Welcome to Phause—we’re glad to have you with us."
            : "We couldn’t complete your payment. Please try again later or contact support if you need help."}
        </p>

        <div className="mt-8">
          <div className="h-1 overflow-hidden rounded-full bg-white/[0.08]" aria-hidden="true">
            <div
              className={`h-full rounded-full transition-[width] duration-1000 ${successful ? "bg-emerald-300" : "bg-red-400"}`}
              style={{ width: `${(secondsLeft / 5) * 100}%` }}
            />
          </div>
          <p aria-live="polite" className="mt-3 text-xs text-slate-500">
            Returning to the home page in {secondsLeft} {secondsLeft === 1 ? "second" : "seconds"}…
          </p>
        </div>
      </motion.section>
    </main>
  );
}
