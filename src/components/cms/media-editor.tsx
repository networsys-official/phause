"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

type MediaRecord = {
  id: string;
  title: string;
  altText?: string | null;
  caption?: string | null;
  url: string;
  mimeType: string;
  size?: number | null;
  width?: number | null;
  height?: number | null;
  tags?: string[] | null;
};

const MEDIA_MAX_BYTES = 5 * 1024 * 1024;
const MEDIA_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];

function formatBytes(bytes?: number | null) {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function readDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new Error("We couldn't read this file."));
    reader.readAsDataURL(file);
  });
}

function readSize(dataUrl: string) {
  return new Promise<{ width: number; height: number }>((resolve) => {
    const img = new window.Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve({ width: 0, height: 0 });
    img.src = dataUrl;
  });
}

function guessType(url: string) {
  const clean = url.split("?")[0].toLowerCase();
  if (clean.endsWith(".png")) return "image/png";
  if (clean.endsWith(".jpg") || clean.endsWith(".jpeg")) return "image/jpeg";
  if (clean.endsWith(".webp")) return "image/webp";
  if (clean.endsWith(".gif")) return "image/gif";
  return "";
}

function cleanLink(raw: string) {
  try {
    const url = new URL(raw);
    if (/(^|\.)google\./i.test(url.hostname) && url.pathname.startsWith("/imgres")) {
      const real = url.searchParams.get("imgurl");
      if (real) return real;
    }
  } catch {
    // not a valid link, handled by the caller
  }
  return raw;
}

function dataUrlToFile(raw: string, index: number): File | null {
  const match = /^data:(image\/(?:png|jpe?g|webp|gif));base64,([A-Za-z0-9+/=_\s-]+)$/i.exec(raw.trim());
  if (!match) return null;
  try {
    const type = match[1].toLowerCase().replace("image/jpg", "image/jpeg");
    const binary = atob(match[2].replace(/\s/g, "").replace(/-/g, "+").replace(/_/g, "/"));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    const ext = type.split("/")[1].replace("jpeg", "jpg");
    return new File([bytes], `pasted-image-${index}.${ext}`, { type });
  } catch {
    return null;
  }
}

function shortLink(link: string) {
  return link.length > 45 ? `${link.slice(0, 42)}...` : link;
}

async function resolveImage(
  link: string,
): Promise<{ ok: true; imageUrl: string; mimeType: string } | { ok: false; message: string }> {
  try {
    const response = await fetch("/api/media/resolve", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: link }),
    });
    const data = (await response.json().catch(() => ({}))) as { imageUrl?: string; mimeType?: string; message?: string };
    if (response.ok && data.imageUrl && data.mimeType) return { ok: true, imageUrl: data.imageUrl, mimeType: data.mimeType };
    return { ok: false, message: data.message ?? "could not be read. Please check the link and try again." };
  } catch {
    return { ok: false, message: "could not be checked. Check your internet connection and try again." };
  }
}

type MediaUsage = { type: string; name: string; place: string; href: string };

async function mediaRequest(method: string, body: Record<string, unknown>) {
  const response = await fetch("/api/media", {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await response.json().catch(() => ({}))) as { message?: string; code?: string; duplicate?: boolean; usages?: MediaUsage[] };
  return { ok: response.ok, status: response.status, data };
}

function MediaEditorInner({
  media,
  confirmInUse,
}: {
  media: MediaRecord[];
  confirmInUse: (title: string, usages: MediaUsage[]) => Promise<boolean>;
}) {
  const searchParams = useSearchParams();
  const view = searchParams.get("view");
  const [items, setItems] = useState<MediaRecord[]>(media);
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  type PanelName = "none" | "upload" | "import";
  const viewPanel: PanelName = view === "import" ? "import" : view === "upload" || view === "bulk" ? "upload" : "none";
  const [panelChoice, setPanelChoice] = useState<{ view: string | null; panel: PanelName } | null>(null);
  const panel: PanelName = panelChoice && panelChoice.view === view ? panelChoice.panel : viewPanel;
  function setPanel(next: PanelName) {
    setPanelChoice({ view, panel: next });
  }
  const [importText, setImportText] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [manualLink, setManualLink] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState({ title: "", altText: "", caption: "" });

  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(""), 1000);
    return () => window.clearTimeout(timer);
  }, [message]);

  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(""), 1000);
    return () => window.clearTimeout(timer);
  }, [message]);

  async function refresh() {
    try {
      const response = await fetch("/api/media", { cache: "no-store" });
      const data = await response.json();
      if (response.ok && Array.isArray(data?.media)) setItems(data.media);
    } catch {
      // keep the current list
    }
  }

  async function uploadFiles(files: File[]) {
    if (!files.length) return;
    setBusy(true);
    setError("");
    setMessage("");
    let added = 0;
    let reused = 0;
    const problems: string[] = [];

    for (const file of files) {
      if (file.size === 0) {
        problems.push(`${file.name}: empty (0 KB), skipped.`);
        continue;
      }
      if (!MEDIA_TYPES.includes(file.type)) {
        problems.push(`${file.name}: only PNG, JPG, WebP or GIF images are supported.`);
        continue;
      }
      if (file.size > MEDIA_MAX_BYTES) {
        problems.push(`${file.name}: larger than 5 MB.`);
        continue;
      }
      try {
        const dataUrl = await readDataUrl(file);
        const dims = await readSize(dataUrl);
        const result = await mediaRequest("POST", {
          title: file.name.replace(/\.[^.]+$/, ""),
          filename: file.name,
          mimeType: file.type,
          size: file.size,
          url: dataUrl,
          width: dims.width,
          height: dims.height,
        });
        if (!result.ok) problems.push(`${file.name}: ${result.data.message ?? "upload failed."}`);
        else if (result.data.duplicate) reused += 1;
        else added += 1;
      } catch (uploadError) {
        problems.push(`${file.name}: ${uploadError instanceof Error ? uploadError.message : "upload failed."}`);
      }
    }

    await refresh();
    const parts: string[] = [];
    if (added) parts.push(`${added} file${added === 1 ? "" : "s"} uploaded`);
    if (reused) parts.push(`${reused} already in the library`);
    if (parts.length) setMessage(`${parts.join(", ")}.`);
    if (problems.length) setError(problems.join("\n"));
    setBusy(false);
  }

  async function importLinks() {
    const links = importText.split(/\s+/).map((link) => link.trim()).filter(Boolean);
    if (!links.length) {
      setError("Paste at least one image link.");
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    let added = 0;
    const problems: string[] = [];

    const dataFiles: File[] = [];
    const webLinks: string[] = [];
    for (const rawLink of links) {
      if (/^data:/i.test(rawLink.trim())) {
        const file = dataUrlToFile(rawLink, dataFiles.length + 1);
        if (file) dataFiles.push(file);
        else problems.push(`"${shortLink(rawLink)}" is not a PNG, JPG, WebP or GIF image. Use "Upload images" instead.`);
      } else {
        webLinks.push(rawLink);
      }
    }
    if (dataFiles.length) {
      await uploadFiles(dataFiles);
      setBusy(true);
      added += dataFiles.length;
    }

    for (const rawLink of webLinks) {
      let link = cleanLink(rawLink);
      const label = shortLink(rawLink);
      if (!/^https?:\/\//i.test(link)) {
        problems.push(`"${label}" is not a web link. Paste the full address starting with https://`);
        continue;
      }
      let mimeType = guessType(link);
      if (!mimeType) {
        const found = await resolveImage(link);
        if (!found.ok) {
          problems.push(`"${label}" ${found.message}`);
          continue;
        }
        link = found.imageUrl;
        mimeType = found.mimeType;
      }
      let name = "image";
      try {
        name = decodeURIComponent(link.split("?")[0].split("/").pop() || "image");
      } catch {
        name = "image";
      }
      if (!/\.[a-z0-9]+$/i.test(name)) name += "." + mimeType.split("/")[1].replace("jpeg", "jpg");
      const result = await mediaRequest("POST", {
        title: name.replace(/\.[^.]+$/, ""),
        filename: name,
        mimeType,
        url: link,
      });
      if (result.ok) added += 1;
      else problems.push(`"${label}" could not be imported. ${result.data.message ?? "Please check the link and try again."}`);
    }

    await refresh();
    if (added) {
      setMessage(`${added} link${added === 1 ? "" : "s"} imported.`);
      setImportText("");
    }
    if (problems.length) setError(problems.join("\n"));
    setBusy(false);
  }

  async function saveEdit(id: string) {
    setError("");
    setMessage("");
    const result = await mediaRequest("PATCH", { id, ...editDraft });
    if (!result.ok) {
      setError(result.data.message ?? "We couldn't update this file.");
      return;
    }
    setItems((current) => current.map((item) => (item.id === id ? { ...item, ...editDraft } : item)));
    setEditingId(null);
    setMessage("Changes saved.");
  }

  async function removeItem(item: MediaRecord) {
    const check = (await fetch(`/api/media/usage?id=${encodeURIComponent(item.id)}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null)) as { usages?: MediaUsage[] } | null;
    const usages = check?.usages ?? [];
    if (usages.length > 0) {
      if (!(await confirmInUse(item.title, usages))) return;
    } else if (!window.confirm(`Delete "${item.title}"?`)) {
      return;
    }
    setError("");
    setMessage("");
    let result = await mediaRequest("DELETE", { id: item.id, force: usages.length > 0 });
    if (result.status === 409 && result.data.code === "IN_USE") {
      if (!(await confirmInUse(item.title, result.data.usages ?? []))) return;
      result = await mediaRequest("DELETE", { id: item.id, force: true });
    }
    if (!result.ok) {
      setError(result.data.message ?? "We couldn't delete this file.");
      return;
    }
    setItems((current) => current.filter((entry) => entry.id !== item.id));
    setMessage("File deleted.");
  }

  async function copyUrl(item: MediaRecord) {
    let link = item.url;
    if (link.startsWith("data:")) link = `${window.location.origin}/api/media/file/${item.id}`;
    else if (link.startsWith("/")) link = `${window.location.origin}${link}`;
    setError("");
    try {
      await navigator.clipboard.writeText(link);
      setManualLink("");
      setMessage("Link copied. Paste it anywhere you need the image.");
    } catch {
      setMessage("");
      setManualLink(link);
    }
  }

  const needle = query.trim().toLowerCase();
  const visible = items.filter((item) => {
    const matchesType = typeFilter === "ALL" || item.mimeType === typeFilter;
    const matchesText = !needle || `${item.title} ${item.altText ?? ""} ${item.caption ?? ""}`.toLowerCase().includes(needle);
    return matchesType && matchesText;
  });

  const inputClass = "w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white outline-none focus:border-cyan-500/60";
  const buttonClass = "rounded-lg border border-white/15 px-2.5 py-1.5 text-xs text-white hover:border-cyan-400/40";

  return (
    <div className="rounded-3xl border border-white/10 bg-slate-900/80 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-white">
          Media <span className="ml-2 text-sm font-normal text-slate-400">{items.length} files</span>
        </h2>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setPanel(panel === "upload" ? "none" : "upload")} className="rounded-lg border border-cyan-400/40 bg-cyan-500/10 px-3 py-1.5 text-sm text-cyan-200">Upload images</button>
          <button type="button" onClick={() => setPanel(panel === "import" ? "none" : "import")} className="rounded-lg border border-white/15 px-3 py-1.5 text-sm text-white">Import from links</button>
        </div>
      </div>

      {panel === "upload" ? (
        <div className="mt-4 rounded-2xl border border-dashed border-cyan-400/40 bg-slate-950 p-6 text-center">
          <label className="inline-flex cursor-pointer items-center rounded-xl bg-cyan-400 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-cyan-300">
            {busy ? "Uploading..." : "Choose images"}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              multiple
              disabled={busy}
              className="hidden"
              onChange={(event) => {
                const files = Array.from(event.target.files ?? []);
                event.target.value = "";
                void uploadFiles(files);
              }}
            />
          </label>
          <p className="mt-3 text-xs text-slate-400">You can select several images at once. PNG, JPG, WebP or GIF, up to 5 MB each.</p>
        </div>
      ) : null}

      {panel === "import" ? (
        <div className="mt-4 rounded-2xl border border-white/10 bg-slate-950 p-4">
          <label className="block text-sm text-slate-300">
            Image links (one per line)
            <textarea value={importText} onChange={(event) => setImportText(event.target.value)} rows={4} placeholder="https://example.com/photo.jpg" className={`${inputClass} mt-1`} />
          </label>
          <p className="mt-2 text-xs text-slate-400">The images stay on their original website. We only save the link, so make sure you have the right to use them.</p>
          <button type="button" disabled={busy} onClick={() => void importLinks()} className="mt-3 rounded-xl bg-cyan-400 px-4 py-2 text-sm font-semibold text-slate-950 disabled:opacity-60">
            {busy ? "Importing..." : "Import links"}
          </button>
        </div>
      ) : null}

      {message ? <div role="status" className="mt-4 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-100">{message}</div> : null}
      {error ? <div role="alert" className="mt-4 whitespace-pre-line break-words rounded-xl border border-rose-400/30 bg-rose-400/10 px-4 py-3 text-sm text-rose-100">{error}</div> : null}

      {manualLink ? (
        <div className="mt-4 rounded-xl border border-cyan-400/30 bg-cyan-400/10 px-4 py-3 text-sm text-cyan-100">
          Your browser blocked automatic copying. Select the link below and press Ctrl+C.
          <input readOnly value={manualLink} onFocus={(event) => event.currentTarget.select()} className={`${inputClass} mt-2`} />
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-3">
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by name or description..." className={`${inputClass} sm:w-72`} />
        <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)} className={`${inputClass} sm:w-44`}>
          <option value="ALL">All types</option>
          <option value="image/png">PNG</option>
          <option value="image/jpeg">JPG</option>
          <option value="image/webp">WebP</option>
          <option value="image/gif">GIF</option>
        </select>
      </div>

      {visible.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-white/15 px-6 py-12 text-center text-sm text-slate-400">
          {items.length === 0 ? "No files yet. Use \"Upload images\" to add your first one." : "No files match your search."}
        </div>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((item) => (
            <div key={item.id} className="overflow-hidden rounded-2xl border border-white/10 bg-slate-950">
              <div className="flex h-40 items-center justify-center bg-slate-900">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.url} alt={item.altText || item.title} loading="lazy" className="h-full w-full object-cover" />
              </div>
              <div className="space-y-2 p-3">
                {editingId === item.id ? (
                  <div className="space-y-2">
                    <input aria-label="Title" value={editDraft.title} onChange={(event) => setEditDraft({ ...editDraft, title: event.target.value })} className={inputClass} />
                    <input aria-label="Image description" placeholder="Describe the image for screen readers" value={editDraft.altText} onChange={(event) => setEditDraft({ ...editDraft, altText: event.target.value })} className={inputClass} />
                    <input aria-label="Caption" placeholder="Caption" value={editDraft.caption} onChange={(event) => setEditDraft({ ...editDraft, caption: event.target.value })} className={inputClass} />
                    <div className="flex gap-2">
                      <button type="button" onClick={() => void saveEdit(item.id)} className="rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-slate-950">Save</button>
                      <button type="button" onClick={() => setEditingId(null)} className={buttonClass}>Cancel</button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="truncate font-semibold text-white" title={item.title}>{item.title}</div>
                    <div className="text-xs text-slate-400">
                      {item.mimeType.replace("image/", "").toUpperCase()}
                      {item.width && item.height ? ` · ${item.width}×${item.height}` : ""}
                      {item.size ? ` · ${formatBytes(item.size)}` : ""}
                    </div>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button type="button" onClick={() => void copyUrl(item)} className={buttonClass}>Copy link</button>
                      <button type="button" onClick={() => { setEditingId(item.id); setEditDraft({ title: item.title, altText: item.altText ?? "", caption: item.caption ?? "" }); }} className={buttonClass}>Edit</button>
                      <button type="button" onClick={() => void removeItem(item)} className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-xs text-rose-200 hover:bg-rose-500/20">Delete</button>
                    </div>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function MediaEditor({ media }: { media: MediaRecord[] }) {
  const [dialog, setDialog] = useState<{ title: string; usages: MediaUsage[]; resolve: (ok: boolean) => void } | null>(null);

  const confirmInUse = (title: string, usages: MediaUsage[]) =>
    new Promise<boolean>((resolve) => setDialog({ title, usages, resolve }));

  const close = (ok: boolean) => {
    dialog?.resolve(ok);
    setDialog(null);
  };

  return (
    <>
      <MediaEditorInner media={media} confirmInUse={confirmInUse} />
      {dialog ? (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4" onClick={() => close(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Image is in use"
            className="w-full max-w-md rounded-2xl border border-slate-700 bg-[#0b1218] p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 className="text-lg font-semibold text-white">This image is in use</h2>
            <p className="mt-1 text-sm text-slate-400">
              &ldquo;{dialog.title}&rdquo; is used in {dialog.usages.length} place{dialog.usages.length === 1 ? "" : "s"}. Deleting it may leave a broken image.
            </p>
            <ul className="mt-4 max-h-60 space-y-2 overflow-y-auto">
              {dialog.usages.map((use, index) => (
                <li key={`${use.href}-${use.place}-${index}`} className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-slate-100">{use.name}</div>
                    <div className="text-xs text-slate-400">{use.type} · {use.place}</div>
                  </div>
                  {use.href ? <a href={use.href} className="shrink-0 text-xs font-medium text-cyan-300 hover:text-cyan-200">Open</a> : null}
                </li>
              ))}
            </ul>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => close(false)} className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-sm text-slate-200 hover:bg-slate-800">Cancel</button>
              <button type="button" onClick={() => close(true)} className="rounded-lg border border-rose-500/40 bg-rose-500/15 px-4 py-2 text-sm font-semibold text-rose-100 hover:bg-rose-500/25">Delete anyway</button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
