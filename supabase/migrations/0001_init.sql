-- Tayari initial schema
-- Clients submit requests without an account (via submit_request()).
-- Staff (coordinators) log in with Supabase Auth and manage everything.

create extension if not exists pgcrypto;

-- ---------- Staff ----------
create table public.staff (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  full_name  text not null,
  role       text not null default 'coordinator' check (role in ('coordinator','admin')),
  created_at timestamptz not null default now()
);

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.staff where user_id = auth.uid());
$$;

-- ---------- Requests ----------
-- Service list lives in src/lib/services.ts; keep this check in sync.
create type public.request_status as enum
  ('new','contacted','agreed','paid','in_progress','completed','closed');

create table public.requests (
  id             uuid primary key default gen_random_uuid(),
  ref            text unique not null default upper(substr(md5(gen_random_uuid()::text), 1, 6)),
  service        text not null check (service in
                   ('attachment','internship','passport','partners','sponsors','clients','other')),
  full_name      text not null check (char_length(full_name) between 2 and 120),
  phone          text not null check (char_length(phone) between 9 and 20),
  email          text check (email is null or char_length(email) <= 200),
  location       text check (location is null or char_length(location) <= 80),
  details        text not null check (char_length(details) between 5 and 4000),
  status         public.request_status not null default 'new',
  assigned_to    uuid references public.staff(user_id) on delete set null,
  agreed_amount  numeric(12,2) check (agreed_amount is null or agreed_amount >= 0),
  mpesa_code     text,
  paid_at        timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index requests_status_created_idx on public.requests (status, created_at desc);

-- Internal notes / activity log, staff only
create table public.request_notes (
  id         uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests(id) on delete cascade,
  author_id  uuid references public.staff(user_id) on delete set null,
  body       text not null check (char_length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);

create index request_notes_request_idx on public.request_notes (request_id, created_at);

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

create trigger requests_touch before update on public.requests
  for each row execute function public.touch_updated_at();

-- ---------- Row level security ----------
alter table public.staff         enable row level security;
alter table public.requests      enable row level security;
alter table public.request_notes enable row level security;

create policy "staff see staff" on public.staff for select to authenticated using (public.is_staff());

-- No public insert/select policies: the public goes through the functions below.
create policy "staff read requests"   on public.requests for select to authenticated using (public.is_staff());
create policy "staff update requests" on public.requests for update to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "staff read notes" on public.request_notes for select to authenticated using (public.is_staff());
create policy "staff add notes"  on public.request_notes for insert to authenticated
  with check (public.is_staff() and author_id = auth.uid());

-- ---------- Public functions ----------
-- Submit a request and get its reference back.
create or replace function public.submit_request(
  p_service text, p_full_name text, p_phone text, p_email text, p_location text, p_details text
) returns text language plpgsql security definer set search_path = public as $$
declare v_ref text;
begin
  insert into public.requests (service, full_name, phone, email, location, details)
  values (p_service, trim(p_full_name), trim(p_phone),
          nullif(trim(coalesce(p_email,'')),''), nullif(trim(coalesce(p_location,'')),''), trim(p_details))
  returning ref into v_ref;
  return v_ref;
end $$;

-- Let a client check status with ref + phone (exposes only status and service).
create or replace function public.track_request(p_ref text, p_phone text)
returns table (ref text, service text, status public.request_status, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select r.ref, r.service, r.status, r.created_at
  from public.requests r
  where r.ref = upper(trim(p_ref))
    and right(regexp_replace(r.phone, '\D', '', 'g'), 9) = right(regexp_replace(p_phone, '\D', '', 'g'), 9);
$$;

revoke all on function public.submit_request(text,text,text,text,text,text) from public;
revoke all on function public.track_request(text,text) from public;
grant execute on function public.submit_request(text,text,text,text,text,text) to anon, authenticated;
grant execute on function public.track_request(text,text) to anon, authenticated;

-- ---------- Make someone staff ----------
-- After creating a user in Supabase Dashboard > Authentication > Users, run:
--   insert into public.staff (user_id, full_name, role)
--   select id, 'Your Name', 'admin' from auth.users where email = 'you@example.com';
