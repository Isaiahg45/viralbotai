-- Create an atomic function that uses row-level locking to prevent race conditions
-- This ensures only ONE request can add credits for a subscription change
CREATE OR REPLACE FUNCTION public.process_subscription_update(
  p_user_id uuid,
  p_subscribed boolean,
  p_product_id text,
  p_subscription_end timestamp with time zone,
  p_credits_to_add integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_existing_record subscription_data%ROWTYPE;
  v_was_subscribed boolean;
  v_previous_product_id text;
  v_is_new_subscription boolean;
  v_is_plan_change boolean;
  v_credits_added boolean := false;
BEGIN
  -- First, try to get and lock the existing row
  -- FOR UPDATE SKIP LOCKED ensures concurrent requests don't wait, they just skip
  SELECT * INTO v_existing_record
  FROM subscription_data
  WHERE user_id = p_user_id
  FOR UPDATE SKIP LOCKED;
  
  -- If we couldn't lock the row (another transaction has it), just update and return
  IF NOT FOUND THEN
    -- No existing record, insert new one
    INSERT INTO subscription_data (user_id, subscribed, product_id, subscription_end)
    VALUES (p_user_id, p_subscribed, p_product_id, p_subscription_end)
    ON CONFLICT (user_id) DO UPDATE SET
      subscribed = EXCLUDED.subscribed,
      product_id = EXCLUDED.product_id,
      subscription_end = EXCLUDED.subscription_end,
      updated_at = now();
    
    -- For brand new users, add credits if they have a subscription
    IF p_subscribed AND p_credits_to_add > 0 THEN
      -- Check if credits were already added in the last 60 seconds (extra safety)
      IF NOT EXISTS (
        SELECT 1 FROM credit_history 
        WHERE user_id = p_user_id 
          AND description = 'Subscription credits'
          AND created_at > now() - interval '60 seconds'
      ) THEN
        PERFORM add_subscription_credits(p_user_id, p_credits_to_add);
        v_credits_added := true;
      END IF;
    END IF;
    
    RETURN jsonb_build_object(
      'status', 'inserted_new',
      'credits_added', v_credits_added,
      'credits_amount', CASE WHEN v_credits_added THEN p_credits_to_add ELSE 0 END
    );
  END IF;
  
  -- We have the lock, check the previous state
  v_was_subscribed := v_existing_record.subscribed;
  v_previous_product_id := v_existing_record.product_id;
  
  -- Determine if this is a new subscription or plan change
  v_is_new_subscription := NOT v_was_subscribed AND p_subscribed;
  v_is_plan_change := v_was_subscribed AND p_subscribed AND p_product_id IS DISTINCT FROM v_previous_product_id;
  
  -- Update the subscription data
  UPDATE subscription_data
  SET 
    subscribed = p_subscribed,
    product_id = p_product_id,
    subscription_end = p_subscription_end,
    updated_at = now()
  WHERE user_id = p_user_id;
  
  -- Only add credits if it's a new subscription or plan upgrade
  -- AND no credits were added in the last 60 seconds (prevents duplicate from rapid calls)
  IF (v_is_new_subscription OR v_is_plan_change) AND p_credits_to_add > 0 THEN
    -- Double-check: no credits added in the last 60 seconds
    IF NOT EXISTS (
      SELECT 1 FROM credit_history 
      WHERE user_id = p_user_id 
        AND description = 'Subscription credits'
        AND created_at > now() - interval '60 seconds'
    ) THEN
      PERFORM add_subscription_credits(p_user_id, p_credits_to_add);
      v_credits_added := true;
    END IF;
  END IF;
  
  RETURN jsonb_build_object(
    'status', 'updated',
    'was_subscribed', v_was_subscribed,
    'previous_product_id', v_previous_product_id,
    'is_new_subscription', v_is_new_subscription,
    'is_plan_change', v_is_plan_change,
    'credits_added', v_credits_added,
    'credits_amount', CASE WHEN v_credits_added THEN p_credits_to_add ELSE 0 END
  );
END;
$$;