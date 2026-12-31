
-- Fix 1: Update default credits for new profiles from 25 to 15 (first month bonus)
ALTER TABLE public.profiles 
ALTER COLUMN credits SET DEFAULT 15;

-- Fix 2: Update claim_monthly_credits to give 5 credits instead of 40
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
  
  -- Add 5 credits (recurring monthly amount for free users) and update the last_credits_claimed_at timestamp
  UPDATE public.profiles 
  SET credits = credits + 5,
      last_credits_claimed_at = now(),
      updated_at = now()
  WHERE id = user_id;
  
  -- Log the transaction
  INSERT INTO public.credit_history (user_id, amount, description)
  VALUES (user_id, 5, 'Monthly free credits');
  
  RETURN true;
END;
$function$;

-- Fix 3: Update the default credits fallback in process_subscription_update (both versions)
-- This updates the version with downgrade support
CREATE OR REPLACE FUNCTION public.process_subscription_update(
  p_user_id uuid, 
  p_subscribed boolean, 
  p_product_id text, 
  p_subscription_end timestamp with time zone, 
  p_credits_to_add integer, 
  p_is_downgrade boolean DEFAULT false, 
  p_from_enterprise boolean DEFAULT false, 
  p_new_credit_limit integer DEFAULT 0
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_existing_record subscription_data%ROWTYPE;
  v_was_subscribed boolean := false;
  v_previous_product_id text := null;
  v_is_new_subscription boolean := false;
  v_is_plan_change boolean := false;
  v_credits_added boolean := false;
  v_credits_reset boolean := false;
  v_current_credits integer := 0;
  v_new_credits integer := 0;
  v_status text := 'updated';
BEGIN
  -- Serialize all subscription updates per user_id across concurrent calls
  PERFORM pg_advisory_xact_lock(hashtextextended(p_user_id::text, 0));

  -- Lock existing row if present (waits rather than skipping)
  SELECT * INTO v_existing_record
  FROM public.subscription_data
  WHERE user_id = p_user_id
  FOR UPDATE;

  -- Get current credits
  SELECT credits INTO v_current_credits
  FROM public.profiles
  WHERE id = p_user_id;

  IF NOT FOUND THEN
    v_current_credits := 15; -- Default for new users (first month bonus)
  END IF;

  v_new_credits := v_current_credits;

  IF v_existing_record IS NULL THEN
    v_status := 'inserted_new';
    
    INSERT INTO public.subscription_data (user_id, subscribed, product_id, subscription_end)
    VALUES (p_user_id, p_subscribed, p_product_id, p_subscription_end)
    ON CONFLICT (user_id) DO UPDATE SET
      subscribed = EXCLUDED.subscribed,
      product_id = EXCLUDED.product_id,
      subscription_end = EXCLUDED.subscription_end,
      updated_at = now()
    RETURNING * INTO v_existing_record;

    v_is_new_subscription := p_subscribed;
  ELSE
    v_was_subscribed := v_existing_record.subscribed;
    v_previous_product_id := v_existing_record.product_id;
    
    v_is_new_subscription := (NOT v_was_subscribed) AND p_subscribed;
    v_is_plan_change := v_was_subscribed AND p_subscribed AND (p_product_id IS DISTINCT FROM v_previous_product_id);

    UPDATE public.subscription_data
    SET
      subscribed = p_subscribed,
      product_id = p_product_id,
      subscription_end = p_subscription_end,
      updated_at = now()
    WHERE user_id = p_user_id;
  END IF;

  -- Handle DOWNGRADE: cap or reset credits
  IF p_is_downgrade AND p_new_credit_limit > 0 THEN
    IF p_from_enterprise THEN
      -- From Enterprise: reset to new limit
      v_new_credits := p_new_credit_limit;
      v_credits_reset := true;
      
      UPDATE public.profiles
      SET credits = v_new_credits, updated_at = now()
      WHERE id = p_user_id;
      
      INSERT INTO public.credit_history (user_id, amount, description)
      VALUES (p_user_id, v_new_credits - v_current_credits, 'Credits reset on downgrade from Enterprise');
    ELSE
      -- From other tiers: cap at new limit if over
      IF v_current_credits > p_new_credit_limit THEN
        v_new_credits := p_new_credit_limit;
        v_credits_reset := true;
        
        UPDATE public.profiles
        SET credits = v_new_credits, updated_at = now()
        WHERE id = p_user_id;
        
        INSERT INTO public.credit_history (user_id, amount, description)
        VALUES (p_user_id, v_new_credits - v_current_credits, 'Credits capped on downgrade');
      END IF;
    END IF;
  END IF;

  -- Handle UPGRADE: add credits (with deduplication)
  IF (v_is_new_subscription OR v_is_plan_change) AND p_subscribed AND p_credits_to_add > 0 AND NOT p_is_downgrade THEN
    IF NOT EXISTS (
      SELECT 1
      FROM public.credit_history
      WHERE user_id = p_user_id
        AND description = 'Subscription credits'
        AND created_at > now() - interval '60 seconds'
    ) THEN
      PERFORM public.add_subscription_credits(p_user_id, p_credits_to_add);
      v_credits_added := true;
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'status', v_status,
    'was_subscribed', v_was_subscribed,
    'previous_product_id', v_previous_product_id,
    'is_new_subscription', v_is_new_subscription,
    'is_plan_change', v_is_plan_change,
    'credits_added', v_credits_added,
    'credits_amount', CASE WHEN v_credits_added THEN p_credits_to_add ELSE 0 END,
    'credits_reset', v_credits_reset,
    'new_credits', v_new_credits
  );
END;
$function$;
