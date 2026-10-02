import "server-only";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getPlayerEntryV1 } from "./player-entry-v1";
import { safeInternalDestination } from "./routing-v1";
import { publicRequestOriginV1 } from "./public-request-origin-v1";
export async function productRedirectV1(request: Request) {
  const url = new URL(request.url);
  const origin = publicRequestOriginV1(request, process.env.NODE_ENV === "development");
  const next = safeInternalDestination(url.searchParams.get("next") ?? (await cookies()).get("cpg-auth-next")?.value);
  const entry = await getPlayerEntryV1(next);
  const response = NextResponse.redirect(new URL(entry.destination, origin));
  if (entry.destination.startsWith("/protected")) response.cookies.delete("cpg-auth-next");
  else response.cookies.set("cpg-auth-next", next, { httpOnly: true, sameSite: "lax", secure: origin.startsWith("https:"), path: "/", maxAge: 3600 });
  return response;
}
