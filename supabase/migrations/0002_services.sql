-- Move offered services from hardcoded code into public.services so staff
-- can add, edit, hide/show, and delete services from /admin/services.

-- Fix mutable search_path lint on existing trigger helper.
create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------- Services ----------
create table if not exists public.services (
  slug        text primary key check (slug ~ '^[a-z0-9][a-z0-9-]{0,49}$'),
  name        text not null check (char_length(name) between 2 and 80),
  who         text not null default '' check (char_length(who) <= 80),
  description text not null check (char_length(description) between 2 and 300),
  placeholder text not null default 'Describe what you need help with…' check (char_length(placeholder) <= 300),
  disclaimer  text check (disclaimer is null or char_length(disclaimer) <= 500),
  ack_label   text check (ack_label is null or char_length(ack_label) <= 200),
  icon        text not null default 'other'
              check (icon in ('attachment','internship','passport','partners','sponsors','clients','other')),
  sort_order  integer not null default 100,
  active      boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists services_active_sort_idx
  on public.services (active, sort_order, created_at);

drop trigger if exists services_touch on public.services;
create trigger services_touch before update on public.services
  for each row execute function public.touch_updated_at();

-- Seed existing services (idempotent).
insert into public.services (slug, name, who, description, placeholder, disclaimer, ack_label, icon, sort_order, active)
values
  ('attachment', 'Attachment', 'Students',
   'Industrial attachment placements matched to your course and location.',
   'Your course, institution, year of study, preferred location and attachment dates…',
   null, null, 'attachment', 10, true),
  ('internship', 'Internship', 'Students & graduates',
   'Internship opportunities connected to your field of study.',
   'Your field, qualifications, preferred location and when you can start…',
   null, null, 'internship', 20, true),
  ('passport', 'Passport follow-up', 'Individuals',
   'Progress follow-up on a passport application you already submitted.',
   'When and where you applied, and your application/tracking number if you have it…',
   'We do not process passport applications or collect government fees. You must have applied yourself through the official government channel first.',
   'I have already applied for my passport myself.',
   'passport', 30, true),
  ('partners', 'Business partners', 'Businesses',
   'Curated introductions to the right partners for your business.',
   'What your business does and the kind of partner you are looking for…',
   null, null, 'partners', 40, true),
  ('sponsors', 'Sponsors', 'Students, events & projects',
   'Sponsor sourcing for your education, event, or project.',
   'What needs sponsoring, how much support you need, and by when…',
   null, null, 'sponsors', 50, true),
  ('clients', 'Find clients', 'Businesses',
   'Targeted outreach to connect your business with real customers.',
   'What you sell, who your ideal customers are, and where…',
   null, null, 'clients', 60, true),
  ('other', 'Something else', 'Anyone',
   'Need help coordinating something else? Tell us what you''re looking for.',
   'Describe what you need help with…',
   null, null, 'other', 70, true)
on conflict (slug) do nothing;

-- ---------- Link requests.service -> public.services(slug) ----------
alter table public.requests drop constraint if exists requests_service_check;
alter table public.requests drop constraint if exists requests_service_fkey;
alter table public.requests
  add constraint requests_service_fkey
  foreign key (service) references public.services(slug)
  on update cascade on delete restrict;

create index if not exists requests_service_idx on public.requests (service);

-- ---------- Validate service dynamically in submit_request ----------
create or replace function public.submit_request(
  p_service text,
  p_full_name text,
  p_phone text,
  p_email text,
  p_location text,
  p_details text,
  p_passport_ack boolean default false
) returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ref       text;
  v_active    boolean;
  v_needs_ack boolean;
  v_phone9    text := right(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g'), 9);
begin
  select s.active, (s.ack_label is not null)
    into v_active, v_needs_ack
    from public.services s
   where s.slug = p_service;

  if not found or not v_active then
    raise exception 'invalid_service';
  end if;

  if v_needs_ack and not coalesce(p_passport_ack, false) then
    raise exception 'passport_ack_required';
  end if;

  if (select count(*) from public.requests r
       where right(regexp_replace(r.phone, '\D', '', 'g'), 9) = v_phone9
         and r.created_at > now() - interval '24 hours') >= 3 then
    raise exception 'rate_limited';
  end if;

  for i in 1..5 loop
    begin
      insert into public.requests (ref, service, full_name, phone, email, location, details)
      values (upper(substr(md5(gen_random_uuid()::text), 1, 6)),
              p_service, trim(p_full_name), trim(p_phone),
              nullif(trim(coalesce(p_email, '')), ''),
              nullif(trim(coalesce(p_location, '')), ''),
              trim(p_details))
      returning ref into v_ref;
      return v_ref;
    exception when unique_violation then
      -- reference already taken: try another
    end;
  end loop;
  raise exception 'could not allocate a reference';
end $$;

revoke all on function public.submit_request(text,text,text,text,text,text,boolean) from public;
grant execute on function public.submit_request(text,text,text,text,text,text,boolean) to anon, authenticated;

-- ---------- Row level security & explicit privileges ----------
alter table public.services enable row level security;

grant select on public.services to anon, authenticated;
grant insert, update, delete on public.services to authenticated;

drop policy if exists "anyone read services" on public.services;
create policy "anyone read services" on public.services
  for select to anon, authenticated using (true);

drop policy if exists "staff insert services" on public.services;
create policy "staff insert services" on public.services
  for insert to authenticated with check (public.is_staff());

drop policy if exists "staff update services" on public.services;
create policy "staff update services" on public.services
  for update to authenticated using (public.is_staff()) with check (public.is_staff());

drop policy if exists "staff delete services" on public.services;
create policy "staff delete services" on public.services
  for delete to authenticated using (public.is_staff());
