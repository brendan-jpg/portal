// middleware.ts - Updated version with profile route

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

export async function middleware(req: NextRequest) {
  // ✅ Create response that we'll modify
  let res = NextResponse.next({
    request: {
      headers: req.headers,
    },
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return req.cookies.getAll();
        },
        setAll(cookiesToSet) {
          // ✅ Set cookies on both request and response
          cookiesToSet.forEach(({ name, value, options }) => {
            req.cookies.set(name, value);
          });
          res = NextResponse.next({
            request: req,
          });
          cookiesToSet.forEach(({ name, value, options }) => {
            res.cookies.set(name, value, options);
          });
        },
      },
    }
  );

  // ✅ CHANGED: Use getUser() instead of getSession()
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  const { pathname, search } = req.nextUrl;

  const isLogin = pathname === "/login";
  const isPostSignIn = pathname === "/post-sign-in";
  const isCheckEmail = pathname === "/check-email"; // ✅ NEW

  // ✅ Handle auth errors by clearing bad cookies
  if (error) {
    console.error("Middleware auth error:", error.message);
    res.cookies.delete("sb-access-token");
    res.cookies.delete("sb-refresh-token");
    
    // Allow public pages even with auth errors
    if (!isLogin && !isCheckEmail && !isPostSignIn) {
      const url = req.nextUrl.clone();
      url.pathname = "/login";
      url.searchParams.set("next", pathname + (search || ""));
      return NextResponse.redirect(url);
    }
  }

  // Logged in -> block /login
  if (user && isLogin) {
    const url = req.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    return NextResponse.redirect(url);
  }

  // Not logged in -> block protected routes (except public pages)
  if (!user && !isLogin && !isPostSignIn && !isCheckEmail) { // ✅ ADDED isCheckEmail
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname + (search || ""));
    return NextResponse.redirect(url);
  }

  return res;
}

export const config = {
  matcher: [
    "/login",
    "/post-sign-in",
    "/check-email",
    "/",
    "/leads/:path*",
    "/deals/:path*",
    "/projects/:path*",
    "/tasks/:path*",
    "/companies/:path*",
    "/contacts/:path*",
    "/team/:path*",
    "/profile", // ✅ Own profile page
    "/profile/:path*", // ✅ View other team member profiles
    "/payroll/:path*",
    "/revenue/:path*",
    "/proposals/:path*",
    "/analytics/:path*",
  ],
};