-- Deduct the extra 200 credits (user now has 430, should have 230 based on 200 sub credits + some bonus - 10 used)
-- Looking at history: 200*4 = 800 initial, -600 correction = 200, +200 duplicate = 400, -10 used = ~390 expected
-- But user has 430, so deducting 200 to correct to proper balance after subscription
UPDATE public.profiles 
SET credits = credits - 200, updated_at = now()
WHERE id = '4c82f93f-5e55-48e5-a513-65f4909156b8';

INSERT INTO public.credit_history (user_id, amount, description)
VALUES ('4c82f93f-5e55-48e5-a513-65f4909156b8', -200, 'Correction: Removed duplicate subscription credits (race condition fix)');