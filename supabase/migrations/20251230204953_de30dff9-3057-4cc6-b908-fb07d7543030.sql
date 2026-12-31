
-- Fix the can_receive_monthly_credits function to require account to be at least 30 days old
CREATE OR REPLACE FUNCTION public.can_receive_monthly_credits(user_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  account_created_at timestamp with time zone;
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
  
  -- Get account creation date and last credits claimed time
  SELECT created_at, last_credits_claimed_at INTO account_created_at, last_claim
  FROM public.profiles 
  WHERE id = can_receive_monthly_credits.user_id;
  
  -- Account must be at least 30 days old to claim monthly credits
  IF account_created_at > now() - INTERVAL '30 days' THEN
    RETURN false;
  END IF;
  
  -- Check if 30 days have passed since last claim (or never claimed)
  RETURN (last_claim IS NULL OR last_claim < now() - INTERVAL '30 days');
END;
$function$;

-- Fix the affected user's credits back to 40
UPDATE public.profiles 
SET credits = 40, last_credits_claimed_at = NULL
WHERE id = '4c82f93f-5e55-48e5-a513-65f4909156b8';

-- Remove the erroneous credit history entry
DELETE FROM public.credit_history 
WHERE user_id = '4c82f93f-5e55-48e5-a513-65f4909156b8' 
AND description = 'Monthly free credits';
