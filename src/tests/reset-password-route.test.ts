import { afterEach, describe, expect, it, vi } from "vitest";

import { POST } from "@/app/api/auth/reset-password/route";

function request(body: unknown) {
  return new Request("http://localhost/api/auth/reset-password", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("reset password route", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("validates the password and forwards the token to the reset service", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ success: true }), { status: 200 }),
    );

    const response = await POST(request({ token: " secure-token ", newPassword: "NewStrongP@ssw0rd" }));

    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://phishingsimulation.webandappdevelopmenttech.com/api/auth/reset-password",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ token: "secure-token", newPassword: "NewStrongP@ssw0rd" }),
        cache: "no-store",
      }),
    );
  });

  it("rejects a missing token or weak password without calling the reset service", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");

    const missingToken = await POST(request({ token: " ", newPassword: "NewStrongP@ssw0rd" }));
    const weakPassword = await POST(request({ token: "secure-token", newPassword: "short" }));

    expect(missingToken.status).toBe(400);
    expect(weakPassword.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns upstream reset errors", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ message: "Reset token has expired." }), { status: 400 }),
    );

    const response = await POST(request({ token: "expired-token", newPassword: "NewStrongP@ssw0rd" }));

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      success: false,
      message: "Reset token has expired.",
    });
  });
});
