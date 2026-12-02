import {
  attachCspHeader,
  prepareCspMiddlewareHeaders,
} from "@growexa/security/headers";
import { type NextRequest, NextResponse } from "next/server";
import { analyticsCspExtras, resolveAnalyticsConfig } from "./lib/analytics";

export function middleware(request: NextRequest) {
  const analytics = resolveAnalyticsConfig(
    process.env as Record<string, string | undefined>,
  );
  const analyticsCsp = analyticsCspExtras(analytics);

  const { csp, requestHeaders } = prepareCspMiddlewareHeaders(request.headers, {
    app: "website",
    connectSrcExtra: ["https://*.supabase.co", ...analyticsCsp.connectSrcExtra].filter(
      Boolean,
    ),
    scriptSrcExtra: analyticsCsp.scriptSrcExtra,
  });

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  attachCspHeader(response.headers, csp);
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|brand/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
