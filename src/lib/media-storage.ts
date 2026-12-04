import { createHash, randomUUID } from "node:crypto";
import { mkdir, rename, stat, writeFile } from "node:fs/promises";
import path from "node:path";

/** Large files (videos) live on disk. The database row keeps only a short key such as file:ab/<sha256>.mp4. */
const EXT: Record<string, string> = { "video/mp4": "mp4", "video/webm": "webm" };
const TYPE: Record<string, string> = { mp4: "video/mp4", webm: "video/webm" };
const KEY_RE = /^file:([a-f0-9]{2})\/([a-f0-9]{64})\.(mp4|webm)$/;

export const uploadRoot = () => path.resolve(process.env.UPLOAD_DIR || path.join(process.cwd(), "uploads"));

export const isMediaKey = (value: string) => KEY_RE.test(value);

/** Maps a key to its file. Anything that is not a well-formed key returns null, so paths cannot escape the folder. */
export function mediaPath(key: string): string | null {
  const match = KEY_RE.exec(key);
  if (!match) return null;
  return path.join(uploadRoot(), match[1], `${match[2]}.${match[3]}`);
}

export async function saveMediaFile(bytes: Buffer, mimeType: string): Promise<string> {
  const ext = EXT[mimeType];
  if (!ext) throw new Error("Unsupported file type");
  const hash = createHash("sha256").update(bytes).digest("hex");
  const key = `file:${hash.slice(0, 2)}/${hash}.${ext}`;
  const full = mediaPath(key) as string;

  try {
    if ((await stat(full)).isFile()) return key;
  } catch {
    // not stored yet
  }
  await mkdir(path.dirname(full), { recursive: true });
  const temp = `${full}.${randomUUID()}.tmp`;
  await writeFile(temp, bytes);
  await rename(temp, full);
  return key;
}

export async function mediaFileInfo(key: string): Promise<{ path: string; size: number; type: string } | null> {
  const full = mediaPath(key);
  if (!full) return null;
  try {
    const info = await stat(full);
    if (!info.isFile()) return null;
    return { path: full, size: info.size, type: TYPE[key.slice(key.lastIndexOf(".") + 1)] };
  } catch {
    return null;
  }
}
