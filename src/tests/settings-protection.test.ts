import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ auth: vi.fn(), findFirst: vi.fn() }));

vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/cms-access", () => ({ hasCmsRequestAccess: () => true }));
vi.mock("@/features/cms/cms-revalidation", () => ({ revalidateCmsState: vi.fn() }));
vi.mock("@/infrastructure/database/prisma", () => ({
  prisma: { setting: { findFirst: mocks.findFirst, findMany: vi.fn().mockResolvedValue([]) }, $transaction: vi.fn() },
}));

import { DELETE, GET } from "@/app/api/cms/settings/route";
import { isProtectedSettingKey, validateSettingValue } from "@/features/cms/settings-schema";

function deleteRequest(body: Record<string, unknown>) {
  return new NextRequest("http://localhost/api/cms/settings", {
    method: "DELETE",
    headers: { host: "localhost", "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("settings protection", () => {
  beforeEach(() => {
    mocks.auth.mockReset();
    mocks.findFirst.mockReset();
  });

  it("flags system records as protected", () => {
    expect(isProtectedSettingKey("audit")).toBe(true);
    expect(isProtectedSettingKey("contentPack:phause-v1")).toBe(true);
    expect(isProtectedSettingKey("migration:docs-label-knowledge-base")).toBe(true);
    expect(isProtectedSettingKey("siteName")).toBe(false);
  });

  it("checks timezones against the real list", () => {
    expect(validateSettingValue("timezone", "Asia/Kolkata")).toBeNull();
    expect(validateSettingValue("timezone", "Not/AZone")).not.toBeNull();
  });

  it("refuses to delete a system setting when only the id is sent", async () => {
    mocks.auth.mockResolvedValue({ user: { role: "SUPER_ADMIN" } });
    mocks.findFirst.mockResolvedValue({ id: "s1", key: "siteName", value: "Phause" });
    const response = await DELETE(deleteRequest({ id: "s1" }));
    expect(response.status).toBe(400);
  });

  it("refuses to delete content packs and audit records", async () => {
    mocks.auth.mockResolvedValue({ user: { role: "SUPER_ADMIN" } });
    mocks.findFirst.mockResolvedValue({ id: "s2", key: "contentPack:phause-v1", value: "1" });
    const response = await DELETE(deleteRequest({ id: "s2" }));
    expect(response.status).toBe(400);
  });

  it("does not list settings for visitors without a session", async () => {
    mocks.auth.mockResolvedValue(null);
    const response = await GET();
    expect(response.status).toBe(401);
  });
});
