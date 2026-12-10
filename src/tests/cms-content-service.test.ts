import { beforeEach, describe, expect, it, vi } from "vitest";

const upsertMock = vi.fn();
const deleteManyMock = vi.fn();
const createManyMock = vi.fn();
const countMock = vi.fn();
const { navigationFindFirstMock } = vi.hoisted(() => ({ navigationFindFirstMock: vi.fn() }));

vi.mock("@/infrastructure/database/prisma", () => ({
  prisma: {
    navigation: { findFirst: navigationFindFirstMock },
    $transaction: async (callback: (tx: Record<string, unknown>) => Promise<void>) => callback({
      media: { count: countMock, deleteMany: deleteManyMock, upsert: upsertMock },
      page: {
        count: countMock,
        upsert: upsertMock,
        update: vi.fn(),
        deleteMany: deleteManyMock,
      },
      seo: { upsert: upsertMock },
      navigation: { upsert: upsertMock },
      navigationItem: { deleteMany: deleteManyMock, createMany: createManyMock },
      footer: { upsert: upsertMock },
      footerLink: { deleteMany: deleteManyMock, createMany: createManyMock },
      pageBlock: { deleteMany: deleteManyMock, createMany: createManyMock },
    } as Record<string, unknown>),
  },
}));

import { getNavigationConfig, hasDefaultCmsContent } from "@/features/cms/content-service";

describe("cms content service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("does not overwrite existing CMS content when records already exist", async () => {
    countMock.mockResolvedValue(5);

    await hasDefaultCmsContent();

    expect(upsertMock).not.toHaveBeenCalled();
    expect(deleteManyMock).not.toHaveBeenCalled();
    expect(createManyMock).not.toHaveBeenCalled();
  });

  it("preserves a dropdown child when its URL matches the parent URL", async () => {
    navigationFindFirstMock.mockResolvedValue({
      key: "main",
      label: "Main navigation",
      items: [
        { id: "platform", parentId: null, label: "Platform", href: "/services", position: 0, pageId: null, status: "PUBLISHED", page: null },
        { id: "overview", parentId: "platform", label: "Platform Overview", href: "/services", position: 1, pageId: null, status: "PUBLISHED", page: null },
      ],
    });

    const navigation = await getNavigationConfig();

    expect(navigation.items).toEqual([
      expect.objectContaining({ id: "platform", parentId: null, href: "/services" }),
      expect.objectContaining({ id: "overview", parentId: "platform", href: "/services" }),
    ]);
  });
});
