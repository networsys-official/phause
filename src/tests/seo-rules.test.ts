import { describe, expect, it } from "vitest";

import { findDuplicates, healthOf, isNoindex, validateSeoValues, type SeoValues } from "@/features/seo/seo-rules";

const blank: SeoValues = { title: "", description: "", keywords: "", canonical: "", robots: "", ogTitle: "", ogDescription: "", ogImage: "", twitterCard: "" };

describe("seo rules", () => {
  it("accepts https canonicals and rejects other schemes", () => {
    expect(validateSeoValues({ canonical: "https://phause.com/about" }).canonical).toBeUndefined();
    expect(validateSeoValues({ canonical: "http://phause.com/about" }).canonical).toBeDefined();
    expect(validateSeoValues({ canonical: "javascript:alert(1)" }).canonical).toBeDefined();
    expect(validateSeoValues({ canonical: "" }).canonical).toBeUndefined();
  });

  it("validates robots tokens and social images", () => {
    expect(validateSeoValues({ robots: "noindex, nofollow" }).robots).toBeUndefined();
    expect(validateSeoValues({ robots: "banana" }).robots).toBeDefined();
    expect(validateSeoValues({ ogImage: "/media/share.png" }).ogImage).toBeUndefined();
    expect(validateSeoValues({ ogImage: "//evil.example/x.png" }).ogImage).toBeDefined();
    expect(isNoindex("noindex, nofollow")).toBe(true);
    expect(isNoindex("index, follow")).toBe(false);
  });

  it("only blocks absurd lengths, not the 60 and 160 guides", () => {
    expect(validateSeoValues({ title: "x".repeat(80), description: "y".repeat(200) })).toEqual({});
    expect(validateSeoValues({ title: "x".repeat(121) }).title).toBeDefined();
  });

  it("rates entries as missing, needs work or good", () => {
    expect(healthOf(blank).level).toBe("missing");
    const good = { ...blank, title: "Phause Resources for Phishing Awareness", description: "d".repeat(100), canonical: "https://phause.com/blog" };
    expect(healthOf(good).level).toBe("good");
    expect(healthOf({ ...good, robots: "noindex, nofollow" }).level).toBe("needs-work");
    expect(healthOf(good, { title: true, description: false }).level).toBe("needs-work");
  });

  it("finds duplicate titles ignoring case", () => {
    const dupes = findDuplicates([
      { id: "a", title: "About", description: "one" },
      { id: "b", title: " about ", description: "two" },
      { id: "c", title: "Blog", description: "" },
    ]);
    expect([...dupes.title].sort()).toEqual(["a", "b"]);
    expect(dupes.description.size).toBe(0);
  });
});
