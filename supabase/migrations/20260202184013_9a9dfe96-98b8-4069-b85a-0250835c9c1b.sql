-- Reset all user credits to 15
UPDATE public.profiles
SET credits = 15, updated_at = now();

-- Log this action in credit_history for audit trail
INSERT INTO public.credit_history (user_id, amount, description)
SELECT id, 15 - credits, 'Admin reset all credits to 15'
FROM public.profiles
WHERE credits != 15;