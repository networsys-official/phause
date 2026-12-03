import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  findFirst: vi.fn(),
  transaction: vi.fn(),
  txFindFirst: vi.fn(),
  txUpdate: vi.fn(),
  auditCreate: vi.fn(),
}));

vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/cms-access", () => ({ hasCmsRequestAccess: () => true }));
vi.mock("@/features/cms/cms-revalidation", () => ({ revalidateCmsState: vi.fn() }));
vi.mock("@/infrastructure/database/prisma", () => ({
  prisma: { seo: { findFirst: mocks.findFirst, findMany: vi.fn().mockResolvedValue([]) }, $transaction: mocks.transaction },
}));

import { DELETE, GET, PUT } from "@/app/api/cms/seo/route";

function call(method: "PUT" | "DELETE", body: Record<string, unknown>) {
  return new NextRequest("http://localhost/api/cms/seo", {
    method,
    headers: { host: "localhost", "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("seo route", () => {
  beforeEach(() => {
    Object.values(mocks).forEach((mock) => mock.mockReset());
    mocks.transaction.mockImplementation(async (callback: (tx: unknown) => Promise<unknown>) =>
      callback({ seo: { findFirst: mocks.txFindFirst, update: mocks.txUpdate }, auditLog: { create: mocks.auditCreate } }),
    );
  });

  it("hides the entry list from visitors", async () => {
    mocks.auth.mockResolvedValue(null);
    expect((await GET()).status).toBe(401);
  });

  it("rejects an invalid canonical before touching the database", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "u1", role: "ADMIN" } });
    const response = await PUT(call("PUT", { id: "s1", canonical: "http://insecure.example" }));
    expect(response.status).toBe(400);
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("rejects stale versions", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "u1", role: "ADMIN" } });
    mocks.txFindFirst.mockResolvedValue({ id: "s1", slug: "about", version: 2 });
    const response = await PUT(call("PUT", { id: "s1", version: 1, title: "New title" }));
    expect(response.status).toBe(409);
    expect(mocks.txUpdate).not.toHaveBeenCalled();
  });

  it("saves, bumps the version and writes an audit entry", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "u1", role: "EDITOR" } });
    mocks.txFindFirst.mockResolvedValue({ id: "s1", slug: "about", version: 2 });
    mocks.txUpdate.mockResolvedValue({ id: "s1", slug: "about", version: 3 });
    const response = await PUT(call("PUT", { id: "s1", version: 2, title: "New title" }));
    expect(response.status).toBe(200);
    expect(mocks.txUpdate).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ title: "New title", version: { increment: 1 } }) }));
    expect(mocks.auditCreate).toHaveBeenCalled();
  });

  it("refuses to archive an entry that a page uses", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "u1", role: "ADMIN" } });
    mocks.findFirst.mockResolvedValue({ id: "s1", slug: "about", page: { id: "p1", deletedAt: null }, post: null });
    expect((await DELETE(call("DELETE", { id: "s1" }))).status).toBe(400);
  });
});
