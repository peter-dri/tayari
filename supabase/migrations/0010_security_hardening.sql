-- Remove unnecessary default privileges from anon and authenticated roles.
REVOKE TRUNCATE, REFERENCES, TRIGGER ON
  public.requests,
  public.request_notes,
  public.payment_attempts,
  public.request_files,
  public.services,
  public.staff
FROM anon, authenticated;

-- Restrict helper function used in authenticated staff RLS policies from anonymous RPC calls.
REVOKE EXECUTE ON FUNCTION public.is_staff() FROM anon;
