-- Add 'cancelled' request status with optional client reason and 8% cancellation fee tracking.
-- Note: if running manually inside a single transaction, run the ALTER TYPE statement first and commit.

alter type public.request_status add value if not exists 'cancelled';

alter table public.requests
  add column if not exists cancel_reason text
    check (cancel_reason is null or char_length(cancel_reason) <= 500),
  add column if not exists cancelled_at timestamptz,
  add column if not exists refund_amount numeric(12,2)
    check (refund_amount is null or refund_amount >= 0),
  add column if not exists non_refundable_amount numeric(12,2)
    check (non_refundable_amount is null or non_refundable_amount >= 0);

drop function if exists public.track_request(text, text);

create function public.track_request(p_ref text, p_phone text)
returns table (
  ref text,
  service text,
  status public.request_status,
  rejection_reason text,
  rejection_note text,
  cancel_reason text,
  refund_amount numeric,
  non_refundable_amount numeric,
  created_at timestamptz
)
language sql stable security definer set search_path = public as $$
  select
    r.ref,
    r.service,
    r.status,
    case when r.status = 'rejected' then r.rejection_reason else null end,
    case when r.status = 'rejected' then r.rejection_note else null end,
    case when r.status = 'cancelled' then r.cancel_reason else null end,
    case when r.status = 'cancelled' then r.refund_amount else null end,
    case when r.status = 'cancelled' then r.non_refundable_amount else null end,
    r.created_at
  from public.requests r
  where r.ref = upper(trim(p_ref))
    and right(regexp_replace(r.phone, '\D', '', 'g'), 9) = right(regexp_replace(p_phone, '\D', '', 'g'), 9);
$$;

revoke all on function public.track_request(text, text) from public;
grant execute on function public.track_request(text, text) to anon, authenticated;
