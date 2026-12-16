SET XACT_ABORT ON;
BEGIN TRANSACTION;
IF OBJECT_ID('dbo.holiday_transfers', 'U') IS NULL
BEGIN
 CREATE TABLE dbo.holiday_transfers (
 id UNIQUEIDENTIFIER NOT NULL PRIMARY KEY,
 employee_user_id UNIQUEIDENTIFIER NOT NULL REFERENCES dbo.employee_profiles(user_id),
 source_account_id UNIQUEIDENTIFIER NOT NULL REFERENCES dbo.holiday_accounts(id),
 target_account_id UNIQUEIDENTIFIER NOT NULL REFERENCES dbo.holiday_accounts(id),
 hours DECIMAL(12,2) NOT NULL CHECK (hours > 0),
 schedule_id UNIQUEIDENTIFIER NOT NULL REFERENCES dbo.working_schedules(id),
 agreement NVARCHAR(2000) NOT NULL,
 status VARCHAR(20) NOT NULL CHECK (status IN ('Pending','Approved','Declined')),
 created_at_utc DATETIME2 NOT NULL,
 decided_at_utc DATETIME2 NULL,
 decided_by_user_id UNIQUEIDENTIFIER NULL REFERENCES dbo.app_users(id),
 decision_comment NVARCHAR(1000) NULL,
 CHECK (source_account_id <> target_account_id),
 CHECK ((status = 'Pending' AND decided_at_utc IS NULL AND decided_by_user_id IS NULL) OR
 (status IN ('Approved','Declined') AND decided_at_utc IS NOT NULL AND decided_by_user_id IS NOT NULL))
 );
 CREATE UNIQUE INDEX UX_holiday_transfers_pending ON dbo.holiday_transfers(source_account_id) WHERE status = 'Pending';
 CREATE UNIQUE INDEX UX_holiday_transfers_approved ON dbo.holiday_transfers(source_account_id) WHERE status = 'Approved';
 CREATE INDEX IX_holiday_transfers_employee ON dbo.holiday_transfers(employee_user_id);
END;
COMMIT;
