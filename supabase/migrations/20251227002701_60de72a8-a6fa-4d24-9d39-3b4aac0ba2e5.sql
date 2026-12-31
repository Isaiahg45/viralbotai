-- Create table to track deleted accounts to prevent reuse
CREATE TABLE public.deleted_accounts (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  email text NOT NULL UNIQUE,
  original_user_id uuid NOT NULL,
  deleted_at timestamp with time zone NOT NULL DEFAULT now(),
  reason text DEFAULT 'User requested deletion'
);

-- Enable RLS
ALTER TABLE public.deleted_accounts ENABLE ROW LEVEL SECURITY;

-- Only service role can insert (edge functions)
-- No one can select from frontend (security)
CREATE POLICY "No public access to deleted accounts" 
ON public.deleted_accounts 
FOR ALL 
USING (false);