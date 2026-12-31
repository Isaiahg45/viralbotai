-- Create a view that joins referral_sources with user emails for admin viewing
CREATE VIEW public.referral_sources_with_emails
WITH (security_invoker=on) AS
SELECT 
  rs.id,
  rs.user_id,
  rs.sources,
  rs.created_at,
  u.email
FROM public.referral_sources rs
LEFT JOIN auth.users u ON rs.user_id = u.id
ORDER BY rs.created_at DESC;

-- Grant select access to authenticated users (RLS will control actual access)
GRANT SELECT ON public.referral_sources_with_emails TO authenticated;

-- Create RLS policy on the underlying table allowing admins to view with emails via this view
-- The view uses security_invoker=on, so RLS policies on referral_sources apply
-- Admins already have a SELECT policy on referral_sources