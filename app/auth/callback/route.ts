import { publicRequestOriginV1 } from "@/lib/auth/public-request-origin-v1";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { verifyAuthCallbackV1 } from "@/lib/auth/callback-v1";
import { productRedirectV1 } from "@/lib/auth/route-response-v1";
import { anonymousCallbackInterceptionV1 } from "@/lib/auth/anonymous-callback-v1";
export async function GET(request: Request) {
  const url = new URL(request.url);
  const origin = publicRequestOriginV1(request, process.env.NODE_ENV === "development");
  try {
    const client = await createClient();
    const interception = await anonymousCallbackInterceptionV1(client.auth, new URL(url.pathname + url.search, origin), false);
    if (interception) return NextResponse.redirect(interception);
    const result = await verifyAuthCallbackV1(client.auth, url.searchParams, false);
    if (result === "product") return await productRedirectV1(request);
    return NextResponse.redirect(new URL(result === "recovery" ? "/auth/update-password" : "/auth/error", origin));
  } catch { return NextResponse.redirect(new URL("/auth/error", origin)); }
}
