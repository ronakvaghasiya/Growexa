import type { Metadata } from "next";
import Link from "next/link";
import { Button, EmptyState } from "@growexa/ui";

export const metadata: Metadata = { title: "Permission denied" };

export default function ForbiddenPage() {
  return (
    <EmptyState
      title="Permission denied"
      description="You do not have access to that area in the current workspace. Switch workspace or return to overview."
      action={
        <Link href="/app">
          <Button>Back to overview</Button>
        </Link>
      }
    />
  );
}
