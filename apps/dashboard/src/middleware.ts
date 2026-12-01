import { NextResponse, type NextRequest } from "next/server";

/**
 * Protected route gate for /app/* — no fake auth.
 * Until SCRUM-8 auth is implemented, deny access with an explicit challenge response.
 */
export function middleware(request: NextRequest) {
  const hasSession = Boolean(request.cookies.get("growexa_session")?.value);

  if (!hasSession) {
    const url = request.nextUrl.clone();
    url.pathname = "/auth-required";
    url.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/app/:path*"],
};
