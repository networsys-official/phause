"use client";

import { useRef, useState } from "react";

type Kind = "video" | "image";
type LibraryItem = { id: string; title: string; filename: string; mimeType: string; size: number | null; src: string };
const isShipped = (item: LibraryItem) => item.id.startsWith("static:");

const inputCls =
  "w-full rounded-lg border border-white/10 bg-slate-950/70 px-3 py-2 text-sm text-white placeholder:text-slate-500 transition focus:border-cyan-400/70 focus:outline-none focus:ring-2 focus:ring-cyan-400/20";
const btnCls =
  "inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40";

const LIMITS = { video: 25, image: 5 } as const;
const ACCEPT = { video: "video/mp4,video/webm", image: "image/png,image/jpeg,image/webp,image/gif" } as const;

function uploadFile(file: File, kind: Kind, onProgress: (pct: number) => void): Promise<{ src: string }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/cms/docs/upload");
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText);
        if (xhr.status < 300 && data.success) resolve(data);
        else reject(new Error(data.message ?? `Upload failed (${xhr.status})`));
      } catch {
        reject(new Error(xhr.status === 413 ? "The server rejected this file as too large." : `Upload failed (${xhr.status})`));
      }
    };
    xhr.onerror = () => reject(new Error("Network error. Please try again."));
    const form = new FormData();
    form.append("file", file);
    form.append("kind", kind);
    xhr.send(form);
  });
}

export function MediaField({
  kind,
  value,
  onChange,
  placeholder,
}: {
  kind: Kind;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [library, setLibrary] = useState<LibraryItem[] | null>(null);
  const [libraryError, setLibraryError] = useState("");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [total, setTotal] = useState<number | null>(null);
  const [preview, setPreview] = useState<LibraryItem | null>(null);
  const requestId = useRef(0);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setError("");
    if (file.size > LIMITS[kind] * 1024 * 1024) {
      setError(`This file is ${(file.size / 1024 / 1024).toFixed(1)} MB. The limit is ${LIMITS[kind]} MB.`);
      return;
    }
    setProgress(0);
    try {
      const result = await uploadFile(file, kind, setProgress);
      onChange(result.src);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setProgress(null);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const loadLibrary = async (q: string, offset: number) => {
    const id = ++requestId.current;
    setLoading(true);
    setLibraryError("");
    try {
      const response = await fetch(`/api/cms/docs/upload?kind=${kind}&q=${encodeURIComponent(q)}&offset=${offset}`);
      const data = await response.json();
      if (id !== requestId.current) return;
      if (!response.ok || !data.success) throw new Error(data.message ?? "Could not load files");
      setLibrary((prev) => (offset === 0 ? data.items : [...(prev ?? []), ...data.items]));
      setHasMore(Boolean(data.hasMore));
      setTotal(typeof data.total === "number" ? data.total : null);
    } catch (err) {
      if (id === requestId.current) setLibraryError(err instanceof Error ? err.message : "Could not load files");
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  };

  const openLibrary = () => {
    setLibraryOpen(true);
    setLibrary(null);
    setPreview(null);
    setQuery("");
    void loadLibrary("", 0);
  };

  const onSearch = (value: string) => {
    setQuery(value);
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => void loadLibrary(value.trim(), 0), 300);
  };

  const loadMore = () => void loadLibrary(query.trim(), (library ?? []).filter((item) => !isShipped(item)).length);

  const closeLibrary = () => {
    clearTimeout(searchTimer.current);
    requestId.current += 1;
    setLibraryOpen(false);
  };

  const uploading = progress !== null;

  return (
    <div>
      <input className={inputCls} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <input ref={fileRef} type="file" accept={ACCEPT[kind]} className="hidden" onChange={(e) => void pick(e.target.files?.[0])} />
        <button type="button" className={btnCls} disabled={uploading} onClick={() => fileRef.current?.click()}>
          {uploading ? `Uploading… ${progress}%` : kind === "video" ? "Upload video from device" : "Upload image from device"}
        </button>
        <button type="button" className={btnCls} disabled={uploading} onClick={() => void openLibrary()}>Choose from library</button>
        {value ? <button type="button" className={btnCls} disabled={uploading} onClick={() => onChange("")}>Remove</button> : null}
        <span className="text-[11px] text-slate-500">
          {kind === "video" ? "MP4 or WebM, up to 25 MB" : "PNG, JPG, WebP or GIF, up to 5 MB"}
        </span>
      </div>
      {uploading ? (
        <div className="mt-2 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-white/10">
          <div className="h-full bg-cyan-400 transition-all" style={{ width: `${progress}%` }} />
        </div>
      ) : null}
      {error ? <p className="mt-2 text-xs text-red-300" role="alert">{error}</p> : null}

      {libraryOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" role="dialog" aria-modal="true">
          <div className="flex max-h-[88vh] w-full max-w-4xl flex-col rounded-2xl border border-white/10 bg-slate-900 shadow-2xl">
            <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
              <h3 className="text-sm font-semibold text-white">
                {kind === "video" ? "Video library" : "Image library"}
                {total !== null ? <span className="ml-2 text-xs font-normal text-slate-500">{total} {total === 1 ? "file" : "files"}</span> : null}
              </h3>
              <button type="button" className={btnCls} onClick={closeLibrary}>Close</button>
            </div>
            <div className="grid min-h-0 flex-1 gap-0 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
              <div className="flex min-h-0 flex-col border-b border-white/10 md:border-b-0 md:border-r">
                <div className="p-3">
                  <input className={inputCls} placeholder="Search by name…" aria-label="Search files" value={query} onChange={(e) => onSearch(e.target.value)} />
                </div>
                <div className="min-h-[200px] flex-1 space-y-1.5 overflow-y-auto px-3 pb-3">
                  {libraryError ? <p className="text-sm text-red-300">{libraryError}</p> : null}
                  {!library && !libraryError ? <p className="text-sm text-slate-400">Loading…</p> : null}
                  {library && library.length === 0 ? <p className="py-8 text-center text-sm text-slate-400">{query ? "No files match your search." : "Nothing uploaded yet. Use “Upload from device”."}</p> : null}
                  {library?.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setPreview(item)}
                      className={`w-full rounded-xl border px-3 py-2 text-left transition ${preview?.id === item.id ? "border-cyan-400/60 bg-cyan-500/10" : "border-white/10 bg-slate-950/60 hover:border-cyan-400/40"}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-medium text-slate-100">{item.title}</span>
                        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${isShipped(item) ? "bg-cyan-500/15 text-cyan-200" : "bg-slate-500/20 text-slate-300"}`}>{isShipped(item) ? "Shipped" : "Uploaded"}</span>
                      </div>
                      <div className="truncate text-xs text-slate-500">{item.size ? `${(item.size / 1024 / 1024).toFixed(1)} MB` : item.mimeType}</div>
                    </button>
                  ))}
                  {hasMore ? <button type="button" className={`${btnCls} w-full justify-center`} disabled={loading} onClick={loadMore}>{loading ? "Loading…" : "Load more"}</button> : null}
                </div>
              </div>
              <div className="flex min-h-[260px] flex-col p-4">
                {preview ? (
                  <>
                    <div className="overflow-hidden rounded-xl border border-white/10 bg-black">
                      {kind === "video" ? (
                        <video key={preview.src} src={preview.src} controls preload="metadata" className="aspect-video w-full" />
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={preview.src} alt={preview.title} className="aspect-video w-full object-contain" />
                      )}
                    </div>
                    <div className="mt-3 truncate text-sm font-semibold text-white">{preview.title}</div>
                    
                    <button type="button" className="mt-4 w-fit rounded-lg bg-cyan-500 px-5 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-400" onClick={() => { onChange(preview.src); closeLibrary(); }}>
                      {kind === "video" ? "Use this video" : "Use this image"}
                    </button>
                  </>
                ) : (
                  <div className="flex flex-1 items-center justify-center text-center text-sm text-slate-500">Click a file on the left to preview it here.</div>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
