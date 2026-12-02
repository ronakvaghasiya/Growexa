"use client";

import { useActionState, useState } from "react";
import { Button, Input, Stack } from "@growexa/ui";
import {
  cancelIncompleteMfaAction,
  enrollMfaAction,
  verifyMfaAction,
} from "@/lib/auth-actions";
import { MFA_ENROLL_IDLE, type MfaEnrollState } from "@/lib/mfa-enroll";

export type MfaFactorSummary = {
  id: string;
  status: "verified" | "unverified";
} | null;

function VerifyForm({
  factorId,
  next,
  submitLabel = "Verify and continue",
}: {
  factorId: string;
  next: string;
  submitLabel?: string;
}) {
  return (
    <form action={verifyMfaAction}>
      <Stack className="gap-3">
        <input type="hidden" name="factor_id" value={factorId} />
        <input type="hidden" name="next" value={next} />
        <label className="text-sm font-medium" htmlFor="code">
          Authentication code
        </label>
        <Input
          id="code"
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          required
        />
        <Button type="submit">{submitLabel}</Button>
      </Stack>
    </form>
  );
}

function EnrollSecretOnce({
  state,
  next,
}: {
  state: Extract<MfaEnrollState, { kind: "enrolled" }>;
  next: string;
}) {
  const [copied, setCopied] = useState(false);

  return (
    <Stack className="gap-4">
      <p className="text-sm text-ink-muted" role="status">
        Scan the QR code or enter the manual secret in your authenticator app. This secret is shown
        once in this session — it is not logged and will not appear again after you leave this page.
      </p>
      <div className="flex justify-center rounded-md border border-line bg-canvas p-4">
        {/* qrCode is an SVG data URI from Supabase; alt must not include otpauth URI (contains secret). */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={state.qrCode}
          alt="TOTP enrollment QR code"
          width={200}
          height={200}
          className="h-[200px] w-[200px]"
        />
      </div>
      <div className="space-y-2">
        <p className="text-sm font-medium">Manual secret</p>
        <div className="flex flex-wrap items-center gap-2">
          <code
            className="block max-w-full break-all rounded-md border border-line bg-canvas px-3 py-2 font-mono text-sm tracking-wider text-ink"
            data-testid="mfa-manual-secret"
          >
            {state.secret}
          </code>
          <Button
            type="button"
            variant="secondary"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(state.secret);
                setCopied(true);
              } catch {
                setCopied(false);
              }
            }}
          >
            {copied ? "Copied" : "Copy secret"}
          </Button>
        </div>
      </div>
      <VerifyForm factorId={state.factorId} next={next} submitLabel="Confirm enrollment" />
    </Stack>
  );
}

export function MfaPanel({
  factor,
  next,
  errorParam,
}: {
  factor: MfaFactorSummary;
  next: string;
  errorParam: string | null;
}) {
  const [enrollState, enrollAction, enrollPending] = useActionState(
    enrollMfaAction,
    MFA_ENROLL_IDLE,
  );

  const errorText =
    enrollState.kind === "error"
      ? enrollState.message
      : errorParam === "invalid_code"
        ? "Invalid MFA code. Recovery does not bypass authorization."
        : errorParam === "challenge_failed"
          ? "Could not start MFA challenge. Try again."
          : errorParam === "missing_factor"
            ? "Missing factor id."
            : errorParam
              ? errorParam
              : null;

  return (
    <Stack className="gap-4">
      {errorText ? (
        <p className="text-sm text-danger" role="alert">
          {errorText}
        </p>
      ) : null}
      <p className="text-sm text-ink-muted">
        Privileged admin actions require AAL2. Operator recovery must re-verify MFA — recovery alone
        does not authorize privileged routes.
      </p>

      {enrollState.kind === "enrolled" ? (
        <EnrollSecretOnce state={enrollState} next={next} />
      ) : factor?.status === "verified" ? (
        <VerifyForm factorId={factor.id} next={next} />
      ) : factor?.status === "unverified" ? (
        <Stack className="gap-3">
          <p className="text-sm text-ink-muted">
            An incomplete TOTP enrollment exists, but the QR/secret from that attempt is no longer
            available in this session. Cancel it, then start enrollment again to display a new QR
            and manual secret.
          </p>
          <form action={cancelIncompleteMfaAction}>
            <input type="hidden" name="factor_id" value={factor.id} />
            <Button type="submit" variant="secondary">
              Cancel incomplete enrollment
            </Button>
          </form>
        </Stack>
      ) : (
        <Stack className="gap-3">
          <p className="text-sm text-ink-muted">No TOTP factor enrolled yet.</p>
          <form action={enrollAction}>
            <Button type="submit" variant="secondary" disabled={enrollPending}>
              {enrollPending ? "Starting enrollment…" : "Start TOTP enrollment"}
            </Button>
          </form>
        </Stack>
      )}
    </Stack>
  );
}
