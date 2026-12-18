import { describe, expect, it } from "vitest";

import {
  createTenantSsoUrl,
  extractTenantDetails,
  getTenantBaseUrl,
  getTenantPreviewUrl,
  isValidTenantSubdomain,
  normalizeTenantSubdomain,
} from "@/lib/tenant-domain";

describe("tenant workspace domains", () => {
  it("normalizes organization names and avoids reserved subdomains", () => {
    expect(normalizeTenantSubdomain("TechnoKraft Labs")).toBe(
      "technokraft-labs",
    );
    expect(normalizeTenantSubdomain("Admin")).toBe("admin-org");
    expect(isValidTenantSubdomain("technokraft")).toBe(true);
    expect(isValidTenantSubdomain("bad-name-")).toBe(false);
    expect(isValidTenantSubdomain("admin")).toBe(false);
  });

  it("previews the generated tenant URL and builds its SSO destination", () => {
    const previewUrl = new URL(getTenantPreviewUrl("TechnoKraft", ""));
    const ssoUrl = createTenantSsoUrl(previewUrl.toString(), "technokraft");

    expect(previewUrl.hostname).toContain("technokraft.");
    expect(ssoUrl.origin).toBe(previewUrl.origin);
    expect(ssoUrl.pathname).toBe("/auth/sso");
  });

  it("uses the main domain when no tenant subdomain is selected", () => {
    const ssoUrl = createTenantSsoUrl();

    expect(ssoUrl.origin).toBe(getTenantBaseUrl().origin);
    expect(ssoUrl.pathname).toBe("/auth/sso");
  });

  it("extracts tenant details from email-verification responses", () => {
    expect(
      extractTenantDetails({
        organization: {
          subdomain: "technokraft",
          tenantUrl: "https://technokraft.example.com",
        },
      }),
    ).toEqual({
      subdomain: "technokraft",
      tenantUrl: "https://technokraft.example.com",
    });
  });

  it("does not use an off-domain tenant URL", () => {
    const expectedUrl = new URL(
      getTenantPreviewUrl("TechnoKraft", "technokraft"),
    );
    const ssoUrl = createTenantSsoUrl(
      "https://example-attacker.test",
      "technokraft",
    );

    expect(ssoUrl.origin).toBe(expectedUrl.origin);
  });
});
