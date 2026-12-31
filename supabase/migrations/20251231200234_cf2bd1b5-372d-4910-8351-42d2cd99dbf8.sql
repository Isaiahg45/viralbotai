-- Update the handle_new_user function to also add users to newsletter_subscriptions
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  -- Insert into profiles
  INSERT INTO public.profiles (id, display_name, username)
  VALUES (NEW.id,
          NEW.raw_user_meta_data ->> 'display_name',
          NEW.raw_user_meta_data ->> 'username');
  
  -- Also subscribe them to newsletter (only if email exists and not already subscribed)
  IF NEW.email IS NOT NULL THEN
    INSERT INTO public.newsletter_subscriptions (email, active)
    VALUES (LOWER(NEW.email), true)
    ON CONFLICT (email) DO NOTHING;
  END IF;
  
  RETURN NEW;
END;
$$;