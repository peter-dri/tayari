-- Add 'rejected' request status with structured rejection reason and optional client-facing note.
-- Note: if running manually inside a single transaction, run the ALTER TYPE statement first and commit.

alter type public.request_status add value if not exists 'rejected';

alter table public.requests
  add column if not exists rejection_reason text
    check (rejection_reason is null or rejection_reason in ('payment_failed','out_of_scope','no_match','vague_request','other')),
  add column if not exists rejection_note text
    check (rejection_note is null or char_length(rejection_note) <= 500);

drop function if exists public.track_request(text, text);

create function public.track_request(p_ref text, p_phone text)
returns table (
  ref text,
  service text,
  status public.request_status,
  rejection_reason text,
  rejection_note text,
  created_at timestamptz
)
language sql stable security definer set search_path = public as $$
  select
    r.ref,
    r.service,
    r.status,
    case when r.status = 'rejected' then r.rejection_reason else null end,
    case when r.status = 'rejected' then r.rejection_note else null end,
    r.created_at
  from public.requests r
  where r.ref = upper(trim(p_ref))
    and right(regexp_replace(r.phone, '\D', '', 'g'), 9) = right(regexp_replace(p_phone, '\D', '', 'g'), 9);
$$;

revoke all on function public.track_request(text, text) from public;
grant execute on function public.track_request(text, text) to anon, authenticated;
