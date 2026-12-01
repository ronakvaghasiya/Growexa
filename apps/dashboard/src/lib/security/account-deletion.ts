/**
 * Account / data deletion workflow helpers (SCRUM-267).
 * Persistence uses `account_deletion_requests` when Supabase is configured.
 */
export {
  applyDeletionRequest,
  assertSameTenant,
  attachProviderRevocation,
  completeDeletionRequest,
  createDeletionRequest,
  type AccountDeletionRequest,
  type DeletionMutation,
  type DeletionStatus,
} from "@growexa/security/deletion";
