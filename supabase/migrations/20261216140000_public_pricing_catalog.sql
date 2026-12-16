-- Batch L6: public pricing catalog read without leaking unapproved amounts.
-- Anon may call list_public_billing_plans(); amount_minor is null unless prices_approved.

create or replace function public.list_public_billing_plans()
returns table (
  id text,
  code text,
  name text,
  version integer,
  billing_interval public.billing_interval,
  amount_minor integer,
  currency text,
  prices_approved boolean
)
language sql
stable
security definer
set search_path = public
as $$
  select
    p.id,
    p.code,
    p.name,
    p.version,
    p.interval as billing_interval,
    case when p.prices_approved then p.amount_minor else null end as amount_minor,
    p.currency,
    p.prices_approved
  from public.billing_plan_versions p
  where p.active = true
  order by p.code, p.interval, p.version desc;
$$;

revoke all on function public.list_public_billing_plans() from public;
grant execute on function public.list_public_billing_plans() to anon, authenticated;
