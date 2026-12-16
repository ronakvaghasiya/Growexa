"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { recordVisitFlagsAction } from "@/lib/adoption/actions";

/** Records path-based visit flags for checklist completion (real navigation only). */
export function VisitTracker() {
  const pathname = usePathname();

  React.useEffect(() => {
    const flags: Record<string, boolean> = {};
    if (pathname.startsWith("/app/automation")) flags.automation = true;
    if (pathname.startsWith("/app/creator/studio")) flags.studio = true;
    if (pathname === "/app/creator" || pathname.startsWith("/app/creator/")) {
      /* studio handled above */
    }
    if (pathname === "/app/brand" || pathname.startsWith("/app/brand/")) flags.brandHome = true;
    if (pathname.startsWith("/app/media") || pathname.startsWith("/app/regional-media")) {
      flags.mediaHome = true;
    }
    if (
      pathname.startsWith("/app/settings/integrations") ||
      pathname.startsWith("/app/integrations")
    ) {
      flags.integrations = true;
    }
    if (pathname.startsWith("/app/help")) flags.help = true;
    if (Object.keys(flags).length === 0) return;
    void recordVisitFlagsAction(flags);
  }, [pathname]);

  return null;
}
