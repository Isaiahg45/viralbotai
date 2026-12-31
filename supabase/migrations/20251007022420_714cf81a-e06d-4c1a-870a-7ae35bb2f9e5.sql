-- Reset the clip to trigger regeneration with Whisper subtitles
UPDATE processed_videos 
SET status = 'analyzed', 
    processed_video_url = NULL,
    processed_video_path = NULL,
    updated_at = now()
WHERE id = 'dcd58cd3-d2e8-40af-aeb9-9f11c14c4197';