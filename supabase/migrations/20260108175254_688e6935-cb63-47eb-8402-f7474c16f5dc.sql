-- Update default credits for new users from 40 to 25
ALTER TABLE public.profiles ALTER COLUMN credits SET DEFAULT 25;