-- Simplify request workflow from 8 statuses to 5:
--   new -> agreed (Awaiting deposit) -> in_progress (deposit paid, working) -> completed
--   plus rejected
-- Existing rows in removed stages are migrated cleanly while keeping all notes/history.

update public.requests set status = 'new' where status = 'contacted';
update public.requests set status = 'in_progress' where status = 'paid';
update public.requests set status = 'completed' where status = 'closed';
