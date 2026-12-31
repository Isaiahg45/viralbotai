-- Fix the can_receive_daily_credits function to not check subscription_data
CREATE OR REPLACE FUNCTION public.can_receive_daily_credits(user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  last_update timestamp with time zone;
BEGIN
  -- Get last update time
  SELECT updated_at INTO last_update
  FROM public.profiles 
  WHERE id = can_receive_daily_credits.user_id;
  
  -- Check if 24 hours have passed since last update
  RETURN (last_update IS NULL OR last_update < now() - INTERVAL '24 hours');
END;
$$;

-- Create storage bucket for video uploads if it doesn't exist
INSERT INTO storage.buckets (id, name, public) 
VALUES ('video-uploads', 'video-uploads', false)
ON CONFLICT (id) DO NOTHING;

-- Enable RLS for video-uploads bucket
CREATE POLICY "Users can upload their own videos"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'video-uploads' 
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Users can read their own videos"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'video-uploads' 
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Users can delete their own videos"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'video-uploads' 
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Service role can access all videos for processing
CREATE POLICY "Service role can access all videos"
ON storage.objects FOR ALL
TO service_role
USING (bucket_id = 'video-uploads')
WITH CHECK (bucket_id = 'video-uploads');