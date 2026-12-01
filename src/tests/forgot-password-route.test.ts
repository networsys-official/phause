import { afterEach, describe, expect, it, vi } from "vitest";

import { POST } from "@/app/api/auth/forgot-password/route";

function request(body: unknown) {
  return new Request("http://localhost/api/auth/forgot-password", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("forgot password route", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("validates and normalizes email before forwarding the reset request", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ message: "Reset instructions sent." }), { status: 200 }),
    );

    const response = await POST(request({ email: " Admin@Company.com " }));

    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://phishingsimulation.webandappdevelopmenttech.com/api/auth/forgot-password",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ email: "admin@company.com" }),
        cache: "no-store",
      }),
    );
  });

  it("rejects malformed email without calling the password reset service", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");

    const response = await POST(request({ email: "not-an-email" }));

    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("preserves upstream account-not-found errors for the modal to display", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ message: "Email not found." }), { status: 404 }),
    );

    const response = await POST(request({ email: "admin@company.com" }));

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({
      success: false,
      message: "Email not found.",
    });
  });
});
