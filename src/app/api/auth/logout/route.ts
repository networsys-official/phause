import { NextResponse } from "next/server";

const LOGOUT_API_URL = "https://phishingsimulation.webandappdevelopmenttech.com/api/v1/auth/logout";

export async function POST(request: Request) {
  const authorization = request.headers.get("authorization");
  if (!authorization || !/^Bearer\s+\S+$/i.test(authorization)) {
    return NextResponse.json(
      { success: false, message: "Authentication token is required." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const response = await fetch(LOGOUT_API_URL, {
      method: "POST",
      headers: {
        Authorization: authorization,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({}),
      cache: "no-store",
    });

    const data = await response.json().catch(() => null);
    if (response.status === 204) {
      return NextResponse.json({ success: true }, { headers: { "Cache-Control": "no-store" } });
    }

    return NextResponse.json(data ?? { success: response.ok }, {
      status: response.status,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("[auth/logout] unable to reach logout service", error instanceof Error ? error.message : String(error));
    return NextResponse.json(
      { success: false, message: "Logout service is unavailable." },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
