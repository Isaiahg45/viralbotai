-- Insert subscription data for free Pro user
INSERT INTO public.subscription_data (user_id, subscribed, product_id, subscription_end)
VALUES ('239267c4-aa20-445c-8aa7-726bb77d4438', true, 'prod_Tta1SjbGOkMC9Y', '2099-12-31T23:59:59Z')
ON CONFLICT (user_id) DO UPDATE SET
  subscribed = true,
  product_id = 'prod_Tta1SjbGOkMC9Y',
  subscription_end = '2099-12-31T23:59:59Z',
  updated_at = now();

-- Add 100 Pro credits
SELECT public.add_credits('239267c4-aa20-445c-8aa7-726bb77d4438'::uuid, 100, 'Free Pro plan - marketer partnership');