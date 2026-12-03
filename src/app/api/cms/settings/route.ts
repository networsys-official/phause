import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { auth } from "@/auth";
import { revalidateCmsState } from "@/features/cms/cms-revalidation";
import { requireCmsWriteAccess } from "@/features/cms/cms-write-access";
import { isProtectedSettingKey, knownSettingKeys, settingUpdateSchema, validateSettingValue } from "@/features/cms/settings-schema";
import { prisma } from "@/infrastructure/database/prisma";

const CUSTOM_KEY_RE = /^[A-Za-z][A-Za-z0-9_.-]{0,63}$/;
const KNOWN = knownSettingKeys as readonly string[];

const json = (message: string, status: number, extra: Record<string, unknown> = {}) =>
  NextResponse.json({ success: false, message, ...extra }, { status });

function httpError(message: string, status: number) {
  return Object.assign(new Error(message), { status });
}

export async function GET() {
  const session = await auth();
  if (!session?.user) return json("Unauthorized.", 401);
  if (!["ADMIN", "SUPER_ADMIN"].includes(String(session.user.role ?? ""))) return json("Forbidden.", 403);

  const settings = await prisma.setting.findMany({ where: { deletedAt: null }, orderBy: { key: "asc" } });
  return NextResponse.json({ success: true, settings });
}

export async function PATCH(request: NextRequest) {
  return POST(request);
}

export async function PUT(request: NextRequest) {
  return POST(request);
}

export async function POST(request: NextRequest) {
  const accessError = await requireCmsWriteAccess(request);
  if (accessError) return accessError;
  const session = await auth();
  if (session?.user?.role !== "SUPER_ADMIN") return json("Only a super administrator can change settings.", 403);
  const actor = session?.user?.id ?? null;

  try {
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || typeof body !== "object") return json("Invalid request.", 400);
    const entries = (Array.isArray(body.settings) ? body.settings : [body]) as Array<Record<string, unknown>>;
    if (entries.length === 0 || entries.length > 50) return json("Send between 1 and 50 settings.", 400);

    // Validate everything first so a bad entry never leaves a half-saved batch.
    const seen = new Set<string>();
    const parsedEntries = entries.map((entry) => {
      const key = String(entry.key ?? entry.slug ?? "").trim();
      if (!key) throw httpError("Setting key is required.", 400);
      if (isProtectedSettingKey(key)) throw httpError("System records cannot be edited here.", 400);
      if (seen.has(key)) throw httpError(`Setting ${key} was sent twice.`, 400);
      seen.add(key);

      const submittedVersion = typeof entry.version === "number" ? entry.version : undefined;
      const parsed = settingUpdateSchema.parse({
        id: typeof entry.id === "string" ? entry.id : undefined,
        key,
        slug: typeof entry.slug === "string" ? entry.slug : key,
        value: typeof entry.value === "string" ? entry.value : JSON.stringify(entry.value ?? ""),
        status: entry.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT",
        version: submittedVersion ?? 0,
      });
      const message = validateSettingValue(parsed.key, parsed.value);
      if (message) throw new z.ZodError([{ code: "custom", path: ["value"], message }]);

      return { key: parsed.key, value: parsed.value, status: parsed.status, version: submittedVersion };
    });

    const saved = await prisma.$transaction(async (tx) => {
      const results: unknown[] = [];

      for (const entry of parsedEntries) {
        const existing = await tx.setting.findFirst({ where: { key: entry.key } });
        const publishedAt = entry.status === "PUBLISHED" ? new Date() : null;

        if (existing && !existing.deletedAt) {
          if (entry.version !== undefined && entry.version !== existing.version) {
            const conflict = httpError("This setting changed in another tab. Refresh and try again.", 409);
            Object.assign(conflict, { code: "VERSION_CONFLICT", currentVersion: existing.version });
            throw conflict;
          }

          const updated = await tx.setting.update({
            where: { id: existing.id },
            data: {
              slug: existing.slug,
              key: entry.key,
              value: entry.value,
              status: entry.status,
              publishedAt: publishedAt ?? existing.publishedAt,
              version: { increment: 1 },
            },
          });
          await tx.auditLog.create({
            data: {
              entityType: "Setting",
              entityId: existing.id,
              action: entry.status === "PUBLISHED" ? "PUBLISH" : "UPDATE",
              metadata: { key: entry.key, oldValue: existing.value, newValue: entry.value, status: entry.status, actor },
              settingId: existing.id,
            },
          });
          results.push(updated);
          continue;
        }

        // New custom setting, or a previously deleted one coming back.
        if (!KNOWN.includes(entry.key) && !CUSTOM_KEY_RE.test(entry.key)) {
          throw httpError("Key must start with a letter and use only letters, numbers, dot, dash or underscore (max 64).", 400);
        }

        const written = existing
          ? await tx.setting.update({
              where: { id: existing.id },
              data: { value: entry.value, status: entry.status, publishedAt, deletedAt: null, version: { increment: 1 } },
            })
          : await tx.setting.create({
              data: { key: entry.key, slug: entry.key, value: entry.value, status: entry.status, publishedAt, version: 1 },
            });
        await tx.auditLog.create({
          data: {
            entityType: "Setting",
            entityId: written.id,
            action: "CREATE",
            metadata: { key: entry.key, newValue: entry.value, status: entry.status, actor },
            settingId: written.id,
          },
        });
        results.push(written);
      }

      return results;
    });

    revalidateCmsState();
    return NextResponse.json({ success: true, settings: saved });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return json(error.issues[0]?.message ?? "Invalid setting value.", 400, { issues: error.issues });
    }
    const status = error && typeof error === "object" && "status" in error ? Number(error.status) : 500;
    const message = error instanceof Error ? error.message : "Setting update failed.";
    return json(message, status, status === 409 ? { code: "VERSION_CONFLICT" } : {});
  }
}

export async function DELETE(request: NextRequest) {
  const accessError = await requireCmsWriteAccess(request);
  if (accessError) return accessError;
  const session = await auth();
  if (session?.user?.role !== "SUPER_ADMIN") return json("Only a super administrator can delete settings.", 403);
  const actor = session?.user?.id ?? null;

  try {
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const id = String(body.id ?? "").trim();
    const key = String(body.key ?? "").trim();
    if (!id && !key) return json("Setting id or key is required.", 400);

    const existing = await prisma.setting.findFirst({ where: id ? { id, deletedAt: null } : { key, deletedAt: null } });
    if (!existing) return json("Setting not found.", 404);

    // Checked on the real record, so sending only an id cannot bypass it.
    if (KNOWN.includes(existing.key) || isProtectedSettingKey(existing.key)) {
      return json("System settings cannot be deleted.", 400);
    }

    await prisma.$transaction(async (tx) => {
      await tx.setting.update({ where: { id: existing.id }, data: { deletedAt: new Date(), status: "ARCHIVED" } });
      await tx.auditLog.create({
        data: {
          entityType: "Setting",
          entityId: existing.id,
          action: "DELETE",
          metadata: { key: existing.key, oldValue: existing.value, actor },
          settingId: existing.id,
        },
      });
    });

    revalidateCmsState();
    return NextResponse.json({ success: true, setting: { id: existing.id, key: existing.key } });
  } catch (error) {
    return json(error instanceof Error ? error.message : "Setting delete failed.", 500);
  }
}
