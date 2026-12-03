import type { Prisma } from "@prisma/client";

import { prisma } from "@/infrastructure/database/prisma";
import { logger } from "@/shared/lib/logger";

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Never select passwordHash for anything sent to the browser. */
export const SAFE_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  status: true,
  avatar: true,
  lastLoginAt: true,
  createdAt: true,
  failedLoginAttempts: true,
  lockedUntil: true,
} as const;

/** Best effort: an audit problem must never block the change itself. */
export async function writeUserAudit(entityId: string, action: "CREATE" | "UPDATE", metadata: Record<string, unknown>) {
  try {
    await prisma.auditLog.create({
      data: { entityType: "User", entityId, action, metadata: metadata as Prisma.InputJsonValue },
    });
  } catch (error) {
    logger.warn("User audit log failed", { error: error instanceof Error ? error.message : "Unknown error" });
  }
}
