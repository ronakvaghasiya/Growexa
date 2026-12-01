import { evaluateMetaGates } from "./instagram/gates";
import { evaluateWhatsAppGates } from "./whatsapp/gates";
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
  const metaGates = evaluateMetaGates();
  const waGates = evaluateWhatsAppGates();
  const metaConnectable =
    isFeatureEnabled("instagramAutomationLive") &&
    metaGates.appConfigured &&
    metaGates.encryptionConfigured &&
    metaGates.reviewApproved;
  const waConnectable =
    isFeatureEnabled("whatsappAutomationLive") &&
    waGates.appConfigured &&
    waGates.encryptionConfigured &&
    waGates.reviewApproved;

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
      // Never claim connected here without a real account row — UI uses ig-data for that.
      status: metaConnectable ? "disconnected" : "unavailable",
      connectable: metaConnectable,
    },
    {
      id: "whatsapp",
      label: "WhatsApp Business",
      status: waConnectable ? "disconnected" : "unavailable",
      connectable: waConnectable,
    },
  ];
}
