-- Add srt_subtitles column to processed_videos table
ALTER TABLE processed_videos ADD COLUMN IF NOT EXISTS srt_subtitles TEXT;