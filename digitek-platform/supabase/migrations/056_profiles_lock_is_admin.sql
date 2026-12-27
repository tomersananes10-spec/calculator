-- SECURITY (24.12.2026) — privilege-escalation fix on public.profiles.
--
-- The RLS policy "Users can update own profile" is USING (auth.uid() = id) with
-- NO WITH CHECK and no column restriction, while anon + authenticated held a
-- TABLE-WIDE INSERT/UPDATE grant covering *every* column — including is_admin.
-- Any logged-in user could therefore run:
--     UPDATE public.profiles SET is_admin = true WHERE id = auth.uid();
-- and promote themselves to admin. Since is_admin()/check_is_admin() gate the
-- entire admin surface (admin panel, roved5 CRUD, admin_documents, etc.), this
-- was a full takeover of admin privileges.
--
-- A column-level REVOKE cannot remove a table-level grant, so we drop the blanket
-- INSERT/UPDATE grant and re-grant column-level access to every previously-allowed
-- column EXCEPT is_admin. Profile.tsx (id/full_name/phone/address/logo_url/
-- avatar_url) keeps working; admin promotion already goes through
-- admin_update_profile() (SECURITY DEFINER), which bypasses column grants.
--
-- anon is intentionally NOT re-granted write access: RLS already blocks anon
-- writes (policies require auth.uid() = id), so the grant was dead weight.
--
-- Audit at migration time: only the legitimate owner held is_admin = true.

REVOKE INSERT, UPDATE ON public.profiles FROM anon;
REVOKE INSERT, UPDATE ON public.profiles FROM authenticated;

GRANT INSERT (id, full_name, avatar_url, phone, address, logo_url, company, company_id, email, specialization, created_at),
      UPDATE (id, full_name, avatar_url, phone, address, logo_url, company, company_id, email, specialization, created_at)
  ON public.profiles TO authenticated;
