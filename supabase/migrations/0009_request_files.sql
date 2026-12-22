-- Private storage bucket for client-uploaded documents (CVs, abstracts, supporting files).
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'request-files',
  'request-files',
  false,
  4194304,
  ARRAY[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'image/jpeg',
    'image/png',
    'image/webp'
  ]
)
ON CONFLICT (id) DO NOTHING;

-- Metadata table linking uploaded files to requests.
CREATE TABLE IF NOT EXISTS public.request_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL REFERENCES public.requests(id) ON DELETE CASCADE,
  category text NOT NULL CHECK (category IN ('cv', 'abstract', 'supporting')),
  file_name text NOT NULL,
  storage_path text NOT NULL UNIQUE,
  mime_type text NOT NULL,
  size_bytes bigint NOT NULL CHECK (size_bytes > 0 AND size_bytes <= 4194304),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS request_files_request_id_idx ON public.request_files (request_id);

ALTER TABLE public.request_files ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Staff can read request files" ON public.request_files;
CREATE POLICY "Staff can read request files"
  ON public.request_files
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.staff s WHERE s.user_id = auth.uid()
    )
  );

GRANT SELECT, INSERT, UPDATE, DELETE ON public.request_files TO service_role;
GRANT SELECT ON public.request_files TO authenticated;
