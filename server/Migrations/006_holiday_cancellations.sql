SET XACT_ABORT ON;
BEGIN TRANSACTION;
IF OBJECT_ID('dbo.holiday_cancellations', 'U') IS NULL
BEGIN
    ALTER TABLE dbo.holiday_requests
    DROP CONSTRAINT IF EXISTS CK_holiday_requests_status;
    ALTER TABLE dbo.holiday_requests
    DROP CONSTRAINT IF EXISTS ck_holiday_request_decision_fields;
    ALTER TABLE dbo.holiday_requests ADD CONSTRAINT CK_holiday_requests_status CHECK (status IN ('Pending','Approved','Declined','Cancelled'));
    ALTER TABLE dbo.holiday_requests ADD CONSTRAINT ck_holiday_request_decision_fields CHECK (
        (status = 'Pending' AND decided_by_user_id IS NULL AND decided_at_utc IS NULL) OR
        (status IN ('Approved','Declined','Cancelled') AND decided_by_user_id IS NOT NULL AND decided_at_utc IS NOT NULL));
    CREATE TABLE dbo.holiday_cancellations (
        id UNIQUEIDENTIFIER NOT NULL PRIMARY KEY,
        request_id UNIQUEIDENTIFIER NOT NULL REFERENCES dbo.holiday_requests(id),
        reason NVARCHAR(1000) NOT NULL,
        status VARCHAR(20) NOT NULL CHECK (status IN ('Pending','Approved','Declined')),
        created_at_utc DATETIME2 NOT NULL,
        decided_at_utc DATETIME2 NULL,
        decided_by_user_id UNIQUEIDENTIFIER NULL REFERENCES dbo.app_users(id),
        decision_comment NVARCHAR(1000) NULL
    );
    CREATE UNIQUE INDEX UX_holiday_cancellations_pending ON dbo.holiday_cancellations(request_id) WHERE status = 'Pending';
END;
COMMIT;