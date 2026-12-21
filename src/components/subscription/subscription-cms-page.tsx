"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { BadgeCheck, Building2, Check, Globe, Headset, Landmark, Lock, Rocket, Shield, ShieldCheck, Sparkles, TrendingUp, X } from "lucide-react";
import type { AdminPlan } from "@/features/subscription/admin-plan-schema";
import { SubscriptionPlanSection } from "@/components/subscription/subscription-plan-section";
import { getPlanFeatureLabel, mapApiPlanToPlan } from "@/app/(main)/subscription/plans";

interface SubscriptionPlanRecord {
  id: string; name: string; badge: string | null; description: string; price: string;
  yearlyPrice: string | null; billingCycle: string; buttonText: string; buttonUrl: string; popular: boolean;
  active: boolean; sortOrder: number; icon: string; accent: string; cardBackground: string | null;
  badgeColor: string | null; borderColor: string | null;
  features: Array<{ id: string; text: string; icon: string | null; visible: boolean; sortOrder: number }>;
}

interface SubscriptionPayload {
  page: { title: string; slug: string; metaTitle: string | null; metaDescription: string | null; ogImage: string | null; active: boolean; sectionOrder: string[] } | null;
  hero: Record<string, unknown> | null;
  trustItems: Array<Record<string, unknown>>;
  pricing: Record<string, unknown> | null;
  plans: SubscriptionPlanRecord[];
  comparison: Record<string, unknown> | null;
  comparisonRows: Array<Record<string, unknown>>;
  faq: Record<string, unknown> | null;
  faqs: Array<Record<string, unknown>>;
  testimonials: Record<string, unknown> | null;
  testimonialItems: Array<Record<string, unknown>>;
  cta: Record<string, unknown> | null;
}

const iconLookup = {
  badge: BadgeCheck, lock: Lock, globe: Globe, headset: Headset, trend: TrendingUp,
  shield: Shield, shieldcheck: ShieldCheck, rocket: Rocket, building: Building2, landmark: Landmark,
  sparkles: Sparkles,
};

function CMSIcon({ name, className = "w-5 h-5" }: { name?: unknown; className?: string }) {
  const Icon = iconLookup[String(name ?? "badge").toLowerCase() as keyof typeof iconLookup] ?? BadgeCheck;
  return <Icon className={className} />;
}

function headingHighlight(heading: unknown, highlighted: unknown) {
  const title = String(heading ?? "");
  const word = String(highlighted ?? "");
  if (!word || !title.includes(word)) return title;
  const parts = title.split(word);
  return <>{parts.map((part, index) => <span key={index}>{part}{index < parts.length - 1 ? <span className="text-gradient">{word}</span> : null}</span>)}</>;
}

interface PlanComparisonRow {
  id: string;
  name: string;
  values: Array<string | number | boolean | null>;
}

function getPlanFeatureComparisonRows(plans: AdminPlan[]): PlanComparisonRow[] {
  const rows = new Map<string, PlanComparisonRow>();

  plans.forEach((plan, planIndex) => {
    Object.entries(plan.features).forEach(([key, value]) => {
      const name = getPlanFeatureLabel(key, value).trim();
      if (!name) return;

      const id = name.toLocaleLowerCase();
      const row = rows.get(id) ?? { id: `feature-${id}`, name, values: Array(plans.length).fill(null) };
      row.values[planIndex] = key.startsWith("feature_") && typeof value === "string" ? true : value;
      rows.set(id, row);
    });
  });

  return Array.from(rows.values());
}

function formatPlanPrice(price: number, currency: string): string {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency: currency.toUpperCase(),
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(price);
}

const fallbackPayload: SubscriptionPayload = {
  page: { title: "Subscription", slug: "subscription", metaTitle: "Phause | Pricing & Plans", metaDescription: "Five tiers. One platform. Zero compromises.", ogImage: null, active: true, sectionOrder: ["hero", "trust", "pricing", "comparison", "faq", "testimonials", "cta"] },
  hero: { badgeText: "Pricing & Plans", badgeIcon: "sparkles", badgeVisible: true, heading: "Security that scales with you", highlightedWord: "scales", subtitle: "Five tiers. One platform. Zero compromises.", backgroundImage: null, ctaPrimaryText: "Choose a plan", ctaPrimaryUrl: "#pricing", ctaSecondaryText: "Talk to us", ctaSecondaryUrl: "/contact", visible: true },
  trustItems: [
    { id: "fallback-1", icon: "badge", title: "Phishing programme reporting", visible: true },
    { id: "fallback-2", icon: "lock", title: "Role-based programme access", visible: true },
    { id: "fallback-3", icon: "globe", title: "Organisation-wide employee management", visible: true },
  ],
  pricing: { title: "Plans that scale with your security", subtitle: "Find the right level of protection.", badgeText: "Pricing", visible: true },
  plans: [],
  comparison: { title: "Compare every dimension", subtitle: "Compare limits and features.", visible: true },
  comparisonRows: [{ id: "fallback-comparison", name: "Maximum users", freeValue: "10", starterValue: "25", professionalValue: "100", businessValue: "500", enterpriseValue: "Unlimited" }],
  faq: { title: "Frequently asked questions", subtitle: "Answers about plans and billing.", visible: true },
  faqs: [{ id: "fallback-faq", question: "Can I switch plans after subscribing?", answer: "Yes. Upgrades take effect instantly and downgrades apply at the start of your next billing cycle." }],
  testimonials: { title: "Customer stories", subtitle: "Why teams choose Phause.", visible: false },
  testimonialItems: [],
  cta: { title: "Still unsure? Talk to a human.", description: "Our security engineers will map your environment to the right tier.", buttonText: "Book a free consultation", buttonUrl: "/contact", backgroundImage: null, visible: true },
};

export function SubscriptionCmsPage({ adminPlans, adminPlansLoading = false, adminPlansError = null }: { adminPlans: AdminPlan[]; adminPlansLoading?: boolean; adminPlansError?: string | null }) {
  const [payload, setPayload] = useState<SubscriptionPayload>(fallbackPayload);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 4_000);

    console.info("[subscription-cms] client:fetch:start");
    void fetch("/api/cms/subscription-page", { cache: "no-store", signal: controller.signal })
      .then((response) => response.ok ? response.json() : null)
      .then((data) => {
        if (!active) return;
        if (!data?.success) {
          console.warn("[subscription-cms] client:fetch:fallback", data?.message ?? "CMS response unsuccessful");
          return;
        }
        console.info("[subscription-cms] client:fetch:success");
        setPayload({
          ...fallbackPayload,
          ...data,
          page: data.page ?? fallbackPayload.page,
          hero: data.hero ?? fallbackPayload.hero,
          trustItems: Array.isArray(data.trustItems) && data.trustItems.length ? data.trustItems : fallbackPayload.trustItems,
          pricing: data.pricing ?? fallbackPayload.pricing,
          plans: Array.isArray(data.plans) && data.plans.length ? data.plans : fallbackPayload.plans,
          comparison: data.comparison ?? fallbackPayload.comparison,
          comparisonRows: Array.isArray(data.comparisonRows) && data.comparisonRows.length ? data.comparisonRows : fallbackPayload.comparisonRows,
          faq: data.faq ?? fallbackPayload.faq,
          faqs: Array.isArray(data.faqs) && data.faqs.length ? data.faqs : fallbackPayload.faqs,
          testimonials: data.testimonials ?? fallbackPayload.testimonials,
          testimonialItems: Array.isArray(data.testimonialItems) ? data.testimonialItems : [],
          cta: data.cta ?? fallbackPayload.cta,
        });
      })
      .catch((error) => {
        if (!active) return;
        console.warn("[subscription-cms] client:fetch:fallback", error instanceof Error ? error.message : String(error));
        setPayload(fallbackPayload);
      })
      .finally(() => {
        if (active) window.clearTimeout(timeout);
      });

    return () => {
      active = false;
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, []);

  if (!payload || !payload.page?.active) return null;

  const hero = payload.hero;
  const trustItems = payload.trustItems ?? [];
  const comparison = payload.comparison;
  const comparisonRows: PlanComparisonRow[] = [
    { id: "maximum-users", name: "Maximum users", values: adminPlans.map((plan) => plan.maxUsers == null || plan.maxUsers === 0 ? "Unlimited" : plan.maxUsers) },
    { id: "maximum-campaigns", name: "Maximum campaigns", values: adminPlans.map((plan) => plan.maxCampaigns == null || plan.maxCampaigns === 0 ? "Unlimited" : plan.maxCampaigns) },
    { id: "maximum-campaigns-per-day", name: "Maximum campaigns per day", values: adminPlans.map((plan) => plan.maxCampaignsPerDay === 0 ? "Unlimited" : plan.maxCampaignsPerDay) },
    { id: "billing-cycle", name: "Billing cycle", values: adminPlans.map((plan) => plan.billingCycle) },
    { id: "free-trial", name: "Free trial", values: adminPlans.map((plan) => plan.trialDays != null && plan.trialDays > 0 ? `${plan.trialDays} days` : "No trial") },
    ...getPlanFeatureComparisonRows(adminPlans),
  ];
  const faq = payload.faq;
  const testimonials = payload.testimonials;
  const cta = payload.cta;
  const sectionOrder = Array.isArray(payload.page.sectionOrder) ? payload.page.sectionOrder : ["hero", "trust", "pricing", "comparison", "faq", "testimonials", "cta"];

  const sections: Record<string, React.ReactNode> = {
    hero: hero?.visible ? (
      <section className="relative min-h-[65vh] flex items-center justify-center overflow-hidden pt-24" style={hero.backgroundImage ? { backgroundImage: `linear-gradient(rgba(5,9,15,.72), rgba(5,9,15,.92)), url(${String(hero.backgroundImage)})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}>
        <div className="absolute inset-0 opacity-[0.15]" style={{ backgroundImage: "linear-gradient(rgba(0,216,201,0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(0,216,201,0.3) 1px, transparent 1px)", backgroundSize: "60px 60px" }} />
        <div className="relative z-10 max-w-4xl mx-auto px-6 text-center">
          {hero.badgeVisible ? <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="inline-flex items-center gap-2 px-5 py-2 rounded-full glass text-sm text-phause-cyan mb-8"><CMSIcon name={hero.badgeIcon} />{String(hero.badgeText ?? "")}</motion.div> : null}
          <motion.h1 initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} className="text-5xl md:text-7xl font-black leading-[1.05] mb-6">{headingHighlight(hero.heading, hero.highlightedWord)}</motion.h1>
          <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-lg md:text-xl text-slate-400 max-w-2xl mx-auto">{String(hero.subtitle ?? "")}</motion.p>
          <div className="mt-10 flex flex-wrap justify-center gap-4">
            {hero.ctaPrimaryText ? <Link href={String(hero.ctaPrimaryUrl ?? "#")} className="px-7 py-3 rounded-full bg-gradient-to-r from-phause-cyan to-phause-teal text-phause-dark font-bold">{String(hero.ctaPrimaryText)}</Link> : null}
            {hero.ctaSecondaryText ? <Link href={String(hero.ctaSecondaryUrl ?? "#")} className="px-7 py-3 rounded-full border border-phause-cyan/30 text-phause-cyan font-bold">{String(hero.ctaSecondaryText)}</Link> : null}
          </div>
        </div>
      </section>
    ) : null,
    trust: trustItems.length ? (
      <section className="relative py-10 border-y border-phause-border/50">
        <div className="max-w-6xl mx-auto px-6 flex flex-wrap items-center justify-center gap-x-10 gap-y-5">
          {trustItems.map((item) => <div key={String(item.id)} className="flex items-center gap-2.5 text-slate-400"><CMSIcon name={item.icon} className="w-5 h-5 text-phause-cyan" /><div><span className="text-sm font-medium">{String(item.title ?? "")}</span>{item.description ? <p className="text-xs text-slate-500">{String(item.description)}</p> : null}</div></div>)}
        </div>
      </section>
    ) : null,
    pricing: (
      <SubscriptionPlanSection
        plans={adminPlans.map((plan) => mapApiPlanToPlan(plan as unknown as import("@/types/plan").SubscriptionPlanResponse))}
        isLoading={adminPlansLoading}
        error={adminPlansError}
      />
    ),
    comparison: comparison?.visible ? (
      <section className="relative overflow-hidden py-24 md:py-28">
        <div className="absolute left-1/2 top-40 h-80 w-[min(80vw,900px)] -translate-x-1/2 rounded-full bg-phause-cyan/[0.06] blur-[120px]" />
        <div className="relative z-10 mx-auto mb-12 max-w-3xl px-6 text-center md:mb-16">
          <span className="mb-4 inline-flex rounded-full border border-phause-cyan/20 bg-phause-cyan/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-phause-cyan">Side-by-side comparison</span>
          <h2 className="mb-4 text-3xl font-extrabold md:text-5xl">{String(comparison.title ?? "")}</h2>
          {comparison.subtitle ? <p className="text-lg text-slate-400">{String(comparison.subtitle)}</p> : null}
        </div>
        <div className="relative z-10 mx-auto max-w-[90rem] px-4 md:px-6">
          {adminPlansLoading ? (
            <p role="status" className="glass rounded-2xl p-8 text-center text-slate-400">Loading plan comparison...</p>
          ) : adminPlansError ? (
            <p role="alert" className="rounded-2xl border border-red-500/20 bg-red-500/10 p-8 text-center text-red-300">{adminPlansError}</p>
          ) : adminPlans.length ? (
            <div className="overflow-x-auto rounded-3xl border border-white/10 shadow-[0_24px_100px_rgba(0,0,0,0.28)]">
              <table aria-label="Plan comparison" className="w-full min-w-[760px] border-separate border-spacing-0 text-left">
                <thead>
                  <tr>
                    <th scope="col" className="sticky text-xl left-0 z-20 w-56 border-b border-white/10 bg-slate-950/95 px-5 py-5 font-semibold uppercase tracking-wider text-slate-400 backdrop-blur md:px-7 ">Plan features</th>
                    {adminPlans.map((plan) => (
                      <th key={plan.id} scope="col" className={`min-w-40 border-b border-l border-white/10 px-5 py-5 text-center md:px-7 ${plan.popular ? "bg-phause-cyan/[0.08]" : "bg-white/[0.02]"}`}>
                        {plan.popular ? <span className="mb-2 inline-flex rounded-full bg-gradient-to-r from-phause-cyan to-phause-teal px-3 py-1 text-[10px] font-black uppercase tracking-wider text-phause-dark">Most popular</span> : null}
                        <span className="block text-base font-extrabold text-white">{plan.name}</span>
                        <span className="mt-1 block min-h-10 text-xs font-normal leading-relaxed text-slate-400">{plan.description}</span>
                        <span className="mt-3 block text-2xl font-black text-gradient">{formatPlanPrice(plan.price, plan.currency)}</span>
                        <span className="block text-xs font-medium text-slate-500">/ {plan.billingCycle === "YEARLY" ? "year" : "month"}</span>
                        {plan.yearlyPrice != null && plan.billingCycle !== "YEARLY" ? <span className="mt-2 block text-xs text-slate-400">{formatPlanPrice(plan.yearlyPrice, plan.currency)} / year</span> : null}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {comparisonRows.map((row, rowIndex) => (
                    <tr key={row.id} className={`group transition-colors hover:bg-white/[0.04] ${rowIndex === 4 ? "border-t border-white/10" : ""}`}>
                      <th scope="row" className="sticky left-0 z-10 border-b border-white/[0.07] bg-slate-90/95 px-5 py-4 text-sm font-semibold text-slate-200 backdrop-blur md:px-7">{row.name}</th>
                      {adminPlans.map((plan, planIndex) => {
                        const value = row.values[planIndex];
                        return (
                          <td key={`${row.id}-${plan.id}`} className={`border-b border-l border-white/[0.07] px-5 py-4 text-center text-sm md:px-7 ${plan.popular ? "bg-phause-cyan/[0.035]" : ""}`}>
                            {typeof value === "boolean" ? (
                              <span className={`inline-flex items-center gap-1.5 font-medium ${value ? "text-phause-cyan" : "text-slate-500"}`}>
                                {value ? <Check aria-hidden="true" className="h-4 w-4" /> : <X aria-hidden="true" className="h-4 w-4" />}
                                {value ? "Included" : "Not included"}
                              </span>
                            ) : value == null || value === "" ? (
                              <span className="text-slate-500">Not included</span>
                            ) : (
                              <span className="text-slate-300">{typeof value === "number" ? value.toLocaleString() : value}</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="glass rounded-2xl p-8 text-center text-slate-400">No plans are available to compare right now.</p>
          )}
        </div>
      </section>
    ) : null,
    faq: faq?.visible ? (
      <section className="relative py-28"><div className="text-center max-w-3xl mx-auto mb-16 px-6"><h2 className="text-3xl md:text-5xl font-extrabold mb-4">{String(faq.title ?? "")}</h2>{faq.subtitle ? <p className="text-slate-400 text-lg">{String(faq.subtitle)}</p> : null}</div><div className="max-w-3xl mx-auto px-6 space-y-4">{payload.faqs.map((item) => <details key={String(item.id)} className="glass rounded-2xl p-6"><summary className="cursor-pointer font-bold">{String(item.question)}</summary><p className="mt-4 text-slate-400">{String(item.answer)}</p></details>)}</div></section>
    ) : null,
    testimonials: testimonials?.visible ? (
      <section className="py-28"><div className="text-center max-w-3xl mx-auto mb-16 px-6"><h2 className="text-3xl md:text-5xl font-extrabold mb-4">{String(testimonials.title ?? "")}</h2>{testimonials.subtitle ? <p className="text-slate-400 text-lg">{String(testimonials.subtitle)}</p> : null}</div><div className="max-w-6xl mx-auto px-6 grid gap-6 md:grid-cols-3">{payload.testimonialItems.map((item) => <article key={String(item.id)} className="glass rounded-3xl p-7"><p className="text-slate-300 mb-6">{String(item.review)}</p><div className="flex items-center gap-3">{item.image ? <img src={String(item.image)} alt="" className="w-12 h-12 rounded-full object-cover" /> : null}<div><p className="font-bold">{String(item.name)}</p><p className="text-xs text-slate-400">{[item.designation, item.company].filter(Boolean).map(String).join(" · ")}</p></div></div></article>)}</div></section>
    ) : null,
    cta: cta?.visible ? (
      <section className="relative py-28 px-6"><div className="max-w-5xl mx-auto rounded-3xl border border-phause-cyan/20 p-10 md:p-16 text-center overflow-hidden" style={cta.backgroundImage ? { backgroundImage: `linear-gradient(rgba(5,9,15,.88), rgba(5,9,15,.88)), url(${String(cta.backgroundImage)})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}><h2 className="text-3xl md:text-5xl font-black mb-5">{String(cta.title ?? "")}</h2>{cta.description ? <p className="text-slate-400 max-w-2xl mx-auto mb-8">{String(cta.description)}</p> : null}<Link href={String(cta.buttonUrl ?? "#")} className="inline-flex px-8 py-4 rounded-full bg-gradient-to-r from-phause-cyan to-phause-teal text-phause-dark font-bold">{String(cta.buttonText ?? "")}</Link></div></section>
    ) : null,
  };

  return <main>{sectionOrder.map((key) => <div key={key}>{sections[key]}</div>)}</main>;
}
