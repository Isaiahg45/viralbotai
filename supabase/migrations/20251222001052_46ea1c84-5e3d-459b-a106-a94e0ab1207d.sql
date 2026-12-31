-- Add a dedicated column to track when monthly credits were last claimed
ALTER TABLE public.profiles 
ADD COLUMN last_credits_claimed_at timestamp with time zone DEFAULT NULL;

-- Update existing users who have claimed monthly credits based on credit_history
UPDATE public.profiles p
SET last_credits_claimed_at = (
  SELECT MAX(ch.created_at) 
  FROM credit_history ch 
  WHERE ch.user_id = p.id 
  AND ch.description = 'Monthly free credits'
);

-- Update the can_receive_monthly_credits function to use the new column
CREATE OR REPLACE FUNCTION public.can_receive_monthly_credits(user_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  last_claim timestamp with time zone;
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
  
  -- Get last credits claimed time from the dedicated column
  SELECT last_credits_claimed_at INTO last_claim
  FROM public.profiles 
  WHERE id = can_receive_monthly_credits.user_id;
  
  -- Check if 30 days have passed since last claim (or never claimed)
  RETURN (last_claim IS NULL OR last_claim < now() - INTERVAL '30 days');
END;
$function$;

-- Update the claim_monthly_credits function to update the new column
CREATE OR REPLACE FUNCTION public.claim_monthly_credits(user_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  -- Check if user can receive monthly credits
  IF NOT public.can_receive_monthly_credits(user_id) THEN
    RETURN false;
  END IF;
  
  -- Add 40 credits and update the last_credits_claimed_at timestamp
  UPDATE public.profiles 
  SET credits = credits + 40,
      last_credits_claimed_at = now(),
      updated_at = now()
  WHERE id = user_id;
  
  -- Log the transaction
  INSERT INTO public.credit_history (user_id, amount, description)
  VALUES (user_id, 40, 'Monthly free credits');
  
  RETURN true;
END;
$function$;