import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { isMediaKey, mediaFileInfo, mediaPath, saveMediaFile } from "@/lib/media-storage";

let dir = "";

beforeAll(() => {
  dir = mkdtempSync(path.join(tmpdir(), "phause-uploads-"));
  process.env.UPLOAD_DIR = dir;
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("media storage", () => {
  it("stores a file by checksum and returns the same key for identical bytes", async () => {
    const bytes = Buffer.from("not really a video but fine for storage");
    const first = await saveMediaFile(bytes, "video/mp4");
    const second = await saveMediaFile(bytes, "video/mp4");
    expect(first).toBe(second);
    expect(isMediaKey(first)).toBe(true);
    const info = await mediaFileInfo(first);
    expect(info?.size).toBe(bytes.length);
    expect(info?.type).toBe("video/mp4");
  });

  it("refuses keys that could escape the uploads folder", async () => {
    expect(mediaPath("file:../../etc/passwd")).toBeNull();
    expect(mediaPath("file:ab/../../secret.mp4")).toBeNull();
    expect(await mediaFileInfo("/etc/passwd")).toBeNull();
  });

  it("rejects unsupported types", async () => {
    await expect(saveMediaFile(Buffer.from("x"), "image/png")).rejects.toThrow();
  });
});
