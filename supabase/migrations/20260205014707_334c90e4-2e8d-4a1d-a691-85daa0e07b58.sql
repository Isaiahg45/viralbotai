-- Drop the insecure view
DROP VIEW IF EXISTS public.referral_sources_with_emails;

-- Create a secure SECURITY DEFINER function that only admins can call
-- This avoids exposing auth.users via a view
CREATE OR REPLACE FUNCTION public.get_referral_sources_with_emails()
RETURNS TABLE (
  id uuid,
  user_id uuid,
  sources text[],
  created_at timestamptz,
  email text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Only allow admins to call this function
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Access denied: Admin privileges required';
  END IF;
  
  RETURN QUERY
  SELECT 
    rs.id,
    rs.user_id,
    rs.sources,
    rs.created_at,
    u.email::text
  FROM public.referral_sources rs
  LEFT JOIN auth.users u ON rs.user_id = u.id
  ORDER BY rs.created_at DESC;
END;
$$;