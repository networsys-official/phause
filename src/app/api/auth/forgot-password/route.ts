import { NextResponse } from "next/server";

const FORGOT_PASSWORD_API_URL =
  "https://phishingsimulation.webandappdevelopmenttech.com/api/auth/forgot-password";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body.email !== "string") {
    return NextResponse.json(
      { success: false, message: "Enter a valid email address." },
      { status: 400 },
    );
  }

  const email = body.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { success: false, message: "Enter a valid email address." },
      { status: 400 },
    );
  }

  try {
    const response = await fetch(FORGOT_PASSWORD_API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
      cache: "no-store",
    });

    const data = await response.json().catch(() => null);
    if (!response.ok) {
      const rawMessage = data?.message || data?.error;
      const message = Array.isArray(rawMessage)
        ? rawMessage.join(" ")
        : typeof rawMessage === "string"
          ? rawMessage
          : response.status === 404
            ? "Email not found."
            : "We couldn't send a reset link. Please try again.";

      return NextResponse.json(
        { success: false, message },
        { status: response.status },
      );
    }

    return NextResponse.json(data ?? { success: true }, {
      status: response.status === 204 ? 200 : response.status,
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "Password reset service is unavailable. Please try again." },
      { status: 502 },
    );
  }
}
