-- Add bulk_session_id column to identify videos uploaded in the same bulk session
ALTER TABLE public.processed_videos 
ADD COLUMN bulk_session_id UUID DEFAULT NULL;

-- Add index for efficient grouping queries
CREATE INDEX idx_processed_videos_bulk_session ON public.processed_videos (bulk_session_id) WHERE bulk_session_id IS NOT NULL;

-- Add comment for clarity
COMMENT ON COLUMN public.processed_videos.bulk_session_id IS 'Groups videos uploaded together in a bulk session. NULL for single uploads.';