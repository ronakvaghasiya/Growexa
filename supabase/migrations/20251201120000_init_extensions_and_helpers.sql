-- Growexa SCRUM-8: extensions + shared triggers
-- Migration order: 1/7 — helpers that reference tables land after those tables exist

create extension if not exists "pgcrypto";

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;
