import { Card, CardContent, CardHeader, CardTitle } from "@growexa/ui";

/**
 * This page must not be reachable until auth + admin allowlist are implemented.
 * Middleware returns 403 for all /privileged requests.
 */
export default function PrivilegedPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Should be unreachable</CardTitle>
      </CardHeader>
      <CardContent>
        <p>If rendered, the privilege gate failed.</p>
      </CardContent>
    </Card>
  );
}
