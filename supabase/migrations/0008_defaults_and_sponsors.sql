-- Add optional default agreed/deposit amounts per service, and narrow Sponsors scope
-- to student projects and university/campus events only.

alter table public.services
  add column if not exists default_amount numeric(12,2)
    check (default_amount is null or default_amount >= 0),
  add column if not exists default_deposit numeric(12,2)
    check (default_deposit is null or default_deposit >= 0);

update public.services
set who = 'Student projects & campus events',
    description = 'Sponsor sourcing for student projects and university/campus events only.',
    placeholder = 'e.g. Final-year project, campus tech week, university event',
    disclaimer = 'We only coordinate sponsorships for student projects and university/campus events.'
where slug = 'sponsors';
