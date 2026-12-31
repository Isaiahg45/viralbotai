-- Create referral_sources table to track how users found ViralBot AI
CREATE TABLE public.referral_sources (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  sources TEXT[] NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  CONSTRAINT unique_user_referral UNIQUE (user_id)
);

-- Enable Row Level Security
ALTER TABLE public.referral_sources ENABLE ROW LEVEL SECURITY;

-- Users can insert their own referral source
CREATE POLICY "Users can insert their own referral source"
ON public.referral_sources
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Users can view their own referral source
CREATE POLICY "Users can view their own referral source"
ON public.referral_sources
FOR SELECT
USING (auth.uid() = user_id);

-- Admins can view all referral sources for analytics
CREATE POLICY "Admins can view all referral sources"
ON public.referral_sources
FOR SELECT
USING (public.is_admin());