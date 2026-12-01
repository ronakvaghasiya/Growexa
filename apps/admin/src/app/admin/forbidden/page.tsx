import Link from "next/link";
import { Button, EmptyState } from "@growexa/ui";

export default function AdminForbiddenPage() {
  return (
    <EmptyState
      title="Forbidden"
      description="Your admin role does not include this permission. Default deny — no self-escalation."
      action={
        <Link href="/admin">
          <Button variant="secondary">Back to overview</Button>
        </Link>
      }
    />
  );
}
