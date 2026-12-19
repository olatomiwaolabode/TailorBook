import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/auth/server";

const publicPaths = ["/login", "/register", "/verify-email", "/forgot-password", "/reset-password"];

function isPublicPath(pathname: string) {
  return publicPaths.includes(pathname) || pathname.startsWith("/api/auth/");
}

export async function proxy(request: NextRequest) {
  const session = await auth.api.getSession({ headers: request.headers });
  const response = NextResponse.next({ request });
  const { pathname, search } = request.nextUrl;
  const isPublic = isPublicPath(pathname);

  if (!isPublic && !session?.user) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  if (!isPublic && session?.user && !session.user.emailVerified) {
    return NextResponse.redirect(new URL("/verify-email", request.url));
  }

  if (session?.user?.emailVerified && (pathname === "/login" || pathname === "/register")) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
