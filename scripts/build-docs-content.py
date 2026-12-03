#!/usr/bin/env python3
"""Convert Phause_Customer_User_Guide.docx into src/features/docs/docs-content.ts.

Usage: python3 scripts/build-docs-content.py <guide.docx> [output.ts]
Every Heading2 becomes an article, every Heading3 a section, every paragraph/list
entry an item. Nothing is summarised or dropped (the cover, contents page and the
closing "Quick navigation" authoring note are skipped on purpose).
"""
import html
import json
import re
import sys
import zipfile

SRC = sys.argv[1]
OUT = sys.argv[2] if len(sys.argv) > 2 else "src/features/docs/docs-content.ts"

SUMMARIES = {
    "welcome-to-phause": "What Phause is, who this guide is for, and the terms used throughout the documentation.",
    "what-phause-does": "The repeatable simulation workflow, the areas of the console, and what Phause must never be used for.",
    "understand-your-access-and-role": "How roles and permissions decide what you see, and what to do when an action is unavailable.",
    "create-your-account-and-sign-in": "Register your organisation, verify your email, sign in safely and reset a forgotten password.",
    "find-your-way-around-the-dashboard": "Read the summary cards, campaign overview, risk summaries and quick actions on the dashboard.",
    "prepare-your-organisation": "Confirm written authorisation, scope, domain ownership and delivery readiness before any simulation.",
    "manage-employees": "Add, edit, deactivate and bulk-import the employees who can be included in simulations.",
    "understand-consent-and-eligibility": "How the Has consent field controls campaign recipients, and what to verify before dispatch.",
    "work-with-phishing-templates": "Browse, preview, create, edit and delete templates, and use tracking placeholders correctly.",
    "create-a-campaign": "Start from a saved template, choose the audience and schedule, then review and save the campaign.",
    "review-dispatch-and-manage-a-campaign": "Verify, dispatch, edit, cancel or retry a campaign, and understand each status.",
    "understand-tracking-events": "Read sent, opened, clicked, landing and reported events, and know the limits of open and click data.",
    "generate-and-read-reports": "Generate a campaign report, read its metrics and AI insight, and export it as CSV or PDF.",
    "understand-employee-risk-scores": "How the 0-100 risk score is built, and how to use risk information responsibly.",
    "manage-security-awareness-training": "Create training modules, review enrolments and record genuine completions.",
    "manage-your-profile-and-password": "View your account details and change your password.",
    "understand-plans-and-billing": "Review plans, subscribe, check your subscription and cancel at period end.",
    "troubleshooting-and-frequently-asked-questions": "Fixes and answers for sign-in, campaigns, tracking, reports, CSV import, training and billing issues.",
    "safe-use-checklist": "A before-and-after checklist to run for every campaign.",
    "glossary": "Definitions of the key Phause terms.",
    "feature-availability-notes": "Current-build limitations and qualifications to keep in mind.",
}

VIDEOS = {
    "create-your-account-and-sign-in": "/docs/videos/01-introduction-and-sign-in.mp4",
    "what-phause-does": "/docs/videos/02-workspace-tour.mp4",
    "find-your-way-around-the-dashboard": "/docs/videos/03-dashboard.mp4",
    "manage-employees": "/docs/videos/04-employees.mp4",
    "work-with-phishing-templates": "/docs/videos/05-phishing-templates.mp4",
}

SKIP_H2 = {"Quick navigation for the in-app Knowledge Base"}


def slugify(value):
    return re.sub(r"^-+|-+$", "", re.sub(r"[^a-z0-9]+", "-", value.lower())) or "article"


def para_text(p):
    p = re.sub(r"<w:br\s*/>", "\n", p)
    p = re.sub(r"<w:tab\s*/>", " ", p)
    parts = re.findall(r"<w:t[^>]*>([^<]*)</w:t>|(\n)", p)
    text = "".join(a or b for a, b in parts)
    text = html.unescape(text)
    text = re.sub(r"\*(\S[^*]*?)\*", r"\1", text)
    return text.strip("\r ")


z = zipfile.ZipFile(SRC)
xml = z.read("word/document.xml").decode("utf8")

blocks = []
for p in re.findall(r"<w:p[ >].*?</w:p>", xml, flags=re.S):
    m = re.search(r'<w:pStyle w:val="([^"]+)"', p)
    style = m.group(1) if m else ""
    text = para_text(p)
    if text.strip():
        blocks.append((style, text))

articles = []
category = "Get started"
current = None
started = False

for style, text in blocks:
    if style == "Heading2" and not started and text == "Welcome to Phause":
        started = True
    if not started:
        continue
    if style == "Heading1":
        category = text.split("—")[-1].strip() if "—" in text else text
        category = category[0].upper() + category[1:]
        current = None
        continue
    if style == "Heading2":
        if text in SKIP_H2:
            current = None
            continue
        title = re.sub(r"^\d+\.\s*", "", text)
        current = {"title": title, "category": category, "blocks": []}
        articles.append(current)
        continue
    if current is None:
        continue
    current["blocks"].append((style, text))


def split_label(text, sep_list=(": ", " — "), max_words=5):
    best = None
    for sep in sep_list:
        i = text.find(sep)
        if i > 0 and (best is None or i < best[0]):
            best = (i, sep)
    if best:
        label = text[: best[0]]
        if len(label.split()) <= max_words and "." not in label:
            return label.strip(), text[best[0] + len(best[1]):].strip()
    return "", text


NOTE_RE = re.compile(r"^(Important\b|Current-build limitation|A note about)")
OL_RE = re.compile(r"^\d+\.\s+")


def to_items(blks, is_glossary=False):
    items = []
    for idx, (style, text) in enumerate(blks):
        if style == "CodeBlock":
            items.append({"label": "", "text": text, "kind": "code"})
        elif style == "ListBullet":
            if text.startswith("☐"):
                items.append({"label": "", "text": text.lstrip("☐ ").strip(), "kind": "check"})
            else:
                label, body = split_label(text)
                items.append({"label": label, "text": body, "kind": "bullet"})
        elif OL_RE.match(text):
            items.append({"label": "", "text": OL_RE.sub("", text).strip(), "kind": "number"})
        elif NOTE_RE.match(text):
            label, body = split_label(text, sep_list=(": ",), max_words=6)
            items.append({"label": label, "text": body, "kind": "note"})
        elif is_glossary and " — " in text:
            label, body = split_label(text, sep_list=(" — ",), max_words=6)
            items.append({"label": label, "text": body, "kind": "bullet"})
        elif len(text) <= 45 and not re.search(r"[.:;?!]$", text) and idx + 1 < len(blks):
            items.append({"label": "", "text": text, "kind": "h"})
        else:
            items.append({"label": "", "text": text, "kind": "p"})
    return items


def words(items):
    return sum(len((i["label"] + " " + i["text"]).split()) for i in items)


seed = []
used_slugs = set()
for position, art in enumerate(articles):
    slug = slugify(art["title"])
    assert slug not in used_slugs, "duplicate slug " + slug
    used_slugs.add(slug)

    head, steps_raw = [], []
    cur = None
    for style, text in art["blocks"]:
        if style == "Heading3":
            cur = {"title": text, "blocks": []}
            steps_raw.append(cur)
        elif cur is None:
            head.append((style, text))
        else:
            cur["blocks"].append((style, text))

    is_glossary = slug == "glossary"
    intro = ""
    rest = head
    if head and head[0][0] == "" and not NOTE_RE.match(head[0][1]) and not (is_glossary and " — " in head[0][1]):
        intro = head[0][1]
        rest = head[1:]

    steps = []
    if rest:
        steps.append({"title": "Overview", "intro": "", "image": "", "caption": "", "items": to_items(rest, is_glossary)})
    for s in steps_raw:
        steps.append({"title": s["title"], "intro": "", "image": "", "caption": "", "items": to_items(s["blocks"], is_glossary)})

    total_words = len(intro.split()) + sum(words(s["items"]) for s in steps)
    assert slug in SUMMARIES, "missing summary for " + slug
    seed.append({
        "slug": slug,
        "title": art["title"],
        "category": art["category"],
        "summary": SUMMARIES[slug],
        "intro": intro,
        "steps": steps,
        "bestPractices": [],
        "tipTitle": "",
        "tipText": "",
        "videoUrl": VIDEOS.get(slug, ""),
        "readMinutes": max(1, round(total_words / 200)),
        "position": (position + 1) * 10,
    })

with open(OUT, "w", encoding="utf8") as f:
    f.write("// GENERATED by scripts/build-docs-content.py from Phause_Customer_User_Guide.docx.\n")
    f.write("// Default documentation shipped with the code. Inserted by the seeder (only when an article\n")
    f.write("// with the same slug does not exist yet) and then managed in the CMS.\n")
    f.write('import type { DocSeed } from "./docs-types";\n\n')
    f.write("export const DOCS_SEED: DocSeed[] = ")
    f.write(json.dumps(seed, ensure_ascii=False, indent=2))
    f.write(";\n")

n_items = sum(len(s["items"]) for a in seed for s in a["steps"])
print(f"{len(seed)} articles, {sum(len(a['steps']) for a in seed)} sections, {n_items} items -> {OUT}")
