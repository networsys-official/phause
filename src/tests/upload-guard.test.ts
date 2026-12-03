import { describe, expect, it } from "vitest";

import { checkUploadBytes, checkUploadSize } from "@/lib/upload-guard";

const bytes = (...values: number[]) => new Uint8Array(values);

describe("upload guard", () => {
  it("rejects empty files by size", () => {
    expect(checkUploadSize({ name: "empty_0kb.jpg", size: 0 })).toContain("empty");
    expect(checkUploadSize({ name: "ok.jpg", size: 10 })).toBeNull();
  });

  it("rejects empty data", () => {
    expect(checkUploadBytes("a.jpg", "image/jpeg", new Uint8Array(0))).toContain("empty");
    expect(checkUploadBytes("a.pdf", "application/pdf", new ArrayBuffer(0))).toContain("empty");
  });

  it("accepts real image signatures", () => {
    expect(checkUploadBytes("a.jpg", "image/jpeg", bytes(0xff, 0xd8, 0xff, 0xe0))).toBeNull();
    expect(checkUploadBytes("a.png", "image/png", bytes(0x89, 0x50, 0x4e, 0x47, 0x0d))).toBeNull();
    const webp = bytes(0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50);
    expect(checkUploadBytes("a.webp", "image/webp", webp)).toBeNull();
    expect(checkUploadBytes("a.svg", "image/svg+xml", new TextEncoder().encode('<svg xmlns="x"></svg>'))).toBeNull();
  });

  it("rejects fake images and leaves other types alone", () => {
    expect(checkUploadBytes("fake.jpg", "image/jpeg", new TextEncoder().encode("not an image"))).toContain("not a valid image");
    expect(checkUploadBytes("a.pdf", "application/pdf", new TextEncoder().encode("%PDF-1.7"))).toBeNull();
  });
});
