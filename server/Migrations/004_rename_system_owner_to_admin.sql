BEGIN;
LOCK TABLE public.schema_migrations IN EXCLUSIVE MODE;
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.schema_migrations WHERE version = 3)
       OR EXISTS (SELECT 1 FROM public.schema_migrations WHERE version >= 4) THEN
        RAISE EXCEPTION 'Migration 004 requires version 003 and must not already be applied';
    END IF;
END $$;
LOCK TABLE public.app_users IN ACCESS EXCLUSIVE MODE;
ALTER TABLE public.app_users DROP CONSTRAINT app_users_role_check;
UPDATE public.app_users SET role = 'Admin' WHERE role = 'SystemOwner';
ALTER TABLE public.app_users ADD CONSTRAINT app_users_role_check
    CHECK (role IN ('Employee', 'Accountant', 'Admin'));
INSERT INTO public.schema_migrations (version) VALUES (4);
COMMIT;
