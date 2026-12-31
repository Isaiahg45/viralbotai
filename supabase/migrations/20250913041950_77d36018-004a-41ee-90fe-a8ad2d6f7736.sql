-- Add username to profiles, ensure uniqueness, add triggers, and set up auth trigger for profile creation
-- 1) Add column if not exists
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS username TEXT;

-- 2) Ensure RLS already enabled; add unique constraint/index for username
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'profiles_username_unique'
  ) THEN
    ALTER TABLE public.profiles
    ADD CONSTRAINT profiles_username_unique UNIQUE (username);
  END IF;
END $$;

-- 3) Validation function for usernames
CREATE OR REPLACE FUNCTION public.validate_username()
RETURNS trigger AS $$
DECLARE
  uname TEXT := NEW.username;
BEGIN
  -- Allow null when user hasn't set username yet
  IF uname IS NULL THEN
    RETURN NEW;
  END IF;

  -- Trim spaces
  NEW.username := btrim(uname);

  -- Length rules: 3..16
  IF length(NEW.username) < 3 OR length(NEW.username) > 16 THEN
    RAISE EXCEPTION 'Username must be between 3 and 16 characters.' USING ERRCODE = '22023';
  END IF;

  -- Allowed chars: letters, numbers, underscore; must start with letter
  IF NEW.username !~ '^[A-Za-z][A-Za-z0-9_]*$' THEN
    RAISE EXCEPTION 'Username can only contain letters, numbers, and underscores, and must start with a letter.' USING ERRCODE = '22023';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 4) Attach validation trigger
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'profiles_validate_username'
  ) THEN
    CREATE TRIGGER profiles_validate_username
    BEFORE INSERT OR UPDATE OF username ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.validate_username();
  END IF;
END $$;

-- 5) Ensure updated_at trigger exists for profiles
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'profiles_set_updated_at'
  ) THEN
    CREATE TRIGGER profiles_set_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.update_profiles_updated_at();
  END IF;
END $$;

-- 6) Recreate handle_new_user to include username from metadata
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name, username)
  VALUES (NEW.id,
          NEW.raw_user_meta_data ->> 'display_name',
          NEW.raw_user_meta_data ->> 'username');
  RETURN NEW;
END;
$$;

-- 7) Create trigger on auth.users
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'on_auth_user_created'
  ) THEN
    CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();
  END IF;
END $$;
