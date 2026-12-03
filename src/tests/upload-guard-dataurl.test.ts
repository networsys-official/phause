import { describe, expect, it } from "vitest";

import { checkDataUrl } from "@/lib/upload-guard";

describe("checkDataUrl", () => {
  it("rejects an empty data url", () => {
    expect(checkDataUrl("empty_0kb.jpg", "image/jpeg", "data:image/jpeg;base64,")).toContain("empty");
  });

  it("accepts real png and jpeg data", () => {
    expect(checkDataUrl("a.png", "image/png", "data:image/png;base64,iVBORw0KGgo=")).toBeNull();
    expect(checkDataUrl("a.jpg", "image/jpeg", "data:image/jpeg;base64,/9j/4AAQ")).toBeNull();
  });

  it("rejects fake image data and bad base64", () => {
    expect(checkDataUrl("fake.jpg", "image/jpeg", "data:image/jpeg;base64,bm90IGFuIGltYWdl")).toContain("not a valid image");
    expect(checkDataUrl("x.jpg", "image/jpeg", "data:image/jpeg;base64,@@@@")).toContain("not a valid");
  });

  it("ignores normal web links", () => {
    expect(checkDataUrl("a.jpg", "image/jpeg", "https://example.com/a.jpg")).toBeNull();
  });
});
