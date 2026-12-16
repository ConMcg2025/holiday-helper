-- 000: Initial SQL Server schema.
-- This is the baseline migration for a genuinely empty database.
-- All timestamps are stored as UTC DATETIME2 values.
CREATE TABLE dbo.app_users
(
    id UNIQUEIDENTIFIER NOT NULL CONSTRAINT PK_app_users PRIMARY KEY,
    email VARCHAR(320) NOT NULL,
    full_name NVARCHAR(200) NOT NULL,
    password_hash NVARCHAR(MAX) NOT NULL,
    role VARCHAR(30) NOT NULL,
    created_at_utc DATETIME2(7) NOT NULL
        CONSTRAINT DF_app_users_created_at_utc DEFAULT SYSUTCDATETIME(),
    CONSTRAINT UQ_app_users_email UNIQUE (email),
    CONSTRAINT app_users_role_check
        CHECK (role IN ('Employee', 'Accountant', 'SystemOwner'))
);

CREATE TABLE dbo.holiday_requests
(
    id UNIQUEIDENTIFIER NOT NULL CONSTRAINT PK_holiday_requests PRIMARY KEY,
    employee_user_id UNIQUEIDENTIFIER NOT NULL,
    account_type VARCHAR(20) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    requested_hours DECIMAL(7,2) NOT NULL,
    status VARCHAR(20) NOT NULL
        CONSTRAINT DF_holiday_requests_status DEFAULT ('Pending'),
    decline_comment NVARCHAR(MAX) NULL,
    created_at_utc DATETIME2(7) NOT NULL
        CONSTRAINT DF_holiday_requests_created_at_utc DEFAULT SYSUTCDATETIME(),
    decided_by_user_id UNIQUEIDENTIFIER NULL,
    decided_at_utc DATETIME2(7) NULL,
    CONSTRAINT FK_holiday_requests_employee
        FOREIGN KEY (employee_user_id) REFERENCES dbo.app_users(id),
    CONSTRAINT FK_holiday_requests_decided_by
        FOREIGN KEY (decided_by_user_id) REFERENCES dbo.app_users(id),
    CONSTRAINT CK_holiday_requests_account_type
        CHECK (account_type IN ('Weeks1To5', 'Week6')),
    CONSTRAINT CK_holiday_requests_requested_hours
        CHECK (requested_hours > 0),
    CONSTRAINT CK_holiday_requests_status
        CHECK (status IN ('Pending', 'Approved', 'Declined')),
    CONSTRAINT ck_holiday_request_dates
        CHECK (end_date >= start_date),
    CONSTRAINT ck_holiday_request_decision_fields
        CHECK (
            (status = 'Pending' AND decided_by_user_id IS NULL AND decided_at_utc IS NULL)
            OR
            (status IN ('Approved', 'Declined')
                AND decided_by_user_id IS NOT NULL AND decided_at_utc IS NOT NULL)
        )
);

CREATE INDEX ix_holiday_requests_status_created
    ON dbo.holiday_requests(status, created_at_utc DESC);

CREATE INDEX ix_holiday_requests_employee
    ON dbo.holiday_requests(employee_user_id, created_at_utc DESC);

CREATE TABLE dbo.schema_migrations
(
    version INT NOT NULL CONSTRAINT PK_schema_migrations PRIMARY KEY,
    applied_at_utc DATETIME2(7) NOT NULL
        CONSTRAINT DF_schema_migrations_applied_at_utc DEFAULT SYSUTCDATETIME()
);
