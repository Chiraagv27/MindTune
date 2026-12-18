-- RoboHash returns HTTP 403 for hash paths without a .png extension (Cloudflare).
-- New profiles should get the .png URL; existing rows are rewritten in place.

CREATE OR REPLACE FUNCTION public.assign_unique_robot()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  next_hash text;
  seed text;
  attempt integer;
BEGIN
  next_hash := substring(coalesce(NEW.avatar_url, '') FROM 'robohash\.org/([a-f0-9]{32})');

  IF next_hash IS NULL THEN
    seed := lower(trim(coalesce(nullif(NEW.email, ''), NEW.id::text)));
    attempt := 0;
    LOOP
      next_hash := md5(CASE WHEN attempt = 0 THEN seed ELSE seed || ':' || attempt::text END);
      EXIT WHEN NOT EXISTS (
        SELECT 1
        FROM public.pp_user_profiles
        WHERE robot_hash = next_hash
          AND id IS DISTINCT FROM NEW.id
      );
      attempt := attempt + 1;
      IF attempt > 25 THEN
        RAISE EXCEPTION 'robot_taken';
      END IF;
    END LOOP;
    NEW.avatar_url := 'https://robohash.org/' || next_hash || '.png?set=set1&size=128x128';
  ELSIF EXISTS (
    SELECT 1
    FROM public.pp_user_profiles
    WHERE robot_hash = next_hash
      AND id IS DISTINCT FROM NEW.id
  ) THEN
    RAISE EXCEPTION 'robot_taken';
  ELSE
    IF NEW.avatar_url IS NOT NULL AND NEW.avatar_url ~ '^https://robohash\.org/[a-f0-9]{32}\?' THEN
      NEW.avatar_url := regexp_replace(
        NEW.avatar_url,
        '^https://robohash\.org/([a-f0-9]{32})\?',
        'https://robohash.org/\1.png?'
      );
    END IF;
  END IF;

  NEW.robot_hash := next_hash;
  RETURN NEW;
END;
$$;

UPDATE public.pp_user_profiles
SET avatar_url = regexp_replace(
  avatar_url,
  '^https://robohash\.org/([a-f0-9]{32})\?',
  'https://robohash.org/\1.png?'
)
WHERE avatar_url ~ '^https://robohash\.org/[a-f0-9]{32}\?';