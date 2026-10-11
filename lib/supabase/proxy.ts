import { publicRequestOriginV1 } from "@/lib/auth/public-request-origin-v1";
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { safeInternalDestination } from "@/lib/auth/routing-v1";
import { isPublicEntryPathV1 } from "@/lib/auth/public-path-policy-v1";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });


  // With Fluid compute, don't put this client in a global environment
  // variable. Always create a new one on each request.
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // Do not run code between createServerClient and
  // supabase.auth.getClaims(). A simple mistake could make it very hard to debug
  // issues with users being randomly logged out.

  // IMPORTANT: If you remove getClaims() and you use server-side rendering
  // with the Supabase client, your users may be randomly logged out.
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims;

  const path = request.nextUrl.pathname;
  // Explicit public routes only; private nested paths still require a player session.
  const product = !isPublicEntryPathV1(path);
  const jsonWithCookies = (error: string, status: number) => {
    const response = NextResponse.json({ error }, { status });
    supabaseResponse.cookies.getAll().forEach(cookie => response.cookies.set(cookie));
    return response;
  };
  const redirectWithCookies = (pathname: string) => {
    const origin = publicRequestOriginV1(request, process.env.NODE_ENV === "development");
    const publicUrl = new URL(pathname, origin);

    if (pathname === "/auth/login") publicUrl.searchParams.set("next", safeInternalDestination(path));
    const response = NextResponse.redirect(publicUrl);
    supabaseResponse.cookies.getAll().forEach(cookie => response.cookies.set(cookie));
    if (pathname === "/auth/username") response.cookies.set("cpg-auth-next", safeInternalDestination(path), { httpOnly: true, sameSite: "lax", secure: publicRequestOriginV1(request, process.env.NODE_ENV === "development").startsWith("https:"), path: "/", maxAge: 3600 });
    return response;
  };
  if (product && !user) {
    if (path.startsWith("/api/")) return jsonWithCookies("Authentification requise.", 401);
    return redirectWithCookies("/auth/login");
  }
  if (product && user) {
    // getUser validates the current identity before looking up its own profile.
    const { data: { user: verified }, error } = await supabase.auth.getUser();
    if (error || !verified) {
      if (path.startsWith("/api/")) return jsonWithCookies("Authentification requise.", 401);
      return redirectWithCookies("/auth/login");
    }
    const { data: profile, error: profileError } = await supabase.from("profiles").select("username").eq("id", verified.id).maybeSingle();
    if (profileError) {
      if (path.startsWith("/api/")) return jsonWithCookies("Profil indisponible.", 503);
      // Let the server entry guard raise into the French retry boundary for pages.
      return supabaseResponse;
    }
    if (!profile?.username) {
      if (path.startsWith("/api/")) return jsonWithCookies("Choisis ton pseudo avant de continuer.", 403);
      return redirectWithCookies("/auth/username");
    }
  }

  // IMPORTANT: You *must* return the supabaseResponse object as it is.
  // If you're creating a new response object with NextResponse.next() make sure to:
  // 1. Pass the request in it, like so:
  //    const myNewResponse = NextResponse.next({ request })
  // 2. Copy over the cookies, like so:
  //    myNewResponse.cookies.setAll(supabaseResponse.cookies.getAll())
  // 3. Change the myNewResponse object to fit your needs, but avoid changing
  //    the cookies!
  // 4. Finally:
  //    return myNewResponse
  // If this is not done, you may be causing the browser and server to go out
  // of sync and terminate the user's session prematurely!

  if (user && ["/onboarding", "/diagnostic"].includes(path) && request.nextUrl.searchParams.has("next") && !request.headers.has("next-router-prefetch")) {
    supabaseResponse.cookies.set("cpg-auth-next", safeInternalDestination(request.nextUrl.searchParams.get("next")), { httpOnly: true, sameSite: "lax", secure: publicRequestOriginV1(request, process.env.NODE_ENV === "development").startsWith("https:"), path: "/", maxAge: 3600 });
  }
  return supabaseResponse;
}
