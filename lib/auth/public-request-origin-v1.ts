/** Only the development Codespaces proxy may override an internal localhost origin. */
export function publicRequestOriginV1(request: Pick<Request, "url" | "headers">, isDevelopment: boolean): string {
  const url = new URL(request.url);
  if (!isDevelopment || url.hostname !== "localhost") return url.origin;

  const host = request.headers.get("x-forwarded-host");
  const protocol = request.headers.get("x-forwarded-proto");
  // One DNS label (1–63 characters): no ports, credentials, paths or proxy lists.
  if (protocol === "https" && host && /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.app\.github\.dev$/.test(host)) {
    return `https://${host}`;
  }
  return url.origin;
}
