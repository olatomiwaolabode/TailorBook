import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabasePublicConfig } from "@/lib/supabase/config";

const publicPaths = ["/login", "/register", "/verify-email", "/forgot-password", "/reset-password"];

function isPublicPath(pathname: string) {
  return publicPaths.includes(pathname) || pathname === "/auth/callback";
}

function redirectWithRefreshedCookies(url: URL, response: NextResponse) {
  const redirectResponse = NextResponse.redirect(url);
  for (const cookie of response.cookies.getAll()) {
    redirectResponse.cookies.set(cookie);
  }
  return redirectResponse;
}

export async function proxy(request: NextRequest) {
  const { url, publishableKey } = getSupabasePublicConfig();
  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, publishableKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, {
            ...options,
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/",
          });
        }
      },
    },
  });

  const { data, error } = await supabase.auth.getUser();
  if (error) {
    console.error("Proxy session verification failed", { code: error.code });
    return new NextResponse("Authentication is temporarily unavailable.", { status: 503 });
  }

  const { pathname, search } = request.nextUrl;
  const isPublic = isPublicPath(pathname);

  if (!isPublic && !data.user) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", `${pathname}${search}`);
    return redirectWithRefreshedCookies(loginUrl, response);
  }

  if (!isPublic && data.user && !data.user.email_confirmed_at) {
    return redirectWithRefreshedCookies(new URL("/verify-email", request.url), response);
  }

  if (data.user?.email_confirmed_at && (pathname === "/login" || pathname === "/register")) {
    return redirectWithRefreshedCookies(new URL("/dashboard", request.url), response);
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
