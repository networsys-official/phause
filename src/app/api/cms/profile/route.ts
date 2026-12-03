import { NextResponse } from "next/server";
import bcrypt from "bcrypt";

import { auth } from "@/auth";
import { prisma } from "@/infrastructure/database/prisma";
import { EMAIL_RE, SAFE_USER_SELECT, writeUserAudit } from "@/lib/account-admin";
import { passwordMeetsRequirements } from "@/lib/security";
import { checkRateLimit } from "@/shared/lib/rate-limit";

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return fail("Unauthorized", 401);

  const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: SAFE_USER_SELECT });
  if (!user) return fail("Account not found", 404);
  return NextResponse.json(user);
}

export async function PUT(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return fail("Unauthorized", 401);

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== "object") return fail("Invalid request", 400);

  const text = (value: unknown) => (typeof value === "string" ? value : "");
  const name = typeof body.name === "string" ? body.name.trim() : undefined;
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : undefined;
  const currentPassword = text(body.currentPassword);
  const newPassword = text(body.newPassword);
  const confirmPassword = text(body.confirmPassword);

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return fail("Account not found", 404);

  const data: { name?: string; email?: string; passwordHash?: string } = {};
  const changed: string[] = [];

  if (name !== undefined && name !== (user.name ?? "")) {
    if (name.length < 1 || name.length > 80) return fail("Display name must be 1 to 80 characters.", 400);
    data.name = name;
    changed.push("name");
  }

  const wantsEmail = email !== undefined && email !== user.email;
  const wantsPassword = newPassword.length > 0;

  if (wantsEmail || wantsPassword) {
    if (!checkRateLimit(`profile-secure:${userId}`, 10, 15 * 60_000).allowed) {
      return fail("Too many attempts. Please wait a few minutes and try again.", 429);
    }
    if (!currentPassword) return fail("Enter your current password to change your email or password.", 400);
    if (!(await bcrypt.compare(currentPassword, user.passwordHash))) return fail("Your current password is incorrect.", 403);
  }

  if (wantsEmail && email) {
    if (!EMAIL_RE.test(email) || email.length > 254) return fail("Enter a valid email address.", 400);
    const taken = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (taken && taken.id !== userId) return fail("That email address is already in use.", 409);
    data.email = email;
    changed.push("email");
  }

  if (wantsPassword) {
    if (newPassword !== confirmPassword) return fail("The new passwords do not match.", 400);
    if (!passwordMeetsRequirements(newPassword)) {
      return fail("Use at least 12 characters with upper case, lower case, a number and a symbol.", 400);
    }
    if (newPassword === currentPassword) return fail("The new password must be different from the current one.", 400);
    data.passwordHash = await bcrypt.hash(newPassword, 12);
    changed.push("password");
  }

  if (changed.length === 0) return fail("Nothing to update", 400);

  const updated = await prisma.user.update({ where: { id: userId }, data, select: SAFE_USER_SELECT });
  await writeUserAudit(userId, "UPDATE", { op: "profile", fields: changed, actor: userId });

  return NextResponse.json({ success: true, user: updated, signInAgain: changed.includes("email") });
}
