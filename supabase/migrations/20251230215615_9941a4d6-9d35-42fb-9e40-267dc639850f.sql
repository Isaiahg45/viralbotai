-- Deduct 600 excess credits from the user
-- They received 800 credits (4 x 200) but should have only received 200
UPDATE public.profiles 
SET credits = credits - 600, updated_at = now()
WHERE id = '4c82f93f-5e55-48e5-a513-65f4909156b8';

-- Log the correction in credit history
INSERT INTO public.credit_history (user_id, amount, description)
VALUES ('4c82f93f-5e55-48e5-a513-65f4909156b8', -600, 'Correction: Removed duplicate subscription credits');