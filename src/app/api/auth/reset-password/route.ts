import { NextResponse } from "next/server";

import { passwordMeetsRequirements } from "@/lib/security";

const RESET_PASSWORD_API_URL =
  "https://phishingsimulation.webandappdevelopmenttech.com/api/auth/reset-password";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body.token !== "string" || !body.token.trim()) {
    return NextResponse.json({ success: false, message: "The reset link or new password is invalid." }, { status: 400 });
  }

  const newPassword =
    typeof body.password === "string"
      ? body.password
      : typeof body.newPassword === "string"
        ? body.newPassword
        : "";

  if (!passwordMeetsRequirements(newPassword)) {
    return NextResponse.json({
      success: false,
      message: "Password must be at least 12 characters with uppercase, lowercase, number, and symbol.",
    }, { status: 400 });
  }

  try {
    const response = await fetch(RESET_PASSWORD_API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: body.token.trim(), password: newPassword }),
      cache: "no-store",
    });
    const result = await response.json().catch(() => null);

    if (!response.ok) {
      const rawMessage = result?.message || result?.error;
      const message = Array.isArray(rawMessage)
        ? rawMessage.join(" ")
        : typeof rawMessage === "string"
          ? rawMessage
          : "We couldn't reset your password. Request a new reset link and try again.";
      return NextResponse.json({ success: false, message }, { status: response.status });
    }

    return NextResponse.json(result ?? { success: true }, { status: 200 });
  } catch {
    return NextResponse.json(
      { success: false, message: "Password reset service is unavailable. Please try again." },
      { status: 502 },
    );
  }
}
