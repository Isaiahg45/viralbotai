-- Add marketing email fields to profiles table
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS marketing_emails_enabled BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS unsubscribed_at TIMESTAMP WITH TIME ZONE NULL;

-- Add index for efficient querying of email recipients
CREATE INDEX IF NOT EXISTS idx_profiles_marketing_enabled 
ON public.profiles (marketing_emails_enabled) 
WHERE marketing_emails_enabled = true;