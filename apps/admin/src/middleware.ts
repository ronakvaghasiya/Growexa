import { NextResponse } from "next/server";

/**
 * Privileged admin routes remain denied until auth is implemented (SCRUM-8 / SCRUM-11).
 * No bypass cookies or mock roles.
 */
export function middleware() {
  return new NextResponse(
    JSON.stringify({
      error: "forbidden",
      message: "Privileged admin routes are denied until authentication is implemented.",
    }),
    {
      status: 403,
      headers: {
        "content-type": "application/json",
      },
    },
  );
}

export const config = {
  matcher: ["/privileged/:path*"],
};
