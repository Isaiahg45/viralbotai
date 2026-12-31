-- Update default credits for new users from 10 to 40
ALTER TABLE public.profiles 
ALTER COLUMN credits SET DEFAULT 40;

-- Drop existing daily credit functions
DROP FUNCTION IF EXISTS public.refresh_daily_credits();
DROP FUNCTION IF EXISTS public.claim_daily_credits(uuid);
DROP FUNCTION IF EXISTS public.can_receive_daily_credits(uuid);

-- Create new function to check if user can receive monthly credits (30 days)
CREATE OR REPLACE FUNCTION public.can_receive_monthly_credits(user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  last_update timestamp with time zone;
  has_subscription boolean;
BEGIN
  -- Check if user has active subscription
  SELECT EXISTS (
    SELECT 1 FROM subscription_data 
    WHERE subscription_data.user_id = can_receive_monthly_credits.user_id 
    AND subscribed = true
  ) INTO has_subscription;
  
  -- Subscribers don't get monthly free credits
  IF has_subscription THEN
    RETURN false;
  END IF;
  
  -- Get last update time
  SELECT updated_at INTO last_update
  FROM public.profiles 
  WHERE id = can_receive_monthly_credits.user_id;
  
  -- Check if 30 days have passed since last update
  RETURN (last_update IS NULL OR last_update < now() - INTERVAL '30 days');
END;
$$;

-- Create new function to claim monthly credits (40 credits every 30 days)
CREATE OR REPLACE FUNCTION public.claim_monthly_credits(user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Check if user can receive monthly credits
  IF NOT public.can_receive_monthly_credits(user_id) THEN
    RETURN false;
  END IF;
  
  -- Add 40 credits and update timestamp
  UPDATE public.profiles 
  SET credits = credits + 40,
      updated_at = now()
  WHERE id = user_id;
  
  RETURN true;
END;
$$;

-- Create function to add subscription credits on upgrade
CREATE OR REPLACE FUNCTION public.add_subscription_credits(user_id uuid, plan_credits integer)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Add plan credits on top of existing credits
  UPDATE public.profiles 
  SET credits = credits + plan_credits,
      updated_at = now()
  WHERE id = user_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'User profile not found';
  END IF;
END;
$$;