-- Add email column to processed_videos table
ALTER TABLE public.processed_videos 
ADD COLUMN user_email text;

-- Create an index for faster lookups by email
CREATE INDEX idx_processed_videos_user_email ON public.processed_videos(user_email);