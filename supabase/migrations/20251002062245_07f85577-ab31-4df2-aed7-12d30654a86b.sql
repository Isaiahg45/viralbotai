-- Create table for processed videos
CREATE TABLE IF NOT EXISTS public.processed_videos (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  original_video_path TEXT NOT NULL,
  processed_video_path TEXT,
  processed_video_url TEXT,
  title TEXT NOT NULL,
  description TEXT,
  niche TEXT,
  platform TEXT,
  aspect_ratio TEXT,
  duration TEXT,
  hashtags TEXT[],
  status TEXT NOT NULL DEFAULT 'processing',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.processed_videos ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view their own videos"
  ON public.processed_videos
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own videos"
  ON public.processed_videos
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own videos"
  ON public.processed_videos
  FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own videos"
  ON public.processed_videos
  FOR DELETE
  USING (auth.uid() = user_id);

-- Create trigger for updated_at
CREATE TRIGGER update_processed_videos_updated_at
  BEFORE UPDATE ON public.processed_videos
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();