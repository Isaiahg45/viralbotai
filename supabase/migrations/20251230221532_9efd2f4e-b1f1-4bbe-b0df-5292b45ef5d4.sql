-- Fix duplicate subscription credits by serializing updates per user
-- and removing SKIP LOCKED behavior that allowed concurrent callers to enter the
-- "NOT FOUND" path and re-award credits.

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
AS $function$
DECLARE
  v_existing_record subscription_data%ROWTYPE;
  v_was_subscribed boolean := false;
  v_previous_product_id text := null;
  v_is_new_subscription boolean := false;
  v_is_plan_change boolean := false;
  v_credits_added boolean := false;
  v_status text := 'updated';
BEGIN
  -- Serialize all subscription updates per user_id across concurrent calls
  -- (prevents duplicates even if the subscription row does not exist yet)
  PERFORM pg_advisory_xact_lock(hashtextextended(p_user_id::text, 0));

  -- Lock existing row if present (waits rather than skipping)
  SELECT * INTO v_existing_record
  FROM public.subscription_data
  WHERE user_id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    v_status := 'inserted_new';

    INSERT INTO public.subscription_data (user_id, subscribed, product_id, subscription_end)
    VALUES (p_user_id, p_subscribed, p_product_id, p_subscription_end)
    ON CONFLICT (user_id) DO UPDATE SET
      subscribed = EXCLUDED.subscribed,
      product_id = EXCLUDED.product_id,
      subscription_end = EXCLUDED.subscription_end,
      updated_at = now()
    RETURNING * INTO v_existing_record;

    -- If row did not exist before and user is subscribed, this is a new subscription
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

  -- Add credits only for (new subscription OR plan change), and protect against rapid retries
  IF (v_is_new_subscription OR v_is_plan_change) AND p_subscribed AND p_credits_to_add > 0 THEN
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
    'credits_amount', CASE WHEN v_credits_added THEN p_credits_to_add ELSE 0 END
  );
END;
$function$;