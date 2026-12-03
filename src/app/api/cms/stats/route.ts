import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { prisma } from "@/infrastructure/database/prisma";

type Split = { published: number; draft: number; scheduled: number; archived: number };
type Row = { status: string; _count: { _all: number } };

function toSplit(rows: Row[]): Split {
  const split: Split = { published: 0, draft: 0, scheduled: 0, archived: 0 };
  for (const row of rows) {
    const n = row._count._all;
    if (row.status === "PUBLISHED") split.published += n;
    else if (row.status === "DRAFT") split.draft += n;
    else if (row.status === "SCHEDULED") split.scheduled += n;
    else if (row.status === "ARCHIVED") split.archived += n;
  }
  return split;
}

/** Counts per status for the dashboard cards. Deleted items are never counted. */
export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ success: false, message: "Unauthorized." }, { status: 401 });

  const live = { deletedAt: null };
  const count = { _count: { _all: true as const } };

  try {
    const [pages, blog, faqs, media] = await Promise.all([
      prisma.page.groupBy({ by: ["status"], where: live, ...count }),
      prisma.post.groupBy({ by: ["status"], where: live, ...count }),
      prisma.faq.groupBy({ by: ["status"], where: live, ...count }),
      prisma.media.groupBy({ by: ["status"], where: { ...live, mimeType: { startsWith: "image/" } }, ...count }),
    ]);
    return NextResponse.json({
      success: true,
      stats: { pages: toSplit(pages), blog: toSplit(blog), faqs: toSplit(faqs), media: toSplit(media) },
    });
  } catch {
    return NextResponse.json({ success: false, message: "Could not load counts." }, { status: 500 });
  }
}
