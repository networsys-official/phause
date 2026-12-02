export function friendlyDbError(error: unknown, label = "record"): { message: string; status: number } {
    const code = (error as { code?: string } | null)?.code;
    const target = (error as { meta?: { target?: unknown } } | null)?.meta?.target;
    const fields = Array.isArray(target) ? target.join(", ") : String(target ?? "");

    if (code === "P2002") {
        return {
            message: `This ${label} already exists. Please change the wording and try again.`,
            status: 409,
        };
    }
    if (code === "P2025") return { message: `That ${label} no longer exists. Refresh and try again.`, status: 404 };
    return { message: error instanceof Error && !/invocation/i.test(error.message) ? error.message : `Unable to save the ${label}. Please try again.`, status: 400 };
}