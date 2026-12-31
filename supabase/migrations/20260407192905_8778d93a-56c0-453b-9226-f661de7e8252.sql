ALTER TABLE public.social_accounts
ADD COLUMN followers_count integer NOT NULL DEFAULT 0,
ADD COLUMN total_likes integer NOT NULL DEFAULT 0,
ADD COLUMN total_views integer NOT NULL DEFAULT 0;