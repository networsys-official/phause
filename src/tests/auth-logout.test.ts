import { afterEach, describe, expect, it, vi } from "vitest";

import { POST } from "@/app/api/auth/logout/route";
import { logoutUser } from "@/services/auth.service";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
  sessionStorage.clear();
});

describe("auth logout", () => {
  it("forwards the bearer token to the logout API", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(new Request("http://localhost/api/auth/logout", {
      method: "POST",
      headers: { Authorization: "Bearer access-token" },
    }));

    expect(fetchMock).toHaveBeenCalledWith(
      "https://phishingsimulation.webandappdevelopmenttech.com/api/v1/auth/logout",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({ Authorization: "Bearer access-token" }),
        body: "{}",
      }),
    );
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ success: true });
  });

  it("requires a bearer token before calling the upstream API", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(new Request("http://localhost/api/auth/logout", { method: "POST" }));

    expect(response.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("clears local auth data and redirects even when logout API fails", async () => {
    const locationAssign = vi.fn();
    vi.stubGlobal("window", {
      localStorage,
      sessionStorage,
      location: { assign: locationAssign },
      dispatchEvent: vi.fn(),
    });
    localStorage.setItem("access_token", "access-token");
    localStorage.setItem("refresh_token", "refresh-token");
    localStorage.setItem("user", "user-data");
    const fetchMock = vi.fn().mockResolvedValue(new Response(
      JSON.stringify({ success: false, message: "Session already ended." }),
      { status: 401 },
    ));
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    await logoutUser();

    expect(fetchMock).toHaveBeenCalledWith("/api/shared-auth/logout", expect.objectContaining({
      method: "POST",
      headers: { Authorization: "Bearer access-token" },
    }));
    expect(localStorage.getItem("access_token")).toBeNull();
    expect(localStorage.getItem("refresh_token")).toBeNull();
    expect(localStorage.getItem("user")).toBeNull();
    expect(locationAssign).toHaveBeenCalledWith("https://phause.webandappdevelopmenttech.com");
  });
});
