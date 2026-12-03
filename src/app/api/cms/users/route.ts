import { Prisma, Role } from "@prisma/client";
import { NextResponse } from "next/server";
import bcrypt from "bcrypt";

import { auth } from "@/auth";
import { prisma } from "@/infrastructure/database/prisma";
import { EMAIL_RE, SAFE_USER_SELECT, writeUserAudit } from "@/lib/account-admin";
import { passwordMeetsRequirements } from "@/lib/security";

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
const ROLES = Object.values(Role) as string[];
const ADMIN_ROLES = ["SUPER_ADMIN", "ADMIN"];

async function requireAdmin() {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) return { error: fail("Unauthorized", 401) } as const;
  const role = String(session.user.role ?? "");
  if (!ADMIN_ROLES.includes(role)) return { error: fail("Forbidden", 403) } as const;
  return { actor: { id, role } } as const;
}

/** Super admins can assign any role. Admins can only manage editors, authors and viewers. */
const canAssign = (actorRole: string, target: string) => actorRole === "SUPER_ADMIN" || !ADMIN_ROLES.includes(target);

export async function GET() {
  const gate = await requireAdmin();
  if ("error" in gate) return gate.error;

  const users = await prisma.user.findMany({ orderBy: { createdAt: "desc" }, select: SAFE_USER_SELECT });
  return NextResponse.json(users);
}

export async function POST(request: Request) {
  const gate = await requireAdmin();
  if ("error" in gate) return gate.error;
  const { actor } = gate;

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return fail("Invalid request", 400);

  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  const role = String(body.role ?? "VIEWER");
  const name = String(body.name ?? "").trim() || email.split("@")[0];

  if (!EMAIL_RE.test(email) || email.length > 254) return fail("Enter a valid email address.", 400);
  if (name.length > 80) return fail("Name must be 80 characters or fewer.", 400);
  if (!ROLES.includes(role)) return fail("Choose a valid role.", 400);
  if (!canAssign(actor.role, role)) return fail("Only a super admin can create admin accounts.", 403);
  if (!passwordMeetsRequirements(password)) {
    return fail("Use at least 12 characters with upper case, lower case, a number and a symbol.", 400);
  }
  if (await prisma.user.findUnique({ where: { email }, select: { id: true } })) return fail("A user with this email already exists.", 409);

  const user = await prisma.user.create({
    data: { name, email, passwordHash: await bcrypt.hash(password, 12), role: role as Role, status: "ACTIVE" },
    select: SAFE_USER_SELECT,
  });
  await writeUserAudit(user.id, "CREATE", { op: "create-user", email, role, actor: actor.id });
  return NextResponse.json({ success: true, user }, { status: 201 });
}

export async function PATCH(request: Request) {
  const gate = await requireAdmin();
  if ("error" in gate) return gate.error;
  const { actor } = gate;

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const id = String(body?.id ?? "");
  if (!body || !id) return fail("User id is required.", 400);

  const target = await prisma.user.findUnique({ where: { id } });
  if (!target) return fail("User not found.", 404);

  const isSelf = target.id === actor.id;
  if (!canAssign(actor.role, target.role)) return fail("Only a super admin can change this account.", 403);

  const data: Prisma.UserUpdateInput = {};
  const changed: string[] = [];

  if (typeof body.name === "string" && body.name.trim() !== (target.name ?? "")) {
    const name = body.name.trim();
    if (name.length < 1 || name.length > 80) return fail("Name must be 1 to 80 characters.", 400);
    data.name = name;
    changed.push("name");
  }

  if (typeof body.email === "string" && body.email.trim().toLowerCase() !== target.email) {
    const email = body.email.trim().toLowerCase();
    if (!EMAIL_RE.test(email) || email.length > 254) return fail("Enter a valid email address.", 400);
    const taken = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (taken && taken.id !== id) return fail("That email address is already in use.", 409);
    data.email = email;
    changed.push("email");
  }

  const nextRole = typeof body.role === "string" && body.role !== target.role ? body.role : undefined;
  const nextStatus = typeof body.status === "string" && body.status !== target.status ? body.status : undefined;

  if (nextRole) {
    if (!ROLES.includes(nextRole)) return fail("Choose a valid role.", 400);
    if (isSelf) return fail("You can't change your own role.", 400);
    if (!canAssign(actor.role, nextRole)) return fail("Only a super admin can grant admin roles.", 403);
    data.role = nextRole as Role;
    changed.push("role");
  }

  if (nextStatus) {
    if (nextStatus !== "ACTIVE" && nextStatus !== "DISABLED") return fail("Choose Active or Disabled.", 400);
    if (isSelf) return fail("You can't disable your own account.", 400);
    data.status = nextStatus;
    if (nextStatus === "ACTIVE") {
      data.lockedUntil = null;
      data.failedLoginAttempts = 0;
    }
    changed.push("status");
  }

  const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";
  if (newPassword) {
    if (isSelf) return fail("Change your own password from the Profile page.", 400);
    if (!passwordMeetsRequirements(newPassword)) {
      return fail("Use at least 12 characters with upper case, lower case, a number and a symbol.", 400);
    }
    data.passwordHash = await bcrypt.hash(newPassword, 12);
    data.lockedUntil = null;
    data.failedLoginAttempts = 0;
    changed.push("password");
  }

  if (changed.length === 0) return fail("Nothing to update.", 400);

  const losingSuperAdmin = target.role === "SUPER_ADMIN" && (Boolean(nextRole) || (nextStatus !== undefined && nextStatus !== "ACTIVE"));
  if (losingSuperAdmin) {
    const others = await prisma.user.count({ where: { role: "SUPER_ADMIN", status: "ACTIVE", id: { not: id } } });
    if (others === 0) return fail("At least one active super admin must remain.", 409);
  }

  const user = await prisma.user.update({ where: { id }, data, select: SAFE_USER_SELECT });
  await writeUserAudit(id, "UPDATE", { op: "update-user", fields: changed, actor: actor.id });
  return NextResponse.json({ success: true, user });
}
