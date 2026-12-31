-- Add transcription_text column to store the extracted audio text
ALTER TABLE public.processed_videos 
ADD COLUMN transcription_text TEXT;