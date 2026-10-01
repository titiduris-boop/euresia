import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { verifyAuthCallbackV1 } from "@/lib/auth/callback-v1";
import { productRedirectV1 } from "@/lib/auth/route-response-v1";
export async function GET(request: Request) {
  const url = new URL(request.url);
  try {
    const result = await verifyAuthCallbackV1((await createClient()).auth, url.searchParams, false);
    if (result === "product") return await productRedirectV1(request);
    return NextResponse.redirect(new URL(result === "recovery" ? "/auth/update-password" : "/auth/error", url.origin));
  } catch { return NextResponse.redirect(new URL("/auth/error", url.origin)); }
}
