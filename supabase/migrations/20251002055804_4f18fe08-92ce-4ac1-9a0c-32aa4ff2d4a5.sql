-- Give everyone unlimited credits temporarily
CREATE OR REPLACE FUNCTION public.deduct_credits(user_id uuid, amount integer)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Everyone has unlimited credits now
  RETURN true;
END;
$$;