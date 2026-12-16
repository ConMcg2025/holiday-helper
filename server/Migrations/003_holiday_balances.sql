-- 003: Holiday accounts, ledger entries and request allocations.
CREATE TABLE dbo.holiday_accounts
(
    id UNIQUEIDENTIFIER NOT NULL CONSTRAINT PK_holiday_accounts PRIMARY KEY,
    employee_user_id UNIQUEIDENTIFIER NOT NULL,
    account_type VARCHAR(20) NOT NULL,
    earning_start DATE NOT NULL,
    earning_end DATE NOT NULL,
    usage_start DATE NOT NULL,
    usage_end DATE NOT NULL,
    rule_id UNIQUEIDENTIFIER NOT NULL,
    CONSTRAINT FK_holiday_accounts_employee_profiles
        FOREIGN KEY (employee_user_id) REFERENCES dbo.employee_profiles(user_id),
    CONSTRAINT FK_holiday_accounts_holiday_rules
        FOREIGN KEY (rule_id) REFERENCES dbo.holiday_rules(id),
    CONSTRAINT UQ_holiday_accounts_employee_account_earning
        UNIQUE (employee_user_id, account_type, earning_start),
    CONSTRAINT UQ_holiday_accounts_id_employee_account
        UNIQUE (id, employee_user_id, account_type),
    CONSTRAINT CK_holiday_accounts_account_type
        CHECK (account_type IN ('Weeks1To5', 'Week6')),
    CONSTRAINT CK_holiday_accounts_dates
        CHECK (earning_end >= earning_start AND usage_end >= usage_start)
);

CREATE TABLE dbo.holiday_ledger_entries
(
    id UNIQUEIDENTIFIER NOT NULL CONSTRAINT PK_holiday_ledger_entries PRIMARY KEY,
    account_id UNIQUEIDENTIFIER NOT NULL,
    effective_date DATE NOT NULL,
    entry_type VARCHAR(30) NOT NULL,
    hours NUMERIC(12,2) NOT NULL,
    rule_id UNIQUEIDENTIFIER NOT NULL,
    schedule_id UNIQUEIDENTIFIER NOT NULL,
    created_at_utc DATETIME2(7) NOT NULL
        CONSTRAINT DF_holiday_ledger_entries_created_at_utc DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_holiday_ledger_entries_account
        FOREIGN KEY (account_id) REFERENCES dbo.holiday_accounts(id),
    CONSTRAINT FK_holiday_ledger_entries_rule
        FOREIGN KEY (rule_id) REFERENCES dbo.holiday_rules(id),
    CONSTRAINT FK_holiday_ledger_entries_schedule
        FOREIGN KEY (schedule_id) REFERENCES dbo.working_schedules(id),
    CONSTRAINT UQ_holiday_ledger_entries_account_date_type
        UNIQUE (account_id, effective_date, entry_type),
    CONSTRAINT CK_holiday_ledger_entries_type
        CHECK (entry_type IN ('Accrual', 'ScheduleAdjustment')),
    CONSTRAINT CK_holiday_ledger_entries_hours CHECK (hours <> 0),
    CONSTRAINT CK_holiday_ledger_entries_accrual CHECK (entry_type <> 'Accrual' OR hours > 0)
);

ALTER TABLE dbo.holiday_requests
    ADD CONSTRAINT uq_holiday_request_employee_account
    UNIQUE (id, employee_user_id, account_type);

CREATE TABLE dbo.holiday_request_allocations
(
    id UNIQUEIDENTIFIER NOT NULL CONSTRAINT PK_holiday_request_allocations PRIMARY KEY,
    request_id UNIQUEIDENTIFIER NOT NULL,
    account_id UNIQUEIDENTIFIER NOT NULL,
    employee_user_id UNIQUEIDENTIFIER NOT NULL,
    account_type VARCHAR(20) NOT NULL,
    holiday_date DATE NOT NULL,
    hours NUMERIC(12,2) NOT NULL,
    schedule_id UNIQUEIDENTIFIER NOT NULL,
    rule_id UNIQUEIDENTIFIER NOT NULL,
    CONSTRAINT FK_holiday_request_allocations_schedule
        FOREIGN KEY (schedule_id) REFERENCES dbo.working_schedules(id),
    CONSTRAINT FK_holiday_request_allocations_rule
        FOREIGN KEY (rule_id) REFERENCES dbo.holiday_rules(id),
    CONSTRAINT FK_holiday_request_allocations_request
        FOREIGN KEY (request_id, employee_user_id, account_type)
        REFERENCES dbo.holiday_requests(id, employee_user_id, account_type),
    CONSTRAINT FK_holiday_request_allocations_account
        FOREIGN KEY (account_id, employee_user_id, account_type)
        REFERENCES dbo.holiday_accounts(id, employee_user_id, account_type),
    CONSTRAINT UQ_holiday_request_allocations_request_account_date
        UNIQUE (request_id, account_id, holiday_date),
    CONSTRAINT CK_holiday_request_allocations_hours CHECK (hours > 0)
);

CREATE INDEX ix_holiday_allocations_account
    ON dbo.holiday_request_allocations(account_id, holiday_date);
