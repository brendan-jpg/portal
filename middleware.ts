import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

export async function middleware(req: NextRequest) {
  const res = NextResponse.next();

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return req.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            res.cookies.set(name, value, options);
          });
        },
      },
    }
  );

  const {
    data: { session },
  } = await supabase.auth.getSession();

  const { pathname, search } = req.nextUrl;

  const isLogin = pathname === "/login";
  const isPostSignIn = pathname === "/auth/post-sign-in";

  // Logged in -> block /login
  if (session && isLogin) {
    const url = req.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    return NextResponse.redirect(url);
  }

  // Not logged in -> block anything matched EXCEPT /login itself
  // (matcher decides what is protected)
  if (!session && !isLogin) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname + (search || ""));
    return NextResponse.redirect(url);
  }

  // Not logged in -> don't allow post-sign-in
  if (!session && isPostSignIn) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return res;
}

export const config = {
  matcher: [
    // Auth pages
    "/login",
    "/auth/post-sign-in",

    // Protected pages (everything users should need auth for)
    "/",
    "/leads/:path*",
    "/deals/:path*",
    "/projects/:path*",
    "/tasks/:path*",
    "/companies/:path*",
    "/contacts/:path*",
    "/team/:path*",
    "/payroll/:path*",
    "/revenue/:path*",
    "/proposals/:path*",
    "/analytics/:path*",
  ],
};
