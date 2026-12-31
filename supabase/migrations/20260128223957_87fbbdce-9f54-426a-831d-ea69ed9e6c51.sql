-- Delete referral source record for admin user only to trigger survey re-display for testing
DELETE FROM public.referral_sources 
WHERE user_id = '77f35dc5-b575-4a1e-b5d7-74764f301476';