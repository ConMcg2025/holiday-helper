-- 004: Rename the legacy SystemOwner role to Admin.
ALTER TABLE dbo.app_users DROP CONSTRAINT app_users_role_check;

UPDATE dbo.app_users
SET role = 'Admin'
WHERE role = 'SystemOwner';

ALTER TABLE dbo.app_users
    ADD CONSTRAINT app_users_role_check
    CHECK (role IN ('Employee', 'Accountant', 'Admin'));
