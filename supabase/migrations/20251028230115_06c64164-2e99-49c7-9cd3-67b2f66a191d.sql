-- Create credit_history table to track all credit transactions
CREATE TABLE public.credit_history (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  amount INTEGER NOT NULL,
  description TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.credit_history ENABLE ROW LEVEL SECURITY;

-- Create policy for users to view their own credit history
CREATE POLICY "Users can view their own credit history"
ON public.credit_history
FOR SELECT
USING (auth.uid() = user_id);

-- Create index for faster queries
CREATE INDEX idx_credit_history_user_id ON public.credit_history(user_id);
CREATE INDEX idx_credit_history_created_at ON public.credit_history(user_id, created_at DESC);

-- Update the deduct_credits function to log transactions
CREATE OR REPLACE FUNCTION public.deduct_credits(user_id uuid, amount integer, description text DEFAULT 'Credit deduction')
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  current_credits integer;
BEGIN
  -- Get current credits
  SELECT credits INTO current_credits
  FROM public.profiles 
  WHERE id = user_id;
  
  IF NOT FOUND THEN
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
  
  -- Log the transaction
  INSERT INTO public.credit_history (user_id, amount, description)
  VALUES (user_id, -amount, description);
  
  RETURN true;
END;
$function$;

-- Update add_credits function to log transactions
CREATE OR REPLACE FUNCTION public.add_credits(user_id uuid, amount integer, description text DEFAULT 'Credits added')
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  UPDATE public.profiles 
  SET credits = credits + amount,
      updated_at = now()
  WHERE id = user_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'User profile not found';
  END IF;
  
  -- Log the transaction
  INSERT INTO public.credit_history (user_id, amount, description)
  VALUES (user_id, amount, description);
END;
$function$;

-- Update claim_monthly_credits function to log transactions
CREATE OR REPLACE FUNCTION public.claim_monthly_credits(user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  -- Check if user can receive monthly credits
  IF NOT public.can_receive_monthly_credits(user_id) THEN
    RETURN false;
  END IF;
  
  -- Add 40 credits and update timestamp
  UPDATE public.profiles 
  SET credits = credits + 40,
      updated_at = now()
  WHERE id = user_id;
  
  -- Log the transaction
  INSERT INTO public.credit_history (user_id, amount, description)
  VALUES (user_id, 40, 'Monthly free credits');
  
  RETURN true;
END;
$function$;

-- Update add_subscription_credits function to log transactions
CREATE OR REPLACE FUNCTION public.add_subscription_credits(user_id uuid, plan_credits integer)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  -- Add plan credits on top of existing credits
  UPDATE public.profiles 
  SET credits = credits + plan_credits,
      updated_at = now()
  WHERE id = user_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'User profile not found';
  END IF;
  
  -- Log the transaction
  INSERT INTO public.credit_history (user_id, amount, description)
  VALUES (user_id, plan_credits, 'Subscription credits');
END;
$function$;