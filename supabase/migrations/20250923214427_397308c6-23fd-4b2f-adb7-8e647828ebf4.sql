-- Add credits column to profiles table
ALTER TABLE public.profiles ADD COLUMN credits INTEGER NOT NULL DEFAULT 10;

-- Create a function to deduct credits safely
CREATE OR REPLACE FUNCTION public.deduct_credits(user_id uuid, amount integer)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_credits integer;
BEGIN
  -- Get current credits with row lock
  SELECT credits INTO current_credits 
  FROM public.profiles 
  WHERE id = user_id 
  FOR UPDATE;
  
  -- Check if user exists
  IF current_credits IS NULL THEN
    RAISE EXCEPTION 'User profile not found';
  END IF;
  
  -- Check if user has enough credits
  IF current_credits < amount THEN
    RETURN false;
  END IF;
  
  -- Deduct credits
  UPDATE public.profiles 
  SET credits = credits - amount,
      updated_at = now()
  WHERE id = user_id;
  
  RETURN true;
END;
$$;

-- Create a function to add credits (for admin use or purchases)
CREATE OR REPLACE FUNCTION public.add_credits(user_id uuid, amount integer)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.profiles 
  SET credits = credits + amount,
      updated_at = now()
  WHERE id = user_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'User profile not found';
  END IF;
END;
$$;