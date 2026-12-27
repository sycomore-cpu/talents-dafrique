-- Étape 1 : à passer AVANT de publier le nouveau code. Ne casse pas l'ancien.
-- Aucune donnée supprimée.
BEGIN;

-- Contacts : le sien, et ceux de l'autre partie d'une réservation acceptée.
CREATE OR REPLACE FUNCTION public.my_contacts()
RETURNS TABLE (id uuid, phone text, whatsapp text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.id, p.phone, p.whatsapp FROM profiles p
  WHERE p.id = auth.uid()
     OR EXISTS (SELECT 1 FROM reservations r WHERE r.client_id = auth.uid() AND r.talent_id = p.id
                AND r.contact_revealed AND r.status IN ('accepted','completed'))
     OR EXISTS (SELECT 1 FROM reservations r WHERE r.talent_id = auth.uid() AND r.client_id = p.id
                AND r.status IN ('accepted','completed'))
$$;
REVOKE ALL ON FUNCTION public.my_contacts() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_contacts() TO authenticated;

-- Personne ne peut se nommer administrateur ni lever sa propre suspension.
CREATE OR REPLACE FUNCTION public.current_is_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE((SELECT is_admin FROM profiles WHERE id = auth.uid()), false)
$$;

CREATE OR REPLACE FUNCTION public.guard_profile()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF current_user IN ('anon','authenticated') AND NOT public.current_is_admin() THEN
    IF TG_OP = 'INSERT' THEN
      NEW.is_admin := false;
      NEW.kory_balance := 10;
      NEW.trust_score := 0;
      NEW.review_count := 0;
      NEW.status := 'observation';
    ELSE
      NEW.is_admin := OLD.is_admin;
      NEW.trust_score := OLD.trust_score;
      NEW.review_count := OLD.review_count;
      IF OLD.status = 'suspendu' THEN NEW.status := OLD.status; END IF;
    END IF;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS guard_profile ON public.profiles;
CREATE TRIGGER guard_profile BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_profile();

-- On ne peut pas accepter sa propre demande pour obtenir un numéro.
CREATE OR REPLACE FUNCTION public.guard_reservation()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF current_user IN ('anon','authenticated') THEN
    IF TG_OP = 'INSERT' THEN
      NEW.status := 'pending';
      NEW.contact_revealed := false;
    ELSE
      IF NEW.client_id <> OLD.client_id OR NEW.talent_id <> OLD.talent_id THEN
        RAISE EXCEPTION 'Participants non modifiables';
      END IF;
      IF NEW.status <> OLD.status THEN
        IF NEW.status IN ('accepted','refused') AND (auth.uid() <> OLD.talent_id OR OLD.status <> 'pending') THEN
          RAISE EXCEPTION 'Seul le talent répond à une demande';
        END IF;
        IF NEW.status = 'completed' AND OLD.status <> 'accepted' THEN
          RAISE EXCEPTION 'Demande non acceptée';
        END IF;
        IF NEW.status = 'pending' THEN RAISE EXCEPTION 'Retour en attente interdit'; END IF;
      END IF;
      IF NEW.contact_revealed AND NOT OLD.contact_revealed AND OLD.status NOT IN ('accepted','completed') THEN
        RAISE EXCEPTION 'Demande non acceptée';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS guard_reservation ON public.reservations;
CREATE TRIGGER guard_reservation BEFORE INSERT OR UPDATE ON public.reservations
  FOR EACH ROW EXECUTE FUNCTION public.guard_reservation();

-- Écritures ouvertes à tout internet.
DROP POLICY IF EXISTS "Service role can insert" ON public.notifications;
DROP POLICY IF EXISTS "System can insert profiles" ON public.profiles;
CREATE POLICY "System can insert profiles" ON public.profiles
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
DROP POLICY IF EXISTS "System can insert kory transactions" ON public.kory_transactions;
CREATE POLICY "System can insert kory transactions" ON public.kory_transactions
  FOR INSERT TO authenticated WITH CHECK (true);

-- Une adresse mail ne doit plus servir de nom public à l'inscription.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_code text;
BEGIN
  LOOP
    v_code := upper(substring(md5(random()::text) from 1 for 8));
    EXIT WHEN NOT EXISTS (SELECT 1 FROM profiles WHERE parrain_code = v_code);
  END LOOP;
  INSERT INTO profiles (id, name, parrain_code, kory_balance)
  VALUES (NEW.id, COALESCE(NULLIF(NEW.raw_user_meta_data->>'full_name',''), 'Nouveau membre'), v_code, 10);
  INSERT INTO kory_transactions (user_id, amount, reason)
  VALUES (NEW.id, 10, 'Bienvenue sur Talents d''Afrique !');
  RETURN NEW;
EXCEPTION WHEN others THEN
  RAISE WARNING 'handle_new_user failed: %', SQLERRM;
  RETURN NEW;
END $$;

COMMIT;
