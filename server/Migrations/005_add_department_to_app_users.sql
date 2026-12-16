-- 005: Add the optional department field used by the AppUser entity.
IF COL_LENGTH(N'dbo.app_users', N'department') IS NULL
BEGIN
    ALTER TABLE dbo.app_users
        ADD department NVARCHAR(100) NULL;
END;
