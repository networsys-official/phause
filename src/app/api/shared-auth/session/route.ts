import { NextResponse } from "next/server";

const SESSION_API_URL =
  "https://phishingsimulation.webandappdevelopmenttech.com/api/auth/session";

export async function GET(request: Request) {
  const authorization = request.headers.get("authorization");
  if (!authorization || !/^Bearer\s+\S+$/i.test(authorization)) {
    return NextResponse.json(
      { message: "Authentication token is required." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const response = await fetch(SESSION_API_URL, {
      headers: { Authorization: authorization },
      cache: "no-store",
    });
    const data = await response.json().catch(() => null);
    return NextResponse.json(data ?? {}, {
      status: response.status,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error(
      "[shared-auth/session] unable to reach authentication service",
      error instanceof Error ? error.message : String(error),
    );
    return NextResponse.json(
      { message: "Authentication service is unavailable." },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
