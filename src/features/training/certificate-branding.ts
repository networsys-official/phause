const BRANDING_ORIGIN =
  "https://phishingsimulation.webandappdevelopmenttech.com/api/uploads/certificate-branding/";

export function toBrandingProxyUrl(url: string): string {
  return url.startsWith(BRANDING_ORIGIN)
    ? url.replace(BRANDING_ORIGIN, "/branding-proxy/")
    : url;
}
