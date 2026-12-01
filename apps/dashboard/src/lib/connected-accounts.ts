import { isFeatureEnabled } from "./feature-flags";

export type ConnectedProvider = {
  id: "google" | "meta" | "whatsapp";
  label: string;
  status: "connected" | "disconnected" | "unavailable";
  /** Never expose tokens — status only */
  connectable: boolean;
};

export function listConnectedAccountProviders(): ConnectedProvider[] {
  const live = isFeatureEnabled("oauthConnectionsLive");
  return [
    {
      id: "google",
      label: "Google",
      status: "unavailable",
      connectable: live,
    },
    {
      id: "meta",
      label: "Meta / Instagram",
      status: "unavailable",
      connectable: false,
    },
    {
      id: "whatsapp",
      label: "WhatsApp Business",
      status: "unavailable",
      connectable: false,
    },
  ];
}
