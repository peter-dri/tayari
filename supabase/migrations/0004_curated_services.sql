-- Remove "Find clients" and "Something else" (0 existing requests).
-- Order: Attachment, Internship, Sponsors, Passport follow-up.
-- Clarify passport disclaimer: not a government agency, follow-up only, never ask for eCitizen passwords.

delete from public.services where slug in ('clients', 'other');

update public.services set sort_order = 10 where slug = 'attachment';
update public.services set sort_order = 20 where slug = 'internship';
update public.services set sort_order = 30 where slug = 'sponsors';
update public.services
set sort_order = 40,
    disclaimer = 'We are not a government agency. We only follow up on passport applications you have already submitted yourself — we never process applications, collect government fees, or ask for your eCitizen password.',
    ack_label = 'I have already applied for my passport myself.'
where slug = 'passport';
