"use client";

import { useRef, useState } from "react";

type Kind = "video" | "image";
type LibraryItem = { id: string; title: string; filename: string; mimeType: string; size: number | null; src: string };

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

  const openLibrary = async () => {
    setLibraryOpen(true);
    setLibrary(null);
    setLibraryError("");
    try {
      const response = await fetch(`/api/cms/docs/upload?kind=${kind}`);
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message ?? "Could not load files");
      setLibrary(data.items);
    } catch (err) {
      setLibraryError(err instanceof Error ? err.message : "Could not load files");
    }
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
          <div className="flex max-h-[80vh] w-full max-w-2xl flex-col rounded-2xl border border-white/10 bg-slate-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <h3 className="text-sm font-semibold text-white">{kind === "video" ? "Uploaded videos" : "Uploaded images"}</h3>
              <button type="button" className={btnCls} onClick={() => setLibraryOpen(false)}>Close</button>
            </div>
            <div className="overflow-y-auto p-4">
              {libraryError ? <p className="text-sm text-red-300">{libraryError}</p> : null}
              {!library && !libraryError ? <p className="text-sm text-slate-400">Loading…</p> : null}
              {library && library.length === 0 ? <p className="py-8 text-center text-sm text-slate-400">Nothing uploaded yet. Use “Upload from device”.</p> : null}
              <div className={kind === "image" ? "grid grid-cols-2 gap-3 sm:grid-cols-3" : "space-y-2"}>
                {library?.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => { onChange(item.src); setLibraryOpen(false); }}
                    className="overflow-hidden rounded-xl border border-white/10 bg-slate-950/60 text-left transition hover:border-cyan-400/60"
                  >
                    {kind === "image" ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.src} alt={item.title} loading="lazy" className="aspect-video w-full object-cover" />
                    ) : null}
                    <div className="px-3 py-2">
                      <div className="truncate text-sm font-medium text-slate-100">{item.title}</div>
                      <div className="text-xs text-slate-500">{item.size ? `${(item.size / 1024 / 1024).toFixed(1)} MB` : item.mimeType}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
