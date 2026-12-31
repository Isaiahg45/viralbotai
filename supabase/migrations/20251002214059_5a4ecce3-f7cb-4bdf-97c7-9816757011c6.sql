-- Make the video-uploads bucket public so videos can be accessed
UPDATE storage.buckets 
SET public = true 
WHERE id = 'video-uploads';