-- Update the process_subscription_update function to preserve rollover credits
-- Credit Rules:
-- UPGRADE: Add credits for the new plan (rollover preserved)
-- DOWNGRADE from Enterprise: RESET credits to new plan's limit
-- DOWNGRADE from Premium/Pro: KEEP all credits (rollover preserved, no capping)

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
AS $$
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
    v_current_credits := 40; -- Default for new users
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

  -- Handle UPGRADE: Add credits (rollover - add to existing credits)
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
      v_new_credits := v_current_credits + p_credits_to_add;
    END IF;
  END IF;

  -- Handle DOWNGRADE from Enterprise ONLY: Reset credits to new plan's limit
  -- For downgrades from Premium/Pro: Keep all credits (rollover preserved)
  IF p_is_downgrade AND p_from_enterprise AND p_new_credit_limit > 0 THEN
    -- From Enterprise: ALWAYS reset to new plan's limit
    UPDATE public.profiles 
    SET credits = p_new_credit_limit, updated_at = now()
    WHERE id = p_user_id;
    
    v_new_credits := p_new_credit_limit;
    v_credits_reset := true;
    
    -- Log the reset
    INSERT INTO public.credit_history (user_id, amount, description)
    VALUES (p_user_id, p_new_credit_limit - v_current_credits, 
            'Plan downgrade from Enterprise: credits reset to ' || p_new_credit_limit);
  END IF;

  -- Handle cancellation to FREE - keep credits but they can exceed 40 limit (rollover)
  -- We do NOT reset credits on cancellation - user keeps their rollover
  IF NOT p_subscribed AND v_was_subscribed THEN
    -- Just log the cancellation, don't reset credits
    INSERT INTO public.credit_history (user_id, amount, description)
    VALUES (p_user_id, 0, 'Subscription cancelled - rollover credits preserved');
  END IF;

  RETURN jsonb_build_object(
    'status', v_status,
    'was_subscribed', v_was_subscribed,
    'previous_product_id', v_previous_product_id,
    'is_new_subscription', v_is_new_subscription,
    'is_plan_change', v_is_plan_change,
    'credits_added', v_credits_added,
    'credits_reset', v_credits_reset,
    'credits_amount', CASE WHEN v_credits_added THEN p_credits_to_add ELSE 0 END,
    'new_credits', v_new_credits,
    'current_credits', v_current_credits
  );
END;
$$;