import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  transaction: vi.fn(),
  findFirst: vi.fn(),
  update: vi.fn(),
  navUpdateMany: vi.fn(),
  footerUpdateMany: vi.fn(),
  auditCreate: vi.fn(),
}));

vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/cms-access", () => ({ hasCmsRequestAccess: () => true }));
vi.mock("@/features/cms/cms-revalidation", () => ({ revalidateCmsState: vi.fn() }));
vi.mock("@/infrastructure/database/prisma", () => ({ prisma: { $transaction: mocks.transaction } }));

import { POST } from "@/app/api/cms/pages/status/route";

const call = (body: Record<string, unknown>) =>
  new NextRequest("http://localhost/api/cms/pages/status", {
    method: "POST",
    headers: { host: "localhost", "content-type": "application/json" },
    body: JSON.stringify(body),
  });

describe("page status route", () => {
  beforeEach(() => {
    Object.values(mocks).forEach((mock) => mock.mockReset());
    mocks.transaction.mockImplementation(async (callback: (tx: unknown) => Promise<unknown>) =>
      callback({
        page: { findFirst: mocks.findFirst, update: mocks.update },
        navigationItem: { updateMany: mocks.navUpdateMany },
        footerLink: { updateMany: mocks.footerUpdateMany },
        auditLog: { create: mocks.auditCreate },
      }),
    );
  });

  it("requires a session", async () => {
    mocks.auth.mockResolvedValue(null);
    expect((await POST(call({ id: "p1", status: "DRAFT" }))).status).toBe(401);
  });

  it("refuses editors", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "u1", role: "EDITOR" } });
    expect((await POST(call({ id: "p1", status: "DRAFT" }))).status).toBe(403);
  });

  it("will not unpublish the home page", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "u1", role: "ADMIN" } });
    mocks.findFirst.mockResolvedValue({ id: "p1", slug: "home", status: "PUBLISHED", version: 1 });
    expect((await POST(call({ id: "p1", status: "DRAFT" }))).status).toBe(400);
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("rejects stale versions", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "u1", role: "ADMIN" } });
    mocks.findFirst.mockResolvedValue({ id: "p1", slug: "about", status: "PUBLISHED", version: 3 });
    expect((await POST(call({ id: "p1", status: "DRAFT", version: 2 }))).status).toBe(409);
  });

  it("unpublishes, syncs menu links and writes an audit entry", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "u1", role: "ADMIN" } });
    mocks.findFirst.mockResolvedValue({ id: "p1", slug: "about", status: "PUBLISHED", version: 3, publishedAt: null });
    mocks.update.mockResolvedValue({ id: "p1", slug: "about", status: "DRAFT", version: 4 });
    const response = await POST(call({ id: "p1", status: "DRAFT", version: 3 }));
    expect(response.status).toBe(200);
    expect(mocks.navUpdateMany).toHaveBeenCalled();
    expect(mocks.footerUpdateMany).toHaveBeenCalled();
    expect(mocks.auditCreate).toHaveBeenCalled();
  });
});
