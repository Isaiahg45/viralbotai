-- Update the deduct_credits function to actually deduct credits and enforce limits
CREATE OR REPLACE FUNCTION public.deduct_credits(user_id uuid, amount integer)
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
  
  RETURN true;
END;
$function$;

-- Create subscription_data table to track subscription information
CREATE TABLE IF NOT EXISTS public.subscription_data (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  subscribed boolean NOT NULL DEFAULT false,
  product_id text,
  subscription_end timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS on subscription_data
ALTER TABLE public.subscription_data ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for subscription_data
CREATE POLICY "Users can view their own subscription data"
ON public.subscription_data
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own subscription data"
ON public.subscription_data
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own subscription data"
ON public.subscription_data
FOR UPDATE
USING (auth.uid() = user_id);

-- Add trigger for updated_at
CREATE TRIGGER update_subscription_data_updated_at
BEFORE UPDATE ON public.subscription_data
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Update profiles default credits to 40 (free tier limit)
ALTER TABLE public.profiles 
ALTER COLUMN credits SET DEFAULT 40;