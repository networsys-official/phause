"use client";

import { useSearchParams } from "next/navigation";
import { useEffect } from "react";

/** Scrolls to and highlights the card named in ?focus=... after a search result is opened. */
export function SearchFocus() {
  const params = useSearchParams();
  const key = params.getAll("focus").join("\u0000");

  useEffect(() => {
    const terms = key.split("\u0000").map((t) => t.trim().toLowerCase()).filter(Boolean);
    if (terms.length === 0) return;

    let done = false;
    let clearTimer: ReturnType<typeof setTimeout> | undefined;

    const find = () => {
      const root = document.querySelector("main");
      if (!root) return null;
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const text = (node.textContent ?? "").toLowerCase();
        if (terms.some((t) => text.includes(t)) && node.parentElement) return node.parentElement;
      }
      return null;
    };

    const attempt = () => {
      if (done) return;
      const el = find();
      if (!el) return;
      done = true;
      const card = (el.closest("article, li, tr, [class*='rounded-']") as HTMLElement | null) ?? el;
      card.scrollIntoView({ behavior: "smooth", block: "center" });
      const previous = card.style.boxShadow;
      card.style.transition = "box-shadow 0.3s";
      card.style.boxShadow = "0 0 0 2px rgba(34,211,238,0.9), 0 0 24px rgba(34,211,238,0.35)";
      clearTimer = setTimeout(() => { card.style.boxShadow = previous; }, 3500);
      window.history.replaceState(null, "", window.location.pathname);
    };

    attempt();
    const observer = new MutationObserver(attempt);
    observer.observe(document.body, { childList: true, subtree: true });
    const giveUp = setTimeout(() => observer.disconnect(), 8000);

    return () => {
      done = true;
      observer.disconnect();
      clearTimeout(giveUp);
      if (clearTimer) clearTimeout(clearTimer);
    };
  }, [key]);

  return null;
}
