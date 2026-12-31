-- Close the holes that let anyone edit credits, plans and other people's data.

-- 1. Credit and plan functions: only our own server may call these.
--    (They run as the database owner, and Postgres lets everyone call new
--    functions unless told otherwise.)
DO $$
DECLARE fn regprocedure;
BEGIN
  FOR fn IN
    SELECT p.oid::regprocedure
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname IN ('add_credits', 'add_subscription_credits',
                        'deduct_credits', 'process_subscription_update')
  LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC, anon, authenticated', fn);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', fn);
  END LOOP;
END $$;

-- 2. Take credits in one step so two requests at once can't spend the same ones.
CREATE OR REPLACE FUNCTION public.deduct_credits(user_id uuid, amount integer, description text DEFAULT 'Credit deduction')
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF amount IS NULL OR amount <= 0 THEN
    RAISE EXCEPTION 'Amount must be positive';
  END IF;

  UPDATE public.profiles p
  SET credits = p.credits - deduct_credits.amount, updated_at = now()
  WHERE p.id = deduct_credits.user_id AND p.credits >= deduct_credits.amount;

  IF NOT FOUND THEN
    RETURN false;
  END IF;

  INSERT INTO public.credit_history (user_id, amount, description)
  VALUES (deduct_credits.user_id, -deduct_credits.amount, deduct_credits.description);
  RETURN true;
END;
$function$;

-- 3. Monthly credits: signed-in people can claim, for themselves only, once.
CREATE OR REPLACE FUNCTION public.claim_monthly_credits(user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS DISTINCT FROM claim_monthly_credits.user_id THEN
    RAISE EXCEPTION 'You can only claim your own credits';
  END IF;

  -- Lock the row so two claims at once can't both succeed.
  PERFORM 1 FROM public.profiles p WHERE p.id = claim_monthly_credits.user_id FOR UPDATE;

  IF NOT public.can_receive_monthly_credits(claim_monthly_credits.user_id) THEN
    RETURN false;
  END IF;

  UPDATE public.profiles p
  SET credits = p.credits + 5, last_credits_claimed_at = now(), updated_at = now()
  WHERE p.id = claim_monthly_credits.user_id;

  INSERT INTO public.credit_history (user_id, amount, description)
  VALUES (claim_monthly_credits.user_id, 5, 'Monthly free credits');
  RETURN true;
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.claim_monthly_credits(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_monthly_credits(uuid) TO authenticated;

-- 4. Profiles: people can edit these fields and nothing else (not credits,
--    not the date they last claimed free ones).
REVOKE INSERT, UPDATE ON public.profiles FROM anon, authenticated;
GRANT INSERT (id, display_name, username, avatar_url) ON public.profiles TO authenticated;
GRANT UPDATE (display_name, username, avatar_url, onboarding_completed,
              marketing_emails_enabled, unsubscribed_at) ON public.profiles TO authenticated;

-- 5. Plans are written by our server after it checks with Stripe.
DROP POLICY IF EXISTS "Users can insert their own subscription data" ON public.subscription_data;
DROP POLICY IF EXISTS "Users can update their own subscription data" ON public.subscription_data;
REVOKE INSERT, UPDATE, DELETE ON public.subscription_data FROM anon, authenticated;

-- 6. Stop strangers listing every file in the video bucket. Existing video
--    links keep working because the bucket itself is still public.
DROP POLICY IF EXISTS "Public can view all videos in video-uploads" ON storage.objects;

-- 7. One welcome email per new account, and only for real new accounts.
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS welcome_email_sent_at timestamptz;

CREATE OR REPLACE FUNCTION public.claim_welcome_email(p_email text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  UPDATE public.profiles p
  SET welcome_email_sent_at = now()
  FROM auth.users u
  WHERE u.id = p.id
    AND lower(u.email) = lower(p_email)
    AND u.created_at > now() - interval '15 minutes'
    AND p.welcome_email_sent_at IS NULL;
  RETURN FOUND;
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.claim_welcome_email(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_welcome_email(text) TO service_role;

-- 8. Video records are written by our server. If people could change the file
--    path on a row, they could point it at someone else's video.
REVOKE INSERT, UPDATE ON public.processed_videos FROM anon, authenticated;
DO $$
DECLARE col text;
BEGIN
  FOREACH col IN ARRAY ARRAY['audio_suggestions', 'bulk_session_id'] LOOP
    IF EXISTS (SELECT 1 FROM information_schema.columns
               WHERE table_schema = 'public' AND table_name = 'processed_videos' AND column_name = col) THEN
      EXECUTE format('GRANT UPDATE (%I) ON public.processed_videos TO authenticated', col);
    END IF;
  END LOOP;
END $$;

-- 9. Credit packs: add the credits once per Stripe purchase.
CREATE TABLE IF NOT EXISTS public.credit_purchases (
  session_id text PRIMARY KEY,
  user_id uuid NOT NULL,
  credits integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.credit_purchases ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.credit_purchases FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.grant_credit_pack(p_session_id text, p_user_id uuid, p_credits integer)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.credit_purchases (session_id, user_id, credits)
  VALUES (p_session_id, p_user_id, p_credits)
  ON CONFLICT (session_id) DO NOTHING;
  IF NOT FOUND THEN
    RETURN false;
  END IF;
  PERFORM public.add_credits(p_user_id, p_credits, 'Credit pack');
  RETURN true;
END;
$function$;

-- 10. Daily limits on features that cost us money.
CREATE TABLE IF NOT EXISTS public.daily_usage (
  user_id uuid NOT NULL,
  action text NOT NULL,
  day date NOT NULL DEFAULT current_date,
  uses integer NOT NULL DEFAULT 1,
  PRIMARY KEY (user_id, action, day)
);
ALTER TABLE public.daily_usage ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.daily_usage FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.use_daily_limit(p_user_id uuid, p_action text, p_limit integer)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.daily_usage AS d (user_id, action)
  VALUES (p_user_id, p_action)
  ON CONFLICT (user_id, action, day) DO UPDATE SET uses = d.uses + 1 WHERE d.uses < p_limit;
  RETURN FOUND;
END;
$function$;

-- 11. Confirmation emails: one a minute and five a day for each address.
CREATE TABLE IF NOT EXISTS public.email_sends (
  email text NOT NULL,
  sent_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS email_sends_email_idx ON public.email_sends (email, sent_at);
ALTER TABLE public.email_sends ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.email_sends FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.claim_email_slot(p_email text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext(lower(p_email)));
  DELETE FROM public.email_sends WHERE sent_at < now() - interval '1 day';
  IF EXISTS (SELECT 1 FROM public.email_sends
             WHERE email = lower(p_email) AND sent_at > now() - interval '1 minute')
     OR (SELECT count(*) FROM public.email_sends WHERE email = lower(p_email)) >= 5 THEN
    RETURN false;
  END IF;
  INSERT INTO public.email_sends (email) VALUES (lower(p_email));
  RETURN true;
END;
$function$;

DO $$
DECLARE fn regprocedure;
BEGIN
  FOR fn IN
    SELECT p.oid::regprocedure
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname IN ('grant_credit_pack', 'use_daily_limit', 'claim_email_slot')
  LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC, anon, authenticated', fn);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', fn);
  END LOOP;
END $$;

-- 12. Connected social accounts and scheduled posts: people see and change only
--     their own. This replaces whatever rules are on the two tables now.
DO $$
DECLARE tbl text; pol record;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['social_accounts', 'scheduled_posts'] LOOP
    CONTINUE WHEN to_regclass('public.' || tbl) IS NULL;
    FOR pol IN SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = tbl LOOP
      EXECUTE format('DROP POLICY %I ON public.%I', pol.policyname, tbl);
    END LOOP;
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tbl);
    EXECUTE format('REVOKE ALL ON public.%I FROM anon', tbl);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated', tbl);
    EXECUTE format('CREATE POLICY "Only my own rows" ON public.%I FOR ALL TO authenticated
                    USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid())', tbl);
  END LOOP;

  -- A post can only go out through an account its owner connected.
  IF to_regclass('public.scheduled_posts') IS NOT NULL AND to_regclass('public.social_accounts') IS NOT NULL THEN
    CREATE POLICY "Only through my own accounts" ON public.scheduled_posts
      AS RESTRICTIVE FOR INSERT TO authenticated
      WITH CHECK (EXISTS (SELECT 1 FROM public.social_accounts a
                          WHERE a.id = social_account_id AND a.user_id = auth.uid()));
  END IF;
END $$;
