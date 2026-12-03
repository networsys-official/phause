import { NextRequest, NextResponse } from "next/server";

import { auth } from "@/auth";
import { findMediaUsages } from "@/features/media/media-usage";

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ success: false, message: "Unauthorized." }, { status: 401 });

  const id = (request.nextUrl.searchParams.get("id") ?? "").trim();
  if (!id) return NextResponse.json({ success: false, message: "Image id is required." }, { status: 400 });

  try {
    return NextResponse.json({ success: true, usages: await findMediaUsages(id) });
  } catch {
    return NextResponse.json({ success: false, message: "Could not check where this image is used." }, { status: 500 });
  }
}
