import { afterEach, describe, expect, it, vi } from "vitest";

import { createOrganization } from "@/services/organization.service";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("createOrganization", () => {
  it("sends a requested workspace subdomain to the registration API", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ success: true }), { status: 201 }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await createOrganization({
      fullName: "TechnoKraft Admin",
      organizationName: "TechnoKraft",
      email: "admin@technokraft.example",
      password: "SecureP@ss1",
      region: "IN",
      termsAccepted: true,
      subdomain: "technokraft",
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/auth/register",
      expect.objectContaining({
        body: JSON.stringify({
          fullName: "TechnoKraft Admin",
          organizationName: "TechnoKraft",
          email: "admin@technokraft.example",
          password: "SecureP@ss1",
          region: "IN",
          termsAccepted: true,
          subdomain: "technokraft",
        }),
      }),
    );
  });
});
