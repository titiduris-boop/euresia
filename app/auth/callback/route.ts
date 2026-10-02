import { publicRequestOriginV1 } from "@/lib/auth/public-request-origin-v1";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { verifyAuthCallbackV1 } from "@/lib/auth/callback-v1";
import { productRedirectV1 } from "@/lib/auth/route-response-v1";
export async function GET(request: Request) {
  const url = new URL(request.url);
  const origin = publicRequestOriginV1(request, process.env.NODE_ENV === "development");
  try {
    const result = await verifyAuthCallbackV1((await createClient()).auth, url.searchParams, false);
    if (result === "product") return await productRedirectV1(request);
    return NextResponse.redirect(new URL(result === "recovery" ? "/auth/update-password" : "/auth/error", origin));
  } catch { return NextResponse.redirect(new URL("/auth/error", origin)); }
}
