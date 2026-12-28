"use client";

import { useState, useEffect } from "react";
import {
  motion, useScroll, useTransform,
} from "framer-motion";
import {
  Shield, Zap, Globe, Lock, Eye, Cloud, Code2, Users, Award,
  ArrowRight, ChevronDown, Star, Quote, Cpu, Target, HeartHandshake, Lightbulb,
  Rocket, TrendingUp, Layers,
  Workflow, Milestone, Flag,
} from "lucide-react";

import { CustomSectionView } from "@/features/cms/custom-content";
import { FieldSlot, FieldSlots } from "@/features/cms/field-slots";

type Heading = { tag: string; title: string; subtitle: string };
type Card = { icon: React.ElementType; title: string; desc: string };
export type AboutBlock = { id: string; type: string; props: unknown };

/* ══════════════════ ANIMATED BACKGROUNDS ══════════════════ */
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
  const particles = Array.from({ length: 25 });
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
function SectionHeading({ tag, title, subtitle }: Heading) {
  if (!tag && !title && !subtitle) return <FieldSlot at="top" />;
  return (
    <div className="text-center max-w-3xl mx-auto mb-16">
      {tag ? (
        <span className="inline-block px-4 py-1.5 rounded-full text-xs font-semibold tracking-widest uppercase bg-phause-cyan/10 text-phause-cyan border border-phause-cyan/20 mb-4">
          {tag}
        </span>
      ) : null}
      {title ? <h2 className="text-3xl md:text-5xl font-extrabold mb-4 leading-tight">{title}</h2> : null}
      {subtitle ? <p className="whitespace-pre-line text-slate-400 text-lg">{subtitle}</p> : null}
      <FieldSlot at="top" />
    </div>
  );
}

/* ══════════════════ PAGE HERO ══════════════════ */
function PageHero({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 400], [0, 100]);

  return (
    <section className="relative min-h-[65vh] flex items-center justify-center overflow-hidden pt-24">
      <GridBackground />
      <ParticleField />
      <motion.div style={{ y }} className="relative z-10 max-w-4xl mx-auto px-6 text-center">
        {eyebrow ? (<motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6 }}
          className="inline-flex items-center gap-2 px-5 py-2 rounded-full glass text-sm text-phause-cyan mb-8"
        >
          <Milestone className="w-4 h-4" /> {eyebrow}
        </motion.div>) : null}
        <motion.h1
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="text-5xl md:text-7xl font-black leading-[1.05] mb-6"
        >
          {title}
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="text-lg md:text-xl text-slate-400 max-w-2xl mx-auto"
        >
          {description}
        </motion.p>
        <FieldSlot at="bottom" />
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
          className="mt-10 flex justify-center"
        >
          <motion.div
            animate={{ y: [0, 10, 0] }}
            transition={{ repeat: Infinity, duration: 2 }}
          >
            <ChevronDown className="w-8 h-8 text-phause-cyan/60" />
          </motion.div>
        </motion.div>
      </motion.div>
    </section>
  );
}

/* ══════════════════ ABOUT US ══════════════════ */
function TextSection({ tag, title, paragraphs }: { tag: string; title: string; paragraphs: string[] }) {
  return (
    <section className="relative py-20 overflow-hidden">
      <div className="max-w-5xl mx-auto px-6">
        {tag ? (
          <span className="inline-block px-4 py-1.5 rounded-full text-xs font-semibold tracking-widest uppercase bg-phause-cyan/10 text-phause-cyan border border-phause-cyan/20 mb-5">
            {tag}
          </span>
        ) : null}
        {title ? <h2 className="text-3xl md:text-5xl font-extrabold mb-8 leading-tight">{title}</h2> : null}
        <FieldSlot at="top" />
        <div className="space-y-6 text-slate-400 leading-relaxed text-[1.05rem]">
          {paragraphs.map((paragraph, i) => (
            <p key={i} className="whitespace-pre-line">{paragraph}</p>
          ))}
        </div>
        <FieldSlot at="bottom" />
      </div>
    </section>
  );
}

/* ══════════════════ WHAT WE DO ══════════════════ */
function WhatWeDo({ items, heading }: { items: Card[]; heading: Heading }) {

  return (
    <section className="relative py-28 overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-phause-cyan/[0.03] to-transparent" />
      <div className="max-w-7xl mx-auto px-6">
        <SectionHeading {...heading} />
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {items.map((item, i) => (
            <motion.div
              key={`${item.title}-${i}`}
              initial={{ opacity: 0, y: 50, rotateX: -12 }}
              whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: (i % 3) * 0.15 }}
              whileHover={{ y: -12 }}
              className="group glass rounded-3xl p-8 relative overflow-hidden hover:border-phause-cyan/40 transition-colors"
            >
              <div className="absolute -bottom-16 -right-16 w-40 h-40 rounded-full bg-phause-cyan/10 blur-[60px] group-hover:bg-phause-cyan/25 transition-all duration-500" />
              <motion.div
                whileHover={{ rotate: 360 }}
                transition={{ duration: 0.7 }}
                className="w-14 h-14 rounded-2xl bg-gradient-to-br from-phause-cyan/20 to-phause-teal/20 border border-phause-cyan/30 flex items-center justify-center mb-6"
              >
                <item.icon className="w-7 h-7 text-phause-cyan" />
              </motion.div>
              <h3 className="text-lg font-bold mb-3">{item.title}</h3>
              <p className="text-sm text-slate-400 leading-relaxed">{item.desc}</p>
            </motion.div>
          ))}
        </div>
        <FieldSlot at="bottom" />
      </div>
    </section>
  );
}

/* ══════════════════ WHY CHOOSE US ══════════════════ */
function WhyChooseUs({ reasons, heading }: { reasons: Card[]; heading: Heading }) {

  return (
    <section className="relative py-28 overflow-hidden">
      <div className="absolute right-0 top-1/4 w-[450px] h-[450px] rounded-full bg-cyan-500/8 blur-[140px]" />
      <div className="max-w-7xl mx-auto px-6">
        <SectionHeading {...heading} />
        <div className="grid md:grid-cols-2 gap-8">
          {reasons.map((r, i) => (
            <motion.div
              key={`${r.title}-${i}`}
              initial={{ opacity: 0, x: i % 2 === 0 ? -50 : 50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: (i % 2) * 0.12 }}
              whileHover={{ scale: 1.02 }}
              className="group flex gap-6 glass rounded-3xl p-8 hover:border-phause-cyan/40 hover:shadow-[0_0_40px_rgba(0,216,201,0.1)] transition-all duration-300"
            >
              <motion.div
                whileHover={{ rotate: 8, scale: 1.08 }}
                className="w-16 h-16 shrink-0 rounded-2xl bg-gradient-to-br from-phause-cyan to-phause-teal flex items-center justify-center shadow-[0_0_25px_rgba(0,216,201,0.35)]"
              >
                <r.icon className="w-8 h-8 text-phause-dark" />
              </motion.div>
              <div>
                <h3 className="text-xl font-bold mb-2.5">{r.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{r.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>
        <FieldSlot at="bottom" />
      </div>
    </section>
  );
}

/* ══════════════════ OUR COMMITMENT ══════════════════ */
function OurCommitment({ commitments, heading }: { commitments: Card[]; heading: Heading }) {

  return (
    <section className="relative py-28">
      <div className="max-w-7xl mx-auto px-6">
        <SectionHeading {...heading} />
        <div className="grid md:grid-cols-2 gap-8">
          {commitments.map((c, i) => (
            <motion.div
              key={`${c.title}-${i}`}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: (i % 2) * 0.12 }}
              whileHover={{ y: -8 }}
              className="relative glass rounded-3xl p-9 overflow-hidden hover:border-phause-cyan/40 transition-colors group"
            >
              <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-phause-cyan to-phause-teal opacity-60 group-hover:opacity-100 transition-opacity" />
              <div className="flex items-center gap-4 mb-5">
                <div className="w-13 h-13 p-3.5 rounded-2xl bg-phause-cyan/10 border border-phause-cyan/20 group-hover:bg-phause-cyan/20 transition-colors">
                  <c.icon className="w-7 h-7 text-phause-cyan" />
                </div>
                <h3 className="text-xl font-bold">{c.title}</h3>
              </div>
              <p className="text-sm text-slate-400 leading-relaxed">{c.desc}</p>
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
  if (testimonials.length === 0) return null;
  const doubled = [...testimonials, ...testimonials];

  return (
    <section className="relative py-28 overflow-hidden">
      <div className="absolute right-1/4 top-0 w-[400px] h-[400px] rounded-full bg-phause-cyan/8 blur-[130px]" />
      <div className="max-w-7xl mx-auto px-6 mb-14">
        <SectionHeading {...heading} />
      </div>
      <div className="relative">
        <div className="absolute left-0 top-0 bottom-0 w-32 bg-gradient-to-r from-phause-dark to-transparent z-10 pointer-events-none" />
        <div className="absolute right-0 top-0 bottom-0 w-32 bg-gradient-to-l from-phause-dark to-transparent z-10 pointer-events-none" />
        <motion.div
          className="flex gap-8 w-max"
          animate={{ x: ["0%", "-50%"] }}
          transition={{ duration: 45, repeat: Infinity, ease: "linear" }}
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

/* ══════════════════ JOURNEY TIMELINE ══════════════════ */
function JourneyTimeline({ milestones, heading }: { milestones: Array<{ year: string; title: string; icon: React.ElementType; desc: string }>; heading: Heading }) {
  const [activeYear, setActiveYear] = useState(0);
  if (milestones.length === 0) return null;

  return (
    <section className="relative py-28 overflow-hidden">
      <div className="absolute left-1/2 top-0 w-[600px] h-[500px] rounded-full bg-phause-teal/8 blur-[160px] -translate-x-1/2" />
      <div className="max-w-5xl mx-auto px-6">
        <SectionHeading {...heading} />

        {/* Year selector pills */}
        <div className="flex flex-wrap justify-center gap-3 mb-16">
          {milestones.map((m, i) => (
            <motion.button
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.06 }}
              onClick={() => setActiveYear(i)}
              whileHover={{ scale: 1.08, y: -3 }}
              whileTap={{ scale: 0.95 }}
              className={`px-5 py-2.5 rounded-full text-sm font-bold transition-all duration-300 ${
                activeYear === i
                  ? "bg-gradient-to-r from-phause-cyan to-phause-teal text-phause-dark shadow-[0_0_25px_rgba(0,216,201,0.45)]"
                  : "glass text-slate-300 hover:border-phause-cyan/40"
              }`}
            >
              {m.year}
            </motion.button>
          ))}
        </div>

        {/* Timeline */}
        <div className="relative">
          <div className="absolute left-6 md:left-1/2 top-0 bottom-0 w-[2px] md:-translate-x-1/2 bg-gradient-to-b from-phause-cyan/60 via-phause-cyan/20 to-transparent" />
          <div className="space-y-16">
            {milestones.map((m, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 50 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ duration: 0.6 }}
                className={`relative flex flex-col md:flex-row gap-8 md:gap-0 items-start ${
                  i % 2 === 0 ? "" : "md:flex-row-reverse"
                }`}
              >
                {/* Node */}
                <motion.div
                  whileHover={{ scale: 1.25 }}
                  className="absolute left-6 md:left-1/2 -translate-x-1/2 w-14 h-14 rounded-2xl bg-gradient-to-br from-phause-cyan to-phause-teal flex items-center justify-center shadow-[0_0_30px_rgba(0,216,201,0.45)] z-10 cursor-pointer"
                  onClick={() => setActiveYear(i)}
                >
                  <m.icon className="w-6 h-6 text-phause-dark" />
                </motion.div>

                {/* Card */}
                <div
                  className={`ml-20 md:ml-0 md:w-[calc(50%-3.5rem)] ${
                    i % 2 === 0 ? "md:mr-auto" : "md:ml-auto"
                  }`}
                >
                  <motion.div
                    whileHover={{ y: -6, scale: 1.01 }}
                    onClick={() => setActiveYear(i)}
                    className={`glass rounded-3xl p-8 cursor-pointer transition-all duration-300 ${
                      activeYear === i
                        ? "border-phause-cyan/60 shadow-[0_0_40px_rgba(0,216,201,0.15)]"
                        : "hover:border-phause-cyan/40"
                    }`}
                  >
                    <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-phause-cyan/10 text-phause-cyan border border-phause-cyan/20 mb-3">
                      {m.year}
                    </span>
                    <h3 className="text-xl font-bold mb-3">{m.title}</h3>
                    <p className="text-sm text-slate-400 leading-relaxed">{m.desc}</p>
                  </motion.div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ══════════════════ CTA BANNER ══════════════════ */
function CTABanner({ title, description, buttons }: { title: string; description: string; buttons: Array<{ label: string; href: string }> }) {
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
            {title ? <h2 className="text-3xl md:text-5xl font-extrabold mb-5">{title}</h2> : null}
            <FieldSlot at="top" />
            {description ? <p className="whitespace-pre-line text-slate-400 text-lg max-w-xl mx-auto mb-8">{description}</p> : null}
            <div className="flex flex-wrap justify-center gap-4">
              {buttons.map((button, index) => (
                <a
                  key={index}
                  href={button.href}
                  className={index === 0
                    ? "inline-flex items-center gap-2 px-10 py-4 rounded-full bg-gradient-to-r from-phause-cyan to-phause-teal text-phause-dark font-bold text-lg shadow-[0_0_50px_rgba(0,216,201,0.5)]"
                    : "inline-flex items-center gap-2 px-10 py-4 rounded-full glass font-semibold text-lg"}
                >
                  {button.label} <ArrowRight className="w-5 h-5" />
                </a>
              ))}
            </div>
            <FieldSlot at="bottom" />
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/* ══════════════════ PAGE ══════════════════ */
// Nothing on this page is written here: every word comes from the CMS.
type Props = Record<string, unknown>;
type Testimonial = { name: string; role: string; text: string; stars: number };

const text = (...values: unknown[]) => {
  const found = values.find((value) => (typeof value === "string" && value.trim()) || typeof value === "number");
  return found === undefined ? "" : String(found);
};

const list = (value: unknown): Props[] =>
  (Array.isArray(value) ? value : []).filter(
    (item): item is Props => Boolean(item) && typeof item === "object" && String((item as Props).status ?? "PUBLISHED").toUpperCase() === "PUBLISHED",
  );

const paragraphsOf = (...values: unknown[]) =>
  values.flatMap((value) => (Array.isArray(value) ? value : [value])).map((value) => text(value)).filter(Boolean);

// Custom fields saved on an item are shown inside that item's card.
const withFields = (item: Props, body: string) => {
  const lines = (Array.isArray(item.customFields) ? (item.customFields as Props[]) : [])
    .filter((field) => text(field?.label) && text(field?.value))
    .map((field) => `${field.label}: ${field.value}`);
  return [body, ...lines].filter(Boolean).join("\n");
};

const cardsOf = (props: Props, icons: React.ElementType[]): Card[] =>
  list(props.items)
    .map((item) => ({ title: text(item.title, item.label, item.name), desc: withFields(item, text(item.description, item.desc)) }))
    .filter((card) => card.title || card.desc)
    .map((card, index) => ({ ...card, icon: icons[index % icons.length] }));

const testimonialsOf = (value: unknown): Testimonial[] =>
  list(value)
    .map((item) => ({ name: text(item.name, item.author), role: text(item.role), text: text(item.text, item.quote), stars: Math.min(Math.max(Number(item.stars ?? 5) || 0, 0), 5) }))
    .filter((item) => item.name && item.text);

function AboutSection({ type, props, testimonials }: { type: string; props: Props; testimonials: Testimonial[] }) {
  const paragraphs = paragraphsOf(props.description, props.subtitle);
  const heading: Heading = { tag: text(props.eyebrow, props.tag), title: text(props.title), subtitle: paragraphs.join("\n") };
  const hasFields = Array.isArray(props.customFields) && props.customFields.length > 0;
  const isEmpty = (count = 0) => !heading.title && !heading.subtitle && !count && !hasFields;

  switch (type) {
    case "hero":
    case "abouthero":
      return isEmpty() ? null : <PageHero eyebrow={heading.tag} title={heading.title} description={heading.subtitle} />;
    case "aboutcapabilities": {
      const cards = cardsOf(props, [Shield, Zap, Cloud, Code2, Users, Award]);
      return isEmpty(cards.length) ? null : <WhatWeDo heading={heading} items={cards} />;
    }
    case "aboutvalues": {
      const cards = cardsOf(props, [Eye, Cpu, Users, Lock, HeartHandshake, TrendingUp]);
      return isEmpty(cards.length) ? null : <WhyChooseUs heading={heading} reasons={cards} />;
    }
    case "aboutcommitments": {
      const cards = cardsOf(props, [Target, Users, Globe, Lightbulb]);
      return isEmpty(cards.length) ? null : <OurCommitment heading={heading} commitments={cards} />;
    }
    case "abouttimeline": {
      const icons = [Flag, Rocket, Shield, Cpu, Award, Layers, Eye, Workflow, Globe];
      const milestones = list(props.items)
        .map((item, i) => ({ year: text(item.year), title: text(item.title), desc: withFields(item, text(item.description, item.desc)), icon: icons[i % icons.length] }))
        .filter((item) => item.year || item.title);
      return milestones.length ? <JourneyTimeline heading={heading} milestones={milestones} /> : null;
    }
    case "testimonial":
    case "testimonials": {
      const people = testimonials.length ? testimonials : testimonialsOf(props.items);
      return people.length ? <Testimonials heading={heading} testimonials={people} /> : null;
    }
    case "cta": {
      const buttons = [
        { label: text(props.buttonText, props.label, props.ctaPrimary), href: text(props.buttonLink, props.href, props.ctaPrimaryHref) },
        { label: text(props.secondaryButtonText, props.secondaryLabel), href: text(props.secondaryButtonLink, props.secondaryHref) },
      ].filter((button) => button.label && button.href);
      return isEmpty(buttons.length) ? null : <CTABanner title={heading.title} description={heading.subtitle} buttons={buttons} />;
    }
    case "customsection":
      if (!props.userAdded && !list(props.items).length) {
        return isEmpty() ? null : <TextSection tag={heading.tag} title={heading.title} paragraphs={paragraphs} />;
      }
  }
  // Sections added in the CMS.
  return <CustomSectionView props={{ ...props, description: paragraphs.join("\n\n"), subtitle: "", userAdded: true }} />;
}

export default function AboutPage({ blocks, testimonials }: { blocks: AboutBlock[]; testimonials: Props[] }) {
  const people = testimonialsOf(testimonials);
  const types = blocks.map((block) => block.type.toLowerCase().replace(/[^a-z0-9]/g, ""));
  return (
    <>
      {blocks.map((block, index) => {
        const props = (block.props ?? {}) as Props;
        if (props.visibility === false) return null;
        return (
          <FieldSlots key={block.id} source={props}>
            <AboutSection type={types[index]} props={props} testimonials={people} />
          </FieldSlots>
        );
      })}
      {/* Testimonials saved in the CMS show even without their own section. */}
      {people.length && !types.some((type) => type.startsWith("testimonial")) ? (
        <Testimonials heading={{ tag: "", title: "", subtitle: "" }} testimonials={people} />
      ) : null}
    </>
  );
}
