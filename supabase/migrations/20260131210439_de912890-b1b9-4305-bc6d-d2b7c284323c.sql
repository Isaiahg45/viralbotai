-- Create a table to track user login events
CREATE TABLE public.user_logins (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  logged_in_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.user_logins ENABLE ROW LEVEL SECURITY;

-- Create index for faster queries by user_id
CREATE INDEX idx_user_logins_user_id ON public.user_logins(user_id);

-- Admins can view all login records
CREATE POLICY "Admins can view all logins"
ON public.user_logins
FOR SELECT
USING (public.is_admin());

-- Users can view their own login history
CREATE POLICY "Users can view their own logins"
ON public.user_logins
FOR SELECT
USING (auth.uid() = user_id);

-- Allow inserts from authenticated users (for their own logins)
CREATE POLICY "Users can insert their own logins"
ON public.user_logins
FOR INSERT
WITH CHECK (auth.uid() = user_id);