import { describe, expect, it } from "vitest";
import { toBrandingProxyUrl } from "@/features/training/certificate-branding";

describe("certificate branding proxy URLs", () => {
  it("rewrites certificate branding assets to the same-origin proxy", () => {
    expect(toBrandingProxyUrl(
      "https://phishingsimulation.webandappdevelopmenttech.com/api/uploads/certificate-branding/company-logo.png",
    )).toBe("/branding-proxy/company-logo.png");
  });

  it("leaves non-branding URLs unchanged", () => {
    const url = "https://cdn.example.com/signature.png";
    expect(toBrandingProxyUrl(url)).toBe(url);
  });
});
