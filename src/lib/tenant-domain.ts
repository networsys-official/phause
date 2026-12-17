export const DEFAULT_TENANT_BASE_DOMAIN = "phause-sumit.vercel.app";

const RESERVED_SUBDOMAINS = new Set([
  "admin",
  "api",
  "app",
  "auth",
  "docs",
  "mail",
  "platform",
  "status",
  "support",
  "www",
]);

const TENANT_SUBDOMAIN_PATTERN =
  /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

export type TenantDetails = {
  subdomain?: string;
  tenantUrl?: string;
};

export function normalizeTenantSubdomain(value: string): string {
  const normalized = value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 63)
    .replace(/-+$/g, "");

  if (!normalized) return "organization";
  return RESERVED_SUBDOMAINS.has(normalized)
    ? `${normalized}-org`
    : normalized;
}

export function sanitizeTenantSubdomainInput(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 63);
}

export function isValidTenantSubdomain(value: string): boolean {
  const subdomain = value.trim().toLowerCase();
  return (
    TENANT_SUBDOMAIN_PATTERN.test(subdomain) &&
    !RESERVED_SUBDOMAINS.has(subdomain)
  );
}

export function getTenantBaseUrl(): URL {
  const configuredDomain =
    process.env.NEXT_PUBLIC_TENANT_BASE_DOMAIN?.trim() ||
    DEFAULT_TENANT_BASE_DOMAIN;
  const baseUrl = new URL(
    /^https?:\/\//i.test(configuredDomain)
      ? configuredDomain
      : `https://${configuredDomain}`,
  );

  return new URL(`${baseUrl.protocol}//${baseUrl.host}`);
}

export function getTenantPreviewUrl(
  organizationName: string,
  requestedSubdomain: string,
): string {
  const subdomain = isValidTenantSubdomain(requestedSubdomain)
    ? requestedSubdomain.trim().toLowerCase()
    : normalizeTenantSubdomain(organizationName);
  const baseUrl = getTenantBaseUrl();

  return `${baseUrl.protocol}//${subdomain}.${baseUrl.host}`;
}

export function extractTenantDetails(value: unknown): TenantDetails | null {
  if (!value || typeof value !== "object") return null;

  const record = value as Record<string, unknown>;
  const subdomain =
    typeof record.subdomain === "string" ? record.subdomain : undefined;
  const tenantUrl =
    typeof record.tenantUrl === "string" ? record.tenantUrl : undefined;

  if (subdomain || tenantUrl) return { subdomain, tenantUrl };

  for (const key of ["organization", "tenant", "workspace", "data", "result"]) {
    const details = extractTenantDetails(record[key]);
    if (details) return details;
  }

  return null;
}

export function createTenantSsoUrl(
  tenantUrl?: string,
  requestedSubdomain?: string,
): URL {
  const baseUrl = getTenantBaseUrl();

  if (tenantUrl) {
    try {
      const candidate = new URL(tenantUrl);
      const suffix = `.${baseUrl.hostname}`;
      const candidateSubdomain = candidate.hostname.endsWith(suffix)
        ? candidate.hostname.slice(0, -suffix.length)
        : "";

      if (
        (candidate.protocol === "https:" || candidate.protocol === "http:") &&
        candidate.port === baseUrl.port &&
        !candidateSubdomain.includes(".") &&
        isValidTenantSubdomain(candidateSubdomain)
      ) {
        return new URL("/auth/sso", `${candidate.protocol}//${candidate.host}`);
      }
    } catch {
      // Fall back to the configured tenant domain below.
    }
  }

  const subdomain = requestedSubdomain?.trim().toLowerCase();
  if (subdomain && isValidTenantSubdomain(subdomain)) {
    return new URL(
      `/auth/sso`,
      `${baseUrl.protocol}//${subdomain}.${baseUrl.host}`,
    );
  }

  return new URL("/auth/sso", baseUrl);
}
