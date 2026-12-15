-- Batch C: admin verification + review moderation RPCs (schema already present).
-- Does NOT enable marketplace_live / regional media live / campaigns live.

-- ---------------------------------------------------------------------------
-- Marketplace creator verification review
-- ---------------------------------------------------------------------------

create or replace function public.admin_review_marketplace_verification(
  p_request_id uuid,
  p_decision public.marketplace_verification_status,
  p_rejection_reason text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_org uuid;
  v_status public.marketplace_verification_status;
  v_reason text;
begin
  if not public.is_platform_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  if p_decision not in (
    'in_review'::public.marketplace_verification_status,
    'approved'::public.marketplace_verification_status,
    'rejected'::public.marketplace_verification_status
  ) then
    raise exception 'invalid_decision' using errcode = '22023';
  end if;

  select organization_id, status
    into v_org, v_status
  from public.marketplace_verification_requests
  where id = p_request_id;

  if v_org is null then
    raise exception 'request_not_found' using errcode = 'P0002';
  end if;

  if v_status in (
    'approved'::public.marketplace_verification_status,
    'rejected'::public.marketplace_verification_status
  ) then
    raise exception 'already_decided' using errcode = '22023';
  end if;

  v_reason := nullif(trim(coalesce(p_rejection_reason, '')), '');
  if p_decision = 'rejected'::public.marketplace_verification_status then
    if v_reason is null or char_length(v_reason) > 1000 then
      raise exception 'rejection_reason_required' using errcode = '22023';
    end if;
  else
    v_reason := null;
  end if;

  update public.marketplace_verification_requests
    set status = p_decision,
        rejection_reason = v_reason,
        reviewed_by = auth.uid(),
        reviewed_at = timezone('utc', now())
  where id = p_request_id;

  perform public.admin_write_audit(
    'marketplace.verification.review',
    'marketplace_verification_request',
    p_request_id,
    v_org,
    jsonb_build_object('decision', p_decision::text, 'has_reason', v_reason is not null),
    'success'
  );
end;
$$;

revoke all on function public.admin_review_marketplace_verification(
  uuid, public.marketplace_verification_status, text
) from public;
grant execute on function public.admin_review_marketplace_verification(
  uuid, public.marketplace_verification_status, text
) to authenticated;

-- ---------------------------------------------------------------------------
-- Regional media ownership verification review
-- ---------------------------------------------------------------------------

create or replace function public.admin_review_regional_media_verification(
  p_request_id uuid,
  p_decision public.regional_media_verification_status,
  p_rejection_reason text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_org uuid;
  v_status public.regional_media_verification_status;
  v_reason text;
begin
  if not public.is_platform_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  if p_decision not in (
    'in_review'::public.regional_media_verification_status,
    'approved'::public.regional_media_verification_status,
    'rejected'::public.regional_media_verification_status,
    'revoked'::public.regional_media_verification_status
  ) then
    raise exception 'invalid_decision' using errcode = '22023';
  end if;

  select organization_id, status
    into v_org, v_status
  from public.regional_media_verification_requests
  where id = p_request_id;

  if v_org is null then
    raise exception 'request_not_found' using errcode = 'P0002';
  end if;

  if v_status in (
    'approved'::public.regional_media_verification_status,
    'rejected'::public.regional_media_verification_status,
    'revoked'::public.regional_media_verification_status
  ) and p_decision <> 'revoked'::public.regional_media_verification_status then
    raise exception 'already_decided' using errcode = '22023';
  end if;

  v_reason := nullif(trim(coalesce(p_rejection_reason, '')), '');
  if p_decision in (
    'rejected'::public.regional_media_verification_status,
    'revoked'::public.regional_media_verification_status
  ) then
    if v_reason is null or char_length(v_reason) > 1000 then
      raise exception 'rejection_reason_required' using errcode = '22023';
    end if;
  else
    v_reason := null;
  end if;

  update public.regional_media_verification_requests
    set status = p_decision,
        rejection_reason = v_reason,
        reviewed_by = auth.uid(),
        reviewed_at = timezone('utc', now())
  where id = p_request_id;

  perform public.admin_write_audit(
    'regional_media.verification.review',
    'regional_media_verification_request',
    p_request_id,
    v_org,
    jsonb_build_object('decision', p_decision::text, 'has_reason', v_reason is not null),
    'success'
  );
end;
$$;

revoke all on function public.admin_review_regional_media_verification(
  uuid, public.regional_media_verification_status, text
) from public;
grant execute on function public.admin_review_regional_media_verification(
  uuid, public.regional_media_verification_status, text
) to authenticated;

-- ---------------------------------------------------------------------------
-- Marketplace review moderation (pending / reported → published | rejected)
-- ---------------------------------------------------------------------------

create or replace function public.admin_moderate_marketplace_review(
  p_review_id uuid,
  p_decision public.marketplace_review_status,
  p_note text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_org uuid;
  v_status public.marketplace_review_status;
  v_note text;
begin
  if not public.is_platform_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  if p_decision not in (
    'published'::public.marketplace_review_status,
    'rejected'::public.marketplace_review_status
  ) then
    raise exception 'invalid_decision' using errcode = '22023';
  end if;

  select organization_id, status
    into v_org, v_status
  from public.marketplace_reviews
  where id = p_review_id;

  if v_org is null then
    raise exception 'review_not_found' using errcode = 'P0002';
  end if;

  if v_status not in (
    'pending'::public.marketplace_review_status,
    'reported'::public.marketplace_review_status
  ) then
    raise exception 'not_moderatable' using errcode = '22023';
  end if;

  v_note := nullif(trim(coalesce(p_note, '')), '');
  if v_note is not null and char_length(v_note) > 1000 then
    raise exception 'invalid_note' using errcode = '22023';
  end if;

  update public.marketplace_reviews
    set status = p_decision,
        abuse_report_reason = coalesce(v_note, abuse_report_reason),
        moderated_by = auth.uid(),
        moderated_at = timezone('utc', now())
  where id = p_review_id;

  perform public.admin_write_audit(
    'marketplace.review.moderate',
    'marketplace_review',
    p_review_id,
    v_org,
    jsonb_build_object(
      'decision', p_decision::text,
      'from_status', v_status::text,
      'has_note', v_note is not null
    ),
    'success'
  );
end;
$$;

revoke all on function public.admin_moderate_marketplace_review(
  uuid, public.marketplace_review_status, text
) from public;
grant execute on function public.admin_moderate_marketplace_review(
  uuid, public.marketplace_review_status, text
) to authenticated;
