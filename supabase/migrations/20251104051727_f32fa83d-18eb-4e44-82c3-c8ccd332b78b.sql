-- Add trim columns to processed_videos table
ALTER TABLE processed_videos 
ADD COLUMN IF NOT EXISTS trim_start TEXT,
ADD COLUMN IF NOT EXISTS trim_end TEXT;