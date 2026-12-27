// Colonnes de `profiles` lisibles par tous. `phone` et `whatsapp` en sont
// exclus : ils passent par la fonction SQL `my_contacts()`.
export const PROFILE_COLUMNS =
  'id, name, avatar_url, city, bio, is_talent, case_slug, sub_services, availability, photos, parrain_id, parrain_code, status, trust_score, kory_balance, is_admin, review_count, created_at, updated_at'
