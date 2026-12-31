-- Add daily credit refresh functionality
CREATE OR REPLACE FUNCTION public.refresh_daily_credits()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Give 5 credits to users who haven't received daily credits in the last 24 hours
  -- Only for free users (those without active subscriptions)
  UPDATE public.profiles 
  SET credits = credits + 5,
      updated_at = now()
  WHERE id NOT IN (
    -- Exclude users with active subscriptions
    SELECT DISTINCT user_id 
    FROM subscription_data 
    WHERE subscribed = true
  )
  AND (
    -- Users who haven't received credits today OR users who haven't been updated in 24+ hours
    DATE_TRUNC('day', updated_at) < DATE_TRUNC('day', now()) 
    OR updated_at < now() - INTERVAL '24 hours'
  );
END;
$$;

-- Create a function to check if user can receive daily credits
CREATE OR REPLACE FUNCTION public.can_receive_daily_credits(user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  last_update timestamp with time zone;
  is_subscribed boolean := false;
BEGIN
  -- Check if user has active subscription
  SELECT subscribed INTO is_subscribed
  FROM subscription_data 
  WHERE user_id = can_receive_daily_credits.user_id
  LIMIT 1;
  
  -- If user is subscribed, they don't get daily credits
  IF is_subscribed THEN
    RETURN false;
  END IF;
  
  -- Get last update time
  SELECT updated_at INTO last_update
  FROM public.profiles 
  WHERE id = can_receive_daily_credits.user_id;
  
  -- Check if 24 hours have passed since last update
  RETURN (last_update IS NULL OR last_update < now() - INTERVAL '24 hours');
END;
$$;

-- Function to claim daily credits for a specific user
CREATE OR REPLACE FUNCTION public.claim_daily_credits(user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Check if user can receive daily credits
  IF NOT public.can_receive_daily_credits(user_id) THEN
    RETURN false;
  END IF;
  
  -- Add 5 credits and update timestamp
  UPDATE public.profiles 
  SET credits = credits + 5,
      updated_at = now()
  WHERE id = user_id;
  
  RETURN true;
END;
$$;