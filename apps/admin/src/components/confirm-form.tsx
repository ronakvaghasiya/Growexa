import { Button, Input } from "@growexa/ui";

/** Shared sensitive-action confirmation fields (email reauth + typed confirm). */
export function ConfirmFields({
  emailLabel = "Re-enter your admin email",
  confirmLabel,
  confirmName = "confirm_name",
  confirmPlaceholder,
  idPrefix = "",
}: {
  emailLabel?: string;
  confirmLabel?: string;
  confirmName?: string;
  confirmPlaceholder?: string;
  /** Unique prefix when multiple confirm blocks share a page. */
  idPrefix?: string;
}) {
  const reauthId = `${idPrefix}reauth_email`;
  const confirmId = `${idPrefix}${confirmName}`;
  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <label className="text-sm font-medium" htmlFor={reauthId}>
          {emailLabel}
        </label>
        <Input id={reauthId} name="reauth_email" type="email" autoComplete="username" required />
      </div>
      {confirmLabel ? (
        <div className="space-y-1">
          <label className="text-sm font-medium" htmlFor={confirmId}>
            {confirmLabel}
          </label>
          <Input
            id={confirmId}
            name={confirmName}
            type="text"
            placeholder={confirmPlaceholder}
            required
          />
        </div>
      ) : null}
    </div>
  );
}

export function SubmitButton({
  children,
  variant = "primary",
}: {
  children: React.ReactNode;
  variant?: "primary" | "secondary" | "danger";
}) {
  return (
    <Button type="submit" variant={variant}>
      {children}
    </Button>
  );
}
