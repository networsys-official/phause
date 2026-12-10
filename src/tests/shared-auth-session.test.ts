import { afterEach, describe, expect, it, vi } from "vitest";

import { GET } from "@/app/api/shared-auth/session/route";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("shared authentication session proxy", () => {
  it("requires a bearer token", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const response = await GET(new Request("http://localhost/api/shared-auth/session"));

    expect(response.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("forwards the bearer token and backend session status", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      Response.json({ valid: true }, { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const response = await GET(new Request("http://localhost/api/shared-auth/session", {
      headers: { Authorization: "Bearer access-token" },
    }));

    expect(fetchMock).toHaveBeenCalledWith(
      "https://phishingsimulation.webandappdevelopmenttech.com/api/auth/session",
      expect.objectContaining({
        headers: { Authorization: "Bearer access-token" },
        cache: "no-store",
      }),
    );
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ valid: true });
  });
});
