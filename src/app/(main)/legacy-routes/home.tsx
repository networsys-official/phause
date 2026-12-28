"use client";

import { FieldSlot, FieldSlots } from "@/features/cms/field-slots";
import { useState, useEffect, useRef, Fragment } from "react";
import {
  motion, useScroll, useTransform, AnimatePresence, useInView,
} from "framer-motion";
import {
  Shield, ShieldCheck, Zap, Globe, Lock, Eye, Radar, Server,
  Cloud, Code2, Users, Award, ArrowRight, ChevronDown,
  CheckCircle2, Star, Quote, Cpu, Workflow, Rocket, LucideIcon,
  Mail, ChartNoAxesColumnIncreasing,
} from "lucide-react";
import { CustomSectionView } from "@/features/cms/custom-content";
import RegistrationModal from "@/components/registration/RegistrationModal";

type Heading = { tag: string; title: string; subtitle: string };
type Card = { title: string; desc: string };
export type HomeBlock = { id: string; type: string; props: unknown };

/* ══════════════════ ANIMATED BACKGROUND ══════════════════ */
function GridBackground() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      <div
        className="absolute inset-0 opacity-[0.15]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(0,216,201,0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(0,216,201,0.3) 1px, transparent 1px)",
          backgroundSize: "60px 60px",
        }}
      />
      <motion.div
        className="absolute w-[600px] h-[600px] rounded-full blur-[160px] bg-phause-teal/20 -top-40 -left-40"
        animate={{ x: [0, 80, 0], y: [0, 50, 0] }}
        transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute w-[500px] h-[500px] rounded-full blur-[160px] bg-cyan-500/15 bottom-0 right-0"
        animate={{ x: [0, -60, 0], y: [0, -40, 0] }}
        transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
      />
    </div>
  );
}

function ParticleField() {
  const particles = Array.from({ length: 30 });
  return (
    <div className="absolute inset-0 pointer-events-none">
      {particles.map((_, i) => (
        <motion.span
          key={i}
          className="absolute w-1 h-1 rounded-full bg-phause-cyan"
          style={{
            left: `${(i * 37) % 100}%`,
            top: `${(i * 53) % 100}%`,
            opacity: 0.4,
          }}
          animate={{ y: [0, -40, 0], opacity: [0.1, 0.7, 0.1] }}
          transition={{
            duration: 3 + (i % 5),
            repeat: Infinity,
            delay: (i % 7) * 0.6,
          }}
        />
      ))}
    </div>
  );
}

/* ══════════════════ SECTION HEADING ══════════════════ */
function SectionHeading({
  tag, title, subtitle,
}: Heading) {
  if (!tag && !title && !subtitle) return null;
  return (
    <div className="text-center max-w-3xl mx-auto mb-16">
      {tag ? (
        <span className="inline-block px-4 py-1.5 rounded-full text-xs font-semibold tracking-widest uppercase bg-phause-cyan/10 text-phause-cyan border border-phause-cyan/20 mb-4">
          {tag}
        </span>
      ) : null}
      {title ? <h2 className="text-3xl md:text-5xl font-extrabold mb-4">{title}</h2> : null}
      {subtitle ? <p className="whitespace-pre-line text-slate-400 text-lg">{subtitle}</p> : null}
    </div>
  );
}

function SectionButton({ text, link }: { text: string; link: string }) {
  if (!text || !link) return null;
  return (
    <div className="mt-10 text-center">
      <a href={link} className="inline-flex items-center gap-2 px-8 py-3 rounded-full glass font-semibold hover:border-phause-cyan/50 transition-colors">
        {text} <ArrowRight className="w-5 h-5" />
      </a>
    </div>
  );
}

/* ══════════════════ HERO ══════════════════ */
function Hero({
  eyebrow, title, description, ctaPrimary, ctaSecondary, ctaPrimaryHref, ctaSecondaryHref, stats, onPrimaryClick,
}: {
  eyebrow: string;
  title: string;
  description: string;
  ctaPrimary: string;
  ctaSecondary: string;
  ctaPrimaryHref: string;
  ctaSecondaryHref: string;
  stats: Array<{ icon: typeof Shield; val: string; label: string }>;
  onPrimaryClick: () => void;
}) {
  const { scrollY } = useScroll();
  const y1 = useTransform(scrollY, [0, 500], [0, 120]);
  const y2 = useTransform(scrollY, [0, 500], [0, -80]);

  return (
    <section id="home" className="relative min-h-screen flex items-center justify-center overflow-hidden pt-24">
      <GridBackground />
      <ParticleField />

      <motion.div style={{ y: y2 }} className="absolute top-1/4 right-[10%] hidden lg:block">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
          className="w-64 h-64 rounded-full border border-phause-cyan/15 border-dashed"
        />
        <motion.div
          animate={{ rotate: -360 }}
          transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
          className="absolute inset-8 rounded-full border border-cyan-500/20"
        />
      </motion.div>

      <motion.div style={{ y: y1 }} className="relative z-10 max-w-6xl mx-auto px-6 text-center">
        {eyebrow ? (<motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6 }}
          className="inline-flex items-center gap-2 px-5 py-2 rounded-full glass text-sm text-phause-cyan mb-8"
        >
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-phause-cyan opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-phause-cyan" />
          </span>
          {eyebrow}
        </motion.div>) : null}

        <motion.h1
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="text-4xl sm:text-5xl md:text-7xl lg:text-8xl font-black leading-[1.05] mb-6 break-words"
        >
          {title}
        </motion.h1>
        <FieldSlot at="top" />

        <motion.p
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="text-lg md:text-xl text-slate-400 max-w-2xl mx-auto mb-10"
        >
          {description}
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.6 }}
          className="flex flex-wrap items-center justify-center gap-5"
        >
          {!ctaPrimary ? null : ctaPrimaryHref ? (
            <motion.a
              href={ctaPrimaryHref}
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.95 }}
              className="group relative px-8 py-4 rounded-full bg-gradient-to-r from-phause-cyan to-phause-teal text-phause-dark font-bold text-base overflow-hidden shadow-[0_0_40px_rgba(0,216,201,0.4)]"
            >
              <span className="flex items-center gap-2">
                {ctaPrimary}
                <ArrowRight className="w-5 h-5 transition-transform duration-300 group-hover:translate-x-1.5" />
              </span>
            </motion.a>
          ) : (
            <motion.button
              type="button"
              onClick={onPrimaryClick}
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.95 }}
              className="group relative px-8 py-4 rounded-full bg-gradient-to-r from-phause-cyan to-phause-teal text-phause-dark font-bold text-base overflow-hidden shadow-[0_0_40px_rgba(0,216,201,0.4)]"
            >
              <span className="flex items-center gap-2">
                {ctaPrimary}
                <ArrowRight className="w-5 h-5 transition-transform duration-300 group-hover:translate-x-1.5" />
              </span>
            </motion.button>
          )}
          {ctaSecondary && ctaSecondaryHref ? (<motion.a
            href={ctaSecondaryHref}
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.95 }}
            className="px-8 py-4 rounded-full glass font-semibold text-base hover:border-phause-cyan/50 transition-colors flex items-center gap-2"
          >
            <Eye className="w-5 h-5 text-phause-cyan" /> {ctaSecondary}
          </motion.a>) : null}
        </motion.div>

        {stats.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 md:gap-10 max-w-2xl mx-auto mt-12 sm:mt-20">
            {stats.map((s, i) => (
              <motion.div
                key={s.label}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.8 + i * 0.15 }}
                className="glass rounded-2xl p-4 sm:p-5 min-w-0 hover:border-phause-cyan/40 transition-colors"
              >
                <s.icon className="w-5 h-5 sm:w-6 sm:h-6 text-phause-cyan mx-auto mb-2 shrink-0" />
                <div className="text-xl sm:text-2xl md:text-3xl font-black text-gradient break-words">{s.val}</div>
                <div className="text-xs sm:text-sm text-slate-400 mt-1 break-words leading-snug">{s.label}</div>
              </motion.div>
            ))}
          </div>
        )}
        <FieldSlot at="bottom" />
      </motion.div>

    </section>
  );
}

/* ══════════════════ ABOUT ══════════════════ */
function About({
  tag, title, paragraphs, items, panel,
}: {
  tag: string;
  title: string;
  paragraphs: string[];
  items: Card[];
  panel: { title: string; status: string; rows: Array<{ label: string; value: number }> };
}) {
  const hasPanel = Boolean(panel.title || panel.status || panel.rows.length);
  return (
    <section id="about-us" className="relative py-28 overflow-hidden">
      <div className="absolute top-0 left-1/3 w-[500px] h-[500px] rounded-full bg-phause-cyan/8 blur-[150px]" />
      <div className={`max-w-7xl mx-auto px-6 grid gap-16 items-center ${hasPanel ? "lg:grid-cols-2" : ""}`}>
        <motion.div
          initial={{ opacity: 0, x: -60 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
        >
          {tag ? (
            <span className="inline-block px-4 py-1.5 rounded-full text-xs font-semibold tracking-widest uppercase bg-phause-cyan/10 text-phause-cyan border border-phause-cyan/20 mb-5">
              {tag}
            </span>
          ) : null}
          {title ? <h2 className="text-3xl md:text-5xl font-extrabold mb-6 leading-tight">{title}</h2> : null}
          <FieldSlot at="top" />
          {paragraphs.map((text, i) => (
            <p key={i} className="whitespace-pre-line text-slate-400 text-lg leading-relaxed mb-6">{text}</p>
          ))}
          <div className="grid sm:grid-cols-2 gap-6">
            {items.map((item, i) => {
              const Icon = [Award, Users, Globe, Cpu][i % 4];
              return (
                <div key={i} className="flex items-start gap-3">
                  <Icon className="w-5 h-5 text-phause-cyan shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium">{item.title}</p>
                    {item.desc ? <p className="whitespace-pre-line text-sm text-slate-400 mt-1">{item.desc}</p> : null}
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>

        {hasPanel ? (
          <motion.div
            initial={{ opacity: 0, x: 60 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="relative"
          >
            <motion.div
              animate={{ y: [0, -14, 0] }}
              transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
              className="glass rounded-3xl p-8 relative overflow-hidden"
            >
              <div className="absolute -top-20 -right-20 w-56 h-56 rounded-full bg-phause-cyan/15 blur-[80px]" />
              <div className="flex items-center gap-3 mb-6 pb-5 border-b border-phause-border">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-phause-cyan to-phause-teal flex items-center justify-center">
                  <ShieldCheck className="w-6 h-6 text-phause-dark" />
                </div>
                <div>
                  <p className="font-bold">{panel.title}</p>
                  <p className="text-xs text-phause-cyan">{panel.status}</p>
                </div>
              </div>
              {panel.rows.map((row, i) => (
                <div key={i} className="mb-5">
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-slate-300">{row.label}</span>
                    <span className="text-phause-cyan font-bold">{row.value}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-phause-border overflow-hidden">
                    <motion.div
                      className="h-full rounded-full bg-gradient-to-r from-phause-cyan to-cyan-400"
                      initial={{ width: 0 }}
                      whileInView={{ width: `${Math.min(Math.max(row.value, 0), 100)}%` }}
                      viewport={{ once: true }}
                      transition={{ duration: 1.2, delay: 0.2 + i * 0.15 }}
                    />
                  </div>
                </div>
              ))}
            </motion.div>
          </motion.div>
        ) : null}
        <FieldSlot at="bottom" />
      </div>
    </section>
  );
}

/* ══════════════════ COMPANY PHILOSOPHY ══════════════════ */
function Philosophy({
  cards, heading,
}: {
  cards: Array<{ icon: typeof Shield; title: string; desc: string }>;
  heading: Heading;
}) {
  return (
    <section className="relative py-28 overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-phause-cyan/[0.03] to-transparent" />
      <div className="max-w-7xl mx-auto px-6">
        <SectionHeading {...heading} />
        <FieldSlot at="top" />
        <div className="grid md:grid-cols-3 gap-8">
          {cards.map((card, i) => (
            <motion.div
              key={`${card.title}-${i}`}
              initial={{ opacity: 0, y: 50, rotateX: -15 }}
              whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: i * 0.15 }}
              whileHover={{ y: -12, transition: { duration: 0.2 } }}
              className="group glass rounded-3xl p-8 relative overflow-hidden hover:border-phause-cyan/40 transition-colors"
            >
              <div className="absolute -bottom-16 -right-16 w-40 h-40 rounded-full bg-phause-cyan/10 blur-[60px] group-hover:bg-phause-cyan/25 transition-all duration-500" />
              <motion.div
                whileHover={{ rotate: 360 }}
                transition={{ duration: 0.7 }}
                className="w-14 h-14 rounded-2xl bg-gradient-to-br from-phause-cyan/20 to-phause-teal/20 border border-phause-cyan/30 flex items-center justify-center mb-6"
              >
                <card.icon className="w-7 h-7 text-phause-cyan" />
              </motion.div>
              <h3 className="text-xl font-bold mb-3">{card.title}</h3>
              <p className="whitespace-pre-line text-slate-400 leading-relaxed">{card.desc}</p>
            </motion.div>
          ))}
        </div>
        <FieldSlot at="bottom" />
      </div>
    </section>
  );
}

/* ══════════════════ WHY CHOOSE US ══════════════════ */
function WhyChooseUs({ reasons, heading, stats }: { reasons: Array<{ icon: typeof Zap; title: string; desc: string }>; heading: Heading; stats: Array<{ label: string; value: string }> }) {
  return (
    <section className="relative py-28">
      <div className="absolute right-0 top-1/3 w-[400px] h-[400px] rounded-full bg-cyan-500/8 blur-[130px]" />
      <div className="max-w-7xl mx-auto px-6">
        <SectionHeading {...heading} />
        <FieldSlot at="top" />
        <div className="grid md:grid-cols-2 gap-8">
          {reasons.map((r, i) => (
            <motion.div
              key={`${r.title}-${i}`}
              initial={{ opacity: 0, x: i % 2 === 0 ? -50 : 50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: i * 0.1 }}
              whileHover={{ scale: 1.02 }}
              className="flex gap-6 glass rounded-3xl p-8 hover:border-phause-cyan/40 hover:shadow-[0_0_40px_rgba(0,216,201,0.1)] transition-all duration-300 group"
            >
              <div className="w-16 h-16 shrink-0 rounded-2xl bg-gradient-to-br from-phause-cyan to-phause-teal flex items-center justify-center shadow-[0_0_25px_rgba(0,216,201,0.35)] group-hover:rotate-6 transition-transform">
                <r.icon className="w-8 h-8 text-phause-dark" />
              </div>
              <div>
                <h3 className="text-xl font-bold mb-2">{r.title}</h3>
                <p className="whitespace-pre-line text-slate-400 leading-relaxed">{r.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>

        {stats.length ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-20">
            {stats.map((c, i) => (
              <CounterCard key={i} {...c} delay={i * 0.1} />
            ))}
          </div>
        ) : null}
        <FieldSlot at="bottom" />
      </div>
    </section>
  );
}

function CounterCard({ value, label, delay }: { value: string; label: string; delay: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 30 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ delay }}
      className="glass rounded-2xl p-6 text-center hover:border-phause-cyan/40 transition-colors"
    >
      <div className="text-4xl font-black text-gradient break-words">{value}</div>
      <div className="text-sm text-slate-400 mt-2">{label}</div>
    </motion.div>
  );
}

/* ══════════════════ SERVICES ══════════════════ */
function Services({ services, heading }: { services: Card[]; heading: Heading }) {
  return (
    <section id="services" className="relative py-28 overflow-hidden">
      <div className="absolute left-0 top-1/2 w-[450px] h-[450px] rounded-full bg-phause-teal/10 blur-[140px]" />
      <div className="max-w-7xl mx-auto px-6">
        <SectionHeading {...heading} />
        <FieldSlot at="top" />
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {services.map((s, i) => {
            const Icon = [Users, Mail, Radar, Eye, ChartNoAxesColumnIncreasing, ShieldCheck][i % 6];
            return (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: (i % 3) * 0.12 }}
                whileHover={{ y: -10 }}
                className="glass rounded-3xl p-8 hover:border-phause-cyan/50 transition-colors"
              >
                <div className="p-3.5 rounded-2xl bg-phause-cyan/10 border border-phause-cyan/20 inline-flex mb-6">
                  <Icon className="w-7 h-7 text-phause-cyan" />
                </div>
                <h3 className="text-xl font-bold mb-3">{s.title}</h3>
                <p className="whitespace-pre-line text-slate-400 leading-relaxed">{s.desc}</p>
              </motion.div>
            );
          })}
        </div>
        <FieldSlot at="bottom" />
      </div>
    </section>
  );
}

/* ══════════════════ WHAT WE OFFER ══════════════════ */
function WhatWeOffer({ offers, heading }: { offers: Card[]; heading: Heading }) {
  return (
    <section className="relative py-28">
      <div className="max-w-7xl mx-auto px-6">
        <SectionHeading {...heading} />
        <FieldSlot at="top" />
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {offers.map((o, i) => (
            <motion.div
              key={`${o.title}-${i}`}
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: (i % 3) * 0.1 }}
              whileHover={{ y: -6 }}
              className="flex gap-4 p-6 rounded-2xl border border-phause-border bg-phause-card/50 hover:border-phause-cyan/40 transition-colors"
            >
              <CheckCircle2 className="w-6 h-6 text-phause-cyan shrink-0 mt-0.5" />
              <div>
                <h3 className="font-bold mb-1.5">{o.title}</h3>
                <p className="whitespace-pre-line text-sm text-slate-400 leading-relaxed">{o.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>
        <FieldSlot at="bottom" />
      </div>
    </section>
  );
}

/* ══════════════════ WORKING PROCESS ══════════════════ */
function WorkingProcess({ steps, heading }: { steps: Array<{ icon: typeof Eye; title: string; desc: string }>; heading: Heading }) {
  return (
    <section className="relative py-28 overflow-hidden">
      <div className="absolute inset-x-0 top-1/2 h-px bg-gradient-to-r from-transparent via-phause-cyan/20 to-transparent hidden lg:block" />
      <div className="max-w-7xl mx-auto px-6">
        <SectionHeading {...heading} />
        <FieldSlot at="top" />
        <div className={`grid gap-8 relative ${steps.length === 5 ? "md:grid-cols-5" : "md:grid-cols-4"}`}>
          {steps.map((s, i) => (
            <motion.div
              key={`${s.title}-${i}`}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.2 }}
              className="relative text-center"
            >
              {/* Connector */}
              {i < steps.length - 1 && (
                <motion.div
                  className="hidden lg:block absolute top-10 left-[calc(50%+50px)] w-[calc(100%-100px)] h-[2px] bg-gradient-to-r from-phause-cyan to-transparent"
                  initial={{ scaleX: 0 }}
                  whileInView={{ scaleX: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.8, delay: i * 0.2 + 0.3 }}
                  style={{ originX: 0 }}
                />
              )}
              <motion.div
                whileHover={{ scale: 1.1, rotate: 5 }}
                className="w-20 h-20 mx-auto rounded-2xl bg-gradient-to-br from-phause-cyan to-phause-teal flex items-center justify-center mb-6 shadow-[0_0_35px_rgba(0,216,201,0.4)] relative z-10"
              >
                <s.icon className="w-9 h-9 text-phause-dark" />
                <span className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-phause-dark border border-phause-cyan text-phause-cyan text-xs font-bold flex items-center justify-center">
                  {i + 1}
                </span>
              </motion.div>
              <h3 className="text-lg font-bold mb-2">{s.title}</h3>
              <p className="text-sm text-slate-400 leading-relaxed max-w-xs mx-auto">{s.desc}</p>
            </motion.div>
          ))}
        </div>
        <FieldSlot at="bottom" />
      </div>
    </section>
  );
}

/* ══════════════════ TESTIMONIALS ══════════════════ */
function Testimonials({ testimonials, heading }: { testimonials: Array<{ name: string; role: string; text: string; stars: number }>; heading: Heading }) {

  const doubled = [...testimonials, ...testimonials];

  return (
    <section className="relative py-28 overflow-hidden">
      <div className="absolute right-1/4 top-0 w-[400px] h-[400px] rounded-full bg-phause-cyan/8 blur-[130px]" />
      <div className="max-w-7xl mx-auto px-6 mb-14">
        <SectionHeading {...heading} />
      </div>
      {/* Infinite marquee */}
      <div className="relative">
        <div className="absolute left-0 top-0 bottom-0 w-32 bg-gradient-to-r from-phause-dark to-transparent z-10 pointer-events-none" />
        <div className="absolute right-0 top-0 bottom-0 w-32 bg-gradient-to-l from-phause-dark to-transparent z-10 pointer-events-none" />
        <motion.div
          className="flex gap-8 w-max"
          animate={{ x: ["0%", "-50%"] }}
          transition={{ duration: 40, repeat: Infinity, ease: "linear" }}
        >
          {doubled.map((t, i) => (
            <div
              key={i}
              className="w-[380px] shrink-0 glass rounded-3xl p-8 hover:border-phause-cyan/40 transition-colors"
            >
              <Quote className="w-8 h-8 text-phause-cyan/40 mb-4" />
              <p className="text-slate-300 leading-relaxed mb-6">&ldquo;{t.text}&rdquo;</p>
              <div className="flex items-center gap-1 mb-4">
                {Array.from({ length: t.stars }).map((_, s) => (
                  <Star key={s} className="w-4 h-4 text-phause-cyan" fill="currentColor" />
                ))}
              </div>
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-gradient-to-br from-phause-cyan to-phause-teal flex items-center justify-center font-bold text-phause-dark">
                  {t.name[0]}
                </div>
                <div>
                  <p className="font-bold text-sm">{t.name}</p>
                  <p className="text-xs text-slate-400">{t.role}</p>
                </div>
              </div>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

/* ══════════════════ FAQ ══════════════════ */
function FAQ({ faqs, heading }: { faqs: Array<{ q: string; a: string }>; heading: Heading }) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section className="relative py-28">
      <div className="max-w-4xl mx-auto px-6">
        <SectionHeading {...heading} />
        <FieldSlot at="top" />
        <div className="space-y-4">
          {faqs.map((f, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08 }}
              className={`glass rounded-2xl overflow-hidden transition-colors ${openIdx === i ? "border-phause-cyan/40" : ""}`}
            >
              <button
                onClick={() => setOpenIdx(openIdx === i ? null : i)}
                className="w-full flex items-center justify-between p-6 text-left"
              >
                <span className="font-bold pr-4">{f.q}</span>
                <motion.div
                  animate={{ rotate: openIdx === i ? 180 : 0 }}
                  transition={{ duration: 0.3 }}
                  className="w-8 h-8 shrink-0 rounded-full bg-phause-cyan/10 flex items-center justify-center"
                >
                  <ChevronDown className="w-5 h-5 text-phause-cyan" />
                </motion.div>
              </button>
              <AnimatePresence>
                {openIdx === i && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.35 }}
                  >
                    <p className="px-6 pb-6 text-slate-400 leading-relaxed">{f.a}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </div>
        <FieldSlot at="bottom" />
      </div>
    </section>
  );
}

/* ══════════════════ CTA BANNER ══════════════════ */
function CTABanner({
  tag, title, description, cta, link, secondCta, secondLink,
}: { tag: string; title: string; description: string; cta: string; link: string; secondCta: string; secondLink: string }) {
  return (
    <section className="relative py-20">
      <div className="max-w-5xl mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          className="relative rounded-[2.5rem] overflow-hidden p-12 md:p-16 text-center"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-phause-cyan/20 via-phause-teal/10 to-transparent" />
          <div className="absolute inset-0 glass" />
          <div className="relative z-10">
            {tag ? <p className="mb-3 text-xs uppercase tracking-widest text-phause-cyan">{tag}</p> : null}
            {title ? <h2 className="text-3xl md:text-5xl font-extrabold mb-5">{title}</h2> : null}
        <FieldSlot at="top" />
            <p className="whitespace-pre-line text-slate-400 text-lg max-w-xl mx-auto mb-8">{description}</p>
            {cta && link ? (<motion.a
              href={link}
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.95 }}
              className="inline-flex items-center gap-2 px-10 py-4 rounded-full bg-gradient-to-r from-phause-cyan to-phause-teal text-phause-dark font-bold text-lg shadow-[0_0_50px_rgba(0,216,201,0.5)]"
            >
              {cta} <ArrowRight className="w-5 h-5" />
            </motion.a>) : null}
            {secondCta && secondLink ? (
              <a href={secondLink} className="ml-3 mt-3 inline-flex items-center rounded-full glass px-8 py-4 font-semibold">{secondCta}</a>
            ) : null}
          </div>
        </motion.div>
        <FieldSlot at="bottom" />
      </div>
    </section>
  );
}

/* ══════════════════ PAGE ══════════════════ */
// Nothing on this page is written here: every word comes from the CMS blocks.
type Props = Record<string, unknown>;

const text = (...values: unknown[]) => {
  const found = values.find((value) => typeof value === "string" && value.trim());
  return typeof found === "string" ? found : "";
};

const list = (value: unknown): Props[] =>
  (Array.isArray(value) ? value : []).filter(
    (item): item is Props => Boolean(item) && typeof item === "object" && String((item as Props).status ?? "PUBLISHED").toUpperCase() === "PUBLISHED",
  );

// Custom fields saved on an item are shown inside that item's card.
const withFields = (item: Props, body: string) => {
  const lines = (Array.isArray(item.customFields) ? (item.customFields as Props[]) : [])
    .filter((field) => text(field?.label) && text(field?.value))
    .map((field) => `${field.label}: ${field.value}`);
  return [body, ...lines].filter(Boolean).join("\n");
};

const cardsOf = (props: Props): Card[] =>
  list(props.items)
    .map((item) => ({ title: text(item.title, item.label, item.name), desc: withFields(item, text(item.description, item.desc)) }))
    .filter((card) => card.title || card.desc);

const paragraphsOf = (...values: unknown[]) =>
  values.flatMap((value) => (Array.isArray(value) ? value : [value])).map((value) => text(value)).filter(Boolean);

function HomeSection({ type, props, faqs, onRegister }: { type: string; props: Props; faqs: Array<{ q: string; a: string }>; onRegister: () => void }) {
  const heading: Heading = {
    tag: text(props.eyebrow, props.tag),
    title: text(props.title),
    subtitle: paragraphsOf(props.subtitle, props.description).join("\n"),
  };
  const buttonText = text(props.buttonText, props.ctaPrimary);
  const buttonLink = text(props.buttonLink, props.ctaPrimaryHref);
  const button = <SectionButton text={buttonText} link={buttonLink} />;
  const cards = cardsOf(props);
  const hasFields = Array.isArray(props.customFields) && props.customFields.length > 0;
  // A section with no content is not drawn at all.
  const empty = !heading.title && !heading.subtitle && !cards.length && !hasFields;
  const icons = <T extends LucideIcon>(set: T[]) => cards.map((card, i) => ({ ...card, icon: set[i % set.length] }));
  const framed = (content: React.ReactNode) => (
    <>
      {content}
      {button}
    </>
  );

  if (type === "hero") {
    const stats = list(props.stats)
      .map((item, i) => ({ icon: [Shield, Radar, Zap][i % 3], val: text(item.value, item.val, item.title), label: text(item.label, item.description) }))
      .filter((item) => item.val);
    return (
      <Hero
        eyebrow={heading.tag}
        title={heading.title}
        description={heading.subtitle}
        ctaPrimary={buttonText}
        ctaPrimaryHref={buttonLink}
        ctaSecondary={text(props.secondaryButtonText, props.ctaSecondary)}
        ctaSecondaryHref={text(props.secondaryButtonLink, props.ctaSecondaryHref)}
        stats={stats}
        onPrimaryClick={onRegister}
      />
    );
  }

  if (type === "customsection" && !props.userAdded && (props.variant === "challenge" || (!props.variant && Number(props.position) === 1))) {
    const rows = list(props.panelRows)
      .map((row) => ({ label: text(row.label, row.title), value: Number(row.value) || 0 }))
      .filter((row) => row.label);
    return framed(
      <About
        tag={heading.tag}
        title={heading.title}
        paragraphs={paragraphsOf(props.description, props.subtitle)}
        items={cards}
        panel={{ title: text(props.panelTitle), status: text(props.panelStatus), rows }}
      />,
    );
  }

  switch (type) {
    case "homephilosophy":
      return empty ? null : framed(<Philosophy heading={heading} cards={icons([Shield, Eye, Lock])} />);
    case "homereasons": {
      const stats = list(props.stats)
        .map((item) => ({ value: text(String(item.value ?? "")), label: text(item.label, item.title) }))
        .filter((item) => item.value);
      return empty && !stats.length ? null : framed(<WhyChooseUs heading={heading} reasons={icons([Cpu, Users, Zap, Code2])} stats={stats} />);
    }
    case "homeservices":
      return empty ? null : framed(<Services heading={heading} services={cards} />);
    case "homeoffers":
      return empty ? null : framed(<WhatWeOffer heading={heading} offers={cards} />);
    case "homeprocess":
      return empty ? null : framed(<WorkingProcess heading={heading} steps={icons([Eye, Workflow, Shield, Rocket])} />);
    case "testimonials": {
      const people = list(props.items)
        .map((item) => ({ name: text(item.name, item.title), role: text(item.role), text: text(item.text, item.description), stars: Math.min(Math.max(Number(item.stars) || 0, 0), 5) }))
        .filter((item) => item.name && item.text);
      return people.length ? framed(<Testimonials heading={heading} testimonials={people} />) : null;
    }
    case "faq": {
      // Questions from the CMS FAQ screen come first, then the ones saved on this section.
      const own = list(props.items)
        .map((item) => ({ q: text(item.question, item.q, item.title), a: text(item.answer, item.a, item.description) }))
        .filter((item) => item.q && item.a);
      const questions = faqs.length ? faqs.slice(0, 6) : own;
      return empty && !questions.length ? null : framed(<FAQ heading={heading} faqs={questions} />);
    }
    case "homecta":
    case "cta":
      return empty ? null : <CTABanner tag={heading.tag} title={heading.title} description={heading.subtitle} cta={buttonText} link={buttonLink} secondCta={text(props.secondaryButtonText, props.ctaSecondary)} secondLink={text(props.secondaryButtonLink, props.ctaSecondaryHref)} />;
    default:
      // Sections added in the CMS.
      return <CustomSectionView props={{ ...props, description: paragraphsOf(props.description).join("\n\n"), userAdded: true }} />;
  }
}

export default function Home({ blocks }: { blocks: HomeBlock[] }) {
  const [faqs, setFaqs] = useState<Array<{ q: string; a: string }>>([]);
  const [registrationOpen, setRegistrationOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/cms/faqs")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        const items = Array.isArray(data) ? data : data.items;
        setFaqs(list(items).map((item) => ({ q: text(item.question), a: text(item.answer) })).filter((item) => item.q && item.a));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      {blocks.map((block) => {
        const props = (block.props ?? {}) as Props;
        if (props.visibility === false) return null;
        const type = block.type.toLowerCase().replace(/[^a-z0-9]/g, "");
        return (
          <Fragment key={block.id}>
            <FieldSlots source={props}>
              <HomeSection type={type} props={props} faqs={faqs} onRegister={() => setRegistrationOpen(true)} />
            </FieldSlots>
          </Fragment>
        );
      })}
      <RegistrationModal open={registrationOpen} onClose={() => setRegistrationOpen(false)} />
    </>
  );
}
