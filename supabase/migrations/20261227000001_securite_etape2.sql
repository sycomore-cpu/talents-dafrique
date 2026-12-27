-- Étape 2 : à passer APRÈS la publication du nouveau code.
-- Les numéros ne sont plus lisibles directement.
BEGIN;
REVOKE SELECT ON public.profiles FROM anon, authenticated;
GRANT SELECT (id, name, avatar_url, city, bio, is_talent, case_slug, sub_services, availability,
  photos, parrain_id, parrain_code, status, trust_score, kory_balance, is_admin, review_count,
  created_at, updated_at) ON public.profiles TO anon, authenticated;
COMMIT;

-- Retour arrière : GRANT SELECT ON public.profiles TO anon, authenticated;

-- Les deux noms publics qui sont des adresses mail (modifie 2 lignes) :
UPDATE public.profiles SET name = 'Nouveau membre' WHERE name ~ '^[^ @]+@[^ @]+\.[^ @]+$';
