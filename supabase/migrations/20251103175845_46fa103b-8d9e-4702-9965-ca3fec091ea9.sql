-- Add public read access to video-uploads bucket
-- This allows video elements to load videos without authentication issues
CREATE POLICY "Public can view all videos in video-uploads"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'video-uploads');