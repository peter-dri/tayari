-- Add deposit_amount to requests and payment_attempts table for PayHero M-Pesa STK Push.

alter table public.requests
  add column if not exists deposit_amount numeric(12,2)
    check (deposit_amount is null or deposit_amount >= 0);

create table if not exists public.payment_attempts (
  id                  uuid primary key default gen_random_uuid(),
  request_id          uuid not null references public.requests(id) on delete cascade,
  external_reference  text not null unique,
  payhero_reference   text,
  checkout_request_id text,
  phone               text not null,
  amount              numeric(12,2) not null check (amount > 0),
  status              text not null default 'queued'
                      check (status in ('queued','success','failed')),
  mpesa_code          text,
  failure_reason      text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index if not exists payment_attempts_request_idx
  on public.payment_attempts (request_id, created_at desc);
create index if not exists payment_attempts_phone_idx
  on public.payment_attempts (phone, created_at desc);
create index if not exists payment_attempts_payhero_ref_idx
  on public.payment_attempts (payhero_reference);

drop trigger if exists payment_attempts_touch on public.payment_attempts;
create trigger payment_attempts_touch before update on public.payment_attempts
  for each row execute function public.touch_updated_at();

alter table public.payment_attempts enable row level security;

grant select on public.payment_attempts to authenticated;

drop policy if exists "staff read payment attempts" on public.payment_attempts;
create policy "staff read payment attempts" on public.payment_attempts
  for select to authenticated using (public.is_staff());
