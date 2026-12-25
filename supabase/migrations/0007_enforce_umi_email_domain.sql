-- 0007_enforce_umi_email_domain.sql
-- Enforce @edu.umi.ac.ma email domain at the database level

CREATE OR REPLACE FUNCTION public.enforce_umi_email_domain()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF lower(NEW.email) NOT LIKE '%@edu.umi.ac.ma' THEN
    RAISE EXCEPTION 'Only @edu.umi.ac.ma academic emails are allowed.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_umi_email_on_profiles ON public.profiles;
CREATE TRIGGER trg_enforce_umi_email_on_profiles
  BEFORE INSERT OR UPDATE OF email ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.enforce_umi_email_domain();
