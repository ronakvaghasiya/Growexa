"use client";

import * as React from "react";
import { Badge, Button } from "@growexa/ui";
import type { ConnectedProvider } from "@/lib/connected-accounts";

export function ConnectedAccountsClient({ providers }: { providers: ConnectedProvider[] }) {
  const [confirmId, setConfirmId] = React.useState<string | null>(null);

  return (
    <ul className="divide-y divide-border border-y border-border">
      {providers.map((p) => (
        <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
          <div>
            <p className="font-medium text-ink">{p.label}</p>
            <p className="text-sm text-ink-muted">
              {p.status === "unavailable"
                ? "Provider gated — OAuth not provisioned."
                : p.status === "connected"
                  ? "Connected"
                  : "Not connected"}
            </p>
            <p className="mt-1 text-xs text-ink-muted">Tokens are never displayed.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={p.status === "connected" ? "success" : "muted"}>{p.status}</Badge>
            {p.status === "connected" ? (
              confirmId === p.id ? (
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    disabled={!p.connectable}
                    onClick={() => setConfirmId(null)}
                  >
                    Confirm disconnect
                  </Button>
                  <Button type="button" variant="ghost" size="sm" onClick={() => setConfirmId(null)}>
                    Cancel
                  </Button>
                </div>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!p.connectable}
                  onClick={() => setConfirmId(p.id)}
                >
                  Disconnect
                </Button>
              )
            ) : (
              <Button type="button" variant="outline" size="sm" disabled={!p.connectable}>
                Connect
              </Button>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
