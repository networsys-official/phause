export function extractAuthToken(value: unknown): string | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  const token =
    record.token ??
    record.accessToken ??
    record.access_token ??
    record.jwt ??
    record.bearerToken;

  if (typeof token === "string" && token.trim()) return token;

  for (const key of [
    "data",
    "result",
    "user",
    "auth",
    "session",
    "tokens",
  ]) {
    const nestedToken = extractAuthToken(record[key]);
    if (nestedToken) return nestedToken;
  }

  return null;
}

export function extractRefreshToken(value: unknown): string | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  const token = record.refreshToken ?? record.refresh_token;

  if (typeof token === "string" && token.trim()) return token;

  for (const key of ["data", "result", "auth", "session", "tokens"]) {
    const nestedToken = extractRefreshToken(record[key]);
    if (nestedToken) return nestedToken;
  }

  return null;
}
