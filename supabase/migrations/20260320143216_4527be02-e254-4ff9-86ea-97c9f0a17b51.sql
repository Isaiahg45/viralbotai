
-- Grant Free Pro to a partner account
UPDATE public.subscription_data
SET subscribed = true,
    product_id = 'prod_Tta1SjbGOkMC9Y',
    subscription_end = '2099-12-31T23:59:59Z',
    updated_at = now()
WHERE user_id = '4ff8eac4-b7fb-4f1c-982a-96f9a174fed3';

-- Add 100 Pro credits
SELECT public.add_credits('4ff8eac4-b7fb-4f1c-982a-96f9a174fed3'::uuid, 100, 'Free Pro plan granted');
