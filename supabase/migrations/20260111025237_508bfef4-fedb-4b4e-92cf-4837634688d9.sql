-- Add audio_suggestions column to processed_videos table
ALTER TABLE public.processed_videos 
ADD COLUMN audio_suggestions jsonb DEFAULT NULL;