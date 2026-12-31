-- Deduct 1800 excess credits from the user who got 4x credits instead of 1x
UPDATE public.profiles 
SET credits = credits - 1800, updated_at = now() 
WHERE id = '15a064e8-5f0e-4a58-94fd-804ad5b10b5b';

-- Log the correction
INSERT INTO public.credit_history (user_id, amount, description)
VALUES ('15a064e8-5f0e-4a58-94fd-804ad5b10b5b', -1800, 'Correction: removed duplicate subscription credits');