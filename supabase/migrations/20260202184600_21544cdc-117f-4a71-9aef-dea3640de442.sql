-- Set admin account to 1 billion credits
UPDATE public.profiles 
SET credits = 1000000000, updated_at = now() 
WHERE id = '77f35dc5-b575-4a1e-b5d7-74764f301476';

-- Log the credit addition
INSERT INTO public.credit_history (user_id, amount, description)
VALUES ('77f35dc5-b575-4a1e-b5d7-74764f301476', 1000000000, 'Admin account set to 1 billion credits');