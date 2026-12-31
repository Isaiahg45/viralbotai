-- Create newsletter_subscriptions table
CREATE TABLE IF NOT EXISTS public.newsletter_subscriptions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  subscribed_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  active BOOLEAN NOT NULL DEFAULT true
);

-- Enable Row Level Security
ALTER TABLE public.newsletter_subscriptions ENABLE ROW LEVEL SECURITY;

-- Policy: Anyone can insert (subscribe)
CREATE POLICY "Anyone can subscribe to newsletter"
ON public.newsletter_subscriptions
FOR INSERT
WITH CHECK (true);

-- Policy: Only service role can view subscriptions (for admin/privacy)
CREATE POLICY "Only admins can view subscriptions"
ON public.newsletter_subscriptions
FOR SELECT
USING (false);

-- Add index for email lookups
CREATE INDEX idx_newsletter_email ON public.newsletter_subscriptions(email);

-- Add comment
COMMENT ON TABLE public.newsletter_subscriptions IS 'Newsletter email subscriptions. Anyone can insert (subscribe), but only admins can view the list for privacy reasons.';