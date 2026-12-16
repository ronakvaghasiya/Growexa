-- Atomic token budget accounting for AI agents (avoids read-modify-write races).

create or replace function public.ai_agent_consume_tokens(
  p_organization_id uuid,
  p_agent_key text,
  p_tokens integer,
  p_cost_micros bigint default 0
)
returns table (
  ok boolean,
  tokens_used_month integer,
  monthly_token_budget integer,
  estimated_cost_micros bigint,
  error_code text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_used integer;
  v_budget integer;
  v_cost bigint;
begin
  if p_tokens is null or p_tokens < 0 then
    return query select false, 0, 0, 0::bigint, 'invalid_tokens'::text;
    return;
  end if;
  if p_cost_micros is null or p_cost_micros < 0 then
    return query select false, 0, 0, 0::bigint, 'invalid_cost'::text;
    return;
  end if;

  -- Tenant members or platform admins only
  if not (public.is_org_member(p_organization_id) or public.is_platform_admin()) then
    return query select false, 0, 0, 0::bigint, 'forbidden'::text;
    return;
  end if;

  update public.ai_agent_org_configs
  set
    tokens_used_month = tokens_used_month + p_tokens,
    estimated_cost_micros = coalesce(estimated_cost_micros, 0) + p_cost_micros,
    updated_at = timezone('utc', now())
  where organization_id = p_organization_id
    and agent_key = p_agent_key
  returning
    ai_agent_org_configs.tokens_used_month,
    ai_agent_org_configs.monthly_token_budget,
    ai_agent_org_configs.estimated_cost_micros
  into v_used, v_budget, v_cost;

  if not found then
    return query select false, 0, 0, 0::bigint, 'config_not_found'::text;
    return;
  end if;

  return query select true, v_used, v_budget, v_cost, null::text;
end;
$$;

revoke all on function public.ai_agent_consume_tokens(uuid, text, integer, bigint) from public;
grant execute on function public.ai_agent_consume_tokens(uuid, text, integer, bigint) to authenticated;
grant execute on function public.ai_agent_consume_tokens(uuid, text, integer, bigint) to service_role;
