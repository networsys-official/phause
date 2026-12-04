"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";

import { PageForm, type PageFormValue } from "@/components/cms/PageForm";

export type PageRow = {
  id: string;
  slug: string;
  title: string;
  status: string;
  version: number;
  updatedAt: string;
  inHeader: boolean;
  inFooter: boolean;
  isSystem: boolean;
};

type Filter = "all" | "published" | "draft" | "menu" | "nomenu";

const inputCls = "w-full rounded-lg border border-white/10 bg-slate-950/70 px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400/70 focus:outline-none focus:ring-2 focus:ring-cyan-400/20";
const ghostBtn = "rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40";

const livePath = (slug: string) => (slug === "home" ? "/" : `/${slug}`);
const slugify = (text: string) => text.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 120);

function Badge({ tone, text }: { tone: "green" | "amber" | "slate" | "cyan"; text: string }) {
  const cls = {
    green: "bg-emerald-500/15 text-emerald-300",
    amber: "bg-amber-500/15 text-amber-300",
    slate: "bg-slate-500/20 text-slate-300",
    cyan: "bg-cyan-500/15 text-cyan-200",
  }[tone];
  return <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${cls}`}>{text}</span>;
}

async function postJson(url: string, method: string, body: Record<string, unknown>) {
  const response = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = (await response.json().catch(() => ({}))) as { message?: string; page?: { slug?: string; status?: string; version?: number } };
  if (!response.ok) throw new Error(data.message ?? "Request failed");
  return data;
}

export function PagesManager({ initialRows, canManage }: { initialRows: PageRow[]; canManage: boolean }) {
  const router = useRouter();
  const createView = useSearchParams().get("view") === "create";
  const [rows, setRows] = useState<PageRow[]>(initialRows);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  const flash = (tone: "ok" | "error", text: string) => {
    setToast({ tone, text });
    setTimeout(() => setToast(null), tone === "error" ? 7000 : 2500);
  };

  const counts = useMemo(() => ({
    published: rows.filter((r) => r.status === "PUBLISHED").length,
    draft: rows.filter((r) => r.status !== "PUBLISHED").length,
    menu: rows.filter((r) => r.inHeader || r.inFooter).length,
    nomenu: rows.filter((r) => !r.inHeader && !r.inFooter).length,
  }), [rows]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (filter === "published" && row.status !== "PUBLISHED") return false;
      if (filter === "draft" && row.status === "PUBLISHED") return false;
      if (filter === "menu" && !row.inHeader && !row.inFooter) return false;
      if (filter === "nomenu" && (row.inHeader || row.inFooter)) return false;
      return !q || `${row.title} ${row.slug}`.toLowerCase().includes(q);
    });
  }, [rows, query, filter]);

  const setStatus = async (row: PageRow, status: "PUBLISHED" | "DRAFT") => {
    if (busyId) return;
    if (status === "DRAFT" && !window.confirm(`Unpublish "${row.title}"? It will disappear from the site and from the menus until you publish it again.`)) return;
    setBusyId(row.id);
    try {
      const data = await postJson("/api/cms/pages/status", "POST", { id: row.id, status, version: row.version });
      setRows((prev) => prev.map((item) => (item.id === row.id ? { ...item, status, version: data.page?.version ?? item.version + 1, updatedAt: new Date().toISOString() } : item)));
      flash("ok", status === "PUBLISHED" ? "Page published" : "Page unpublished");
      router.refresh();
    } catch (error) {
      flash("error", error instanceof Error ? error.message : "Status change failed");
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (row: PageRow) => {
    if (busyId || row.isSystem) return;
    const extra = row.inHeader || row.inFooter ? " Its menu and footer links will be removed too." : "";
    if (!window.confirm(`Delete the page "${row.title}"?${extra}`)) return;
    setBusyId(row.id);
    try {
      await postJson("/api/cms/pages", "DELETE", { slug: row.slug });
      setRows((prev) => prev.filter((item) => item.id !== row.id));
      flash("ok", `Deleted ${row.title}`);
      router.refresh();
    } catch (error) {
      flash("error", error instanceof Error ? error.message : "Delete failed");
    } finally {
      setBusyId(null);
    }
  };

  const createPage = async (value: PageFormValue) => {
    const hero = { type: "hero", order: 0, props: { title: value.title, eyebrow: "", description: "", ctaPrimary: "", ctaPrimaryHref: "" } };
    const blocks =
      value.starter === "BLANK" ? [hero]
      : value.starter === "HERO_TEXT_CTA"
        ? [hero, { type: "richText", order: 1, props: { title: "", description: "" } }, { type: "cta", order: 2, props: { title: "", description: "", buttonText: "", buttonLink: "" } }]
        : [hero, { type: "richText", order: 1, props: { title: "", description: "" } }];

    const data = await postJson("/api/cms/pages", "POST", {
      title: value.title,
      slug: slugify(value.slug || value.title),
      status: value.status,
      starter: value.starter,
      showInHeader: value.showInHeader,
      headerLabel: value.headerLabel || value.title,
      headerPosition: value.headerPosition,
      showInFooter: value.showInFooter,
      footerGroup: value.footerGroup,
      footerLabel: value.footerLabel || value.title,
      footerPosition: value.footerPosition,
      blocks,
      seo: { title: value.seoTitle || value.title, description: value.seoDescription || null },
    });
    if (!data.page?.slug) throw new Error("The server did not confirm that the page was created.");
    router.push(`/cms/pages/${data.page.slug}`);
  };

  const filters: Array<[Filter, string]> = [
    ["all", `All (${rows.length})`],
    ["published", `Published (${counts.published})`],
    ["draft", `Draft (${counts.draft})`],
    ["menu", `In menu (${counts.menu})`],
    ["nomenu", `Not in menu (${counts.nomenu})`],
  ];

  return (
    <div className="space-y-6">
      {createView ? (
        <section className="rounded-2xl border border-white/10 bg-slate-900/60 p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white">Create a page</h2>
            <button type="button" onClick={() => router.push("/studio/pages")} className="text-sm text-slate-300 hover:text-white">Close</button>
          </div>
          <PageForm existingSlugs={rows.map((row) => row.slug)} onSubmit={async (value) => { await createPage(value); }} />
        </section>
      ) : null}

      <section className="rounded-2xl border border-white/10 bg-slate-900/60">
        <div className="space-y-3 border-b border-white/10 p-4">
          <div className="flex flex-wrap items-center gap-3">
            <input className={`${inputCls} max-w-sm`} placeholder="Search title or address…" aria-label="Search pages" value={query} onChange={(e) => setQuery(e.target.value)} />
            {canManage && !createView ? (
              <button type="button" onClick={() => router.push("/studio/pages?view=create")} className="ml-auto rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-400">Add page</button>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {filters.map(([value, label]) => (
              <button key={value} type="button" onClick={() => setFilter(value)} className={`rounded-full border px-2.5 py-1 text-[11px] font-medium ${filter === value ? "border-cyan-400/50 bg-cyan-500/15 text-cyan-100" : "border-white/10 text-slate-400 hover:text-white"}`}>{label}</button>
            ))}
          </div>
        </div>

        <div className="space-y-2 p-3">
          {visible.map((row) => (
            <div key={row.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-slate-950/60 px-4 py-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="truncate font-semibold text-white">{row.title}</span>
                  <Badge tone={row.status === "PUBLISHED" ? "green" : "amber"} text={row.status.toLowerCase()} />
                  {row.inHeader ? <Badge tone="cyan" text="Top menu" /> : null}
                  {row.inFooter ? <Badge tone="cyan" text="Footer" /> : null}
                  {row.isSystem ? <Badge tone="slate" text="System" /> : null}
                </div>
                <div className="mt-0.5 text-xs text-slate-500"><span className="text-cyan-300">/{row.slug}</span> · updated {row.updatedAt.slice(0, 10)}</div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => router.push(`/cms/pages/${row.slug}`)} className="rounded-full border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 text-xs font-medium text-cyan-200">Edit</button>
                {row.status === "PUBLISHED" ? <Link href={livePath(row.slug)} target="_blank" className={ghostBtn}>View live</Link> : null}
                {canManage ? (
                  row.status === "PUBLISHED"
                    ? <button type="button" className={ghostBtn} disabled={busyId === row.id || row.slug === "home"} title={row.slug === "home" ? "The home page must stay published" : undefined} onClick={() => void setStatus(row, "DRAFT")}>Unpublish</button>
                    : <button type="button" className={ghostBtn} disabled={busyId === row.id} onClick={() => void setStatus(row, "PUBLISHED")}>Publish</button>
                ) : null}
                {canManage ? (
                  <button type="button" disabled={busyId === row.id || row.isSystem} title={row.isSystem ? "System pages cannot be deleted" : undefined} onClick={() => void remove(row)} className="rounded-full border border-red-500/40 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-200 disabled:cursor-not-allowed disabled:opacity-40">Delete</button>
                ) : null}
              </div>
            </div>
          ))}
          {visible.length === 0 ? <p className="p-8 text-center text-sm text-slate-500">No pages match.</p> : null}
        </div>
      </section>

      {toast ? <div role="status" className={`fixed bottom-6 right-6 z-50 max-w-sm rounded-xl border px-4 py-3 text-sm shadow-2xl ${toast.tone === "error" ? "border-red-500/40 bg-red-950/90 text-red-100" : "border-emerald-400/30 bg-slate-900/95 text-emerald-200"}`}>{toast.text}</div> : null}
    </div>
  );
}
