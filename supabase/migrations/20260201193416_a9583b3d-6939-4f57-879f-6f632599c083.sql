-- Speed up dashboard clip list queries (filter by user_id + order by created_at)
CREATE INDEX IF NOT EXISTS processed_videos_user_id_created_at_idx
ON public.processed_videos (user_id, created_at DESC);

-- Optional: speed up queries that filter by user_id + status (e.g., showing processing vs done)
CREATE INDEX IF NOT EXISTS processed_videos_user_id_status_created_at_idx
ON public.processed_videos (user_id, status, created_at DESC);