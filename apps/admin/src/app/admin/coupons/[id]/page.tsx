import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@growexa/ui";
import { PageHeader } from "@/components/gated-panel";
import { StatusChip } from "@/components/status-chip";
import { adminSetCouponActiveAction } from "@/lib/coupon-actions";
import { getCoupon } from "@/lib/coupon-data";
import { requireAdminSession } from "@/lib/session";

export default async function AdminCouponDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminSession("admin:billing:write");
  const { id } = await params;
  const coupon = await getCoupon(id);
  if (!coupon) notFound();

  return (
    <div className="space-y-6">
      <Link href="/admin/coupons" className="text-sm text-brand underline-offset-2 hover:underline">
        ← Coupons
      </Link>
      <PageHeader
        title={coupon.code}
        description={`${coupon.discountType === "percent" ? `${coupon.percentOff}%` : `${coupon.amountOffPaise} paise`} · ${coupon.currency}`}
      />
      <div className="flex flex-wrap gap-2 text-sm">
        <StatusChip value={coupon.active ? "active" : "inactive"} />
        <span className="text-ink-muted">
          Redeemed {coupon.redemptionCount}
          {coupon.maxRedemptions != null ? ` / ${coupon.maxRedemptions}` : ""}
        </span>
        {coupon.allowStacking ? (
          <span className="text-ink-muted">Stacking allowed</span>
        ) : (
          <span className="text-ink-muted">No stacking</span>
        )}
      </div>
      {coupon.notes ? <p className="text-sm text-ink-muted">{coupon.notes}</p> : null}
      <p className="text-xs text-ink-muted">
        Checkout application stays fail-closed until live billing is approved. Redemption is
        validated server-side for authorized organization members only.
      </p>
      <form action={adminSetCouponActiveAction}>
        <input type="hidden" name="id" value={coupon.id} />
        <input type="hidden" name="active" value={coupon.active ? "false" : "true"} />
        <Button type="submit" size="sm" variant="outline">
          {coupon.active ? "Deactivate" : "Activate"}
        </Button>
      </form>
    </div>
  );
}
