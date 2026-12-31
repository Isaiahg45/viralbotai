
-- Reset all free tier users to 5 credits, except admin account
UPDATE public.profiles 
SET credits = 5, updated_at = now()
WHERE id != '77f35dc5-b575-4a1e-b5d7-74764f301476'  -- Exclude admin
  AND id NOT IN (
    SELECT user_id FROM public.subscription_data WHERE subscribed = true
  );

-- Log this action in credit history for audit
INSERT INTO public.credit_history (user_id, amount, description)
SELECT id, 5 - credits, 'Credit reset: Free tier adjustment to 5 credits'
FROM public.profiles
WHERE id != '77f35dc5-b575-4a1e-b5d7-74764f301476'
  AND id NOT IN (
    SELECT user_id FROM public.subscription_data WHERE subscribed = true
  );
