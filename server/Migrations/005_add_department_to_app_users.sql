IF COL_LENGTH('dbo.app_users', 'department') IS NULL
    BEGIN
        ALTER TABLE dbo.app_users
            ADD department NVARCHAR(100) NULL;
    END;