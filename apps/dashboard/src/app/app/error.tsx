"use client";

import { useEffect } from "react";
import { Button, EmptyState } from "@growexa/ui";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Avoid dumping sensitive details into logs beyond digest
    console.error("dashboard_route_error", error.digest ?? "unknown");
  }, [error]);

  return (
    <EmptyState
      title="Something went wrong"
      description="We could not load this view. Retry if it was temporary — no sensitive details are shown here."
      action={
        <Button type="button" onClick={reset}>
          Retry
        </Button>
      }
    />
  );
}
