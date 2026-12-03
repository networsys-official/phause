/** Shared rules for every upload entry point, so empty or fake files never reach disk or the database. */

type Kind = "jpeg" | "png" | "gif" | "webp" | "bmp" | "ico" | "tiff" | "avif" | "svg";

const startsWith = (bytes: Uint8Array, signature: number[], offset = 0) =>
  signature.every((value, index) => bytes[offset + index] === value);

function detectImageKind(bytes: Uint8Array): Kind | null {
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "jpeg";
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47])) return "png";
  if (startsWith(bytes, [0x47, 0x49, 0x46, 0x38])) return "gif";
  if (startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) && startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8)) return "webp";
  if (startsWith(bytes, [0x42, 0x4d])) return "bmp";
  if (startsWith(bytes, [0x00, 0x00, 0x01, 0x00])) return "ico";
  if (startsWith(bytes, [0x49, 0x49, 0x2a, 0x00]) || startsWith(bytes, [0x4d, 0x4d, 0x00, 0x2a])) return "tiff";
  if (startsWith(bytes, [0x66, 0x74, 0x79, 0x70], 4)) return "avif"; // also covers HEIC
  const head = new TextDecoder().decode(bytes.slice(0, 512)).toLowerCase();
  if (head.includes("<svg")) return "svg";
  return null;
}

/** Returns an error message, or null when the file may continue. Works in the browser and on the server. */
export function checkUploadSize(file: { name: string; size: number }): string | null {
  if (!Number.isFinite(file.size) || file.size <= 0) {
    return `${file.name || "This file"} is empty (0 KB) and was not uploaded.`;
  }
  return null;
}

/**
 * Server-side content check. Empty data is always refused. Files declared as an image must start with
 * real image data. Other types, and image types not listed above, only get the empty check.
 */
export function checkUploadBytes(name: string, mimeType: string, data: ArrayBuffer | Uint8Array): string | null {
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
  if (bytes.byteLength === 0) return `${name || "This file"} is empty (0 KB) and was not uploaded.`;
  if (/^image\//i.test(mimeType) && detectImageKind(bytes) === null) {
    return `${name || "This file"} is not a valid image and was not uploaded.`;
  }
  return null;
}

/** Checks a data: URL (as sent by the media screen and the blog route) without decoding the whole file. */
export function checkDataUrl(name: string, mimeType: string, url: string): string | null {
  if (!/^data:/i.test(url)) return null;
  const label = name || "This file";
  const comma = url.indexOf(",");
  if (comma < 0) return `${label} is not a valid file and was not uploaded.`;
  const meta = url.slice(5, comma);
  const data = url.slice(comma + 1);
  if (data.trim().length === 0) return `${label} is empty (0 KB) and was not uploaded.`;
  try {
    let bytes: Uint8Array;
    if (/;base64$/i.test(meta)) {
      const sample = data.slice(0, 700).replace(/\s/g, "");
      const usable = data.length > 700 ? sample.slice(0, sample.length - (sample.length % 4)) : sample;
      bytes = Uint8Array.from(atob(usable), (char) => char.charCodeAt(0));
    } else {
      bytes = new TextEncoder().encode(decodeURIComponent(data));
    }
    return checkUploadBytes(name, mimeType, bytes);
  } catch {
    return `${label} is not a valid file and was not uploaded.`;
  }
}
