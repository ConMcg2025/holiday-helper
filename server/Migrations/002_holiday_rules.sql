-- 002: Holiday rules and non-working days.
CREATE TABLE dbo.holiday_rules
(
    id UNIQUEIDENTIFIER NOT NULL CONSTRAINT PK_holiday_rules PRIMARY KEY,
    effective_from DATE NOT NULL CONSTRAINT UQ_holiday_rules_effective_from UNIQUE,
    weeks_1_to_5_days_per_month NUMERIC(8,4) NOT NULL,
    week_6_hours_per_month NUMERIC(8,4) NOT NULL,
    full_time_weekly_hours NUMERIC(6,2) NOT NULL,
    week_6_enabled BIT NOT NULL,
    weeks_1_to_5_earning_start_month INT NOT NULL,
    weeks_1_to_5_usage_months INT NOT NULL,
    week_6_earning_start_month INT NOT NULL,
    week_6_usage_offset_months INT NOT NULL,
    week_6_usage_months INT NOT NULL,
    main_holiday_working_days INT NOT NULL,
    main_holiday_start_month INT NOT NULL,
    main_holiday_end_month INT NOT NULL,
    main_holiday_notice_months INT NOT NULL,
    other_holiday_notice_months INT NOT NULL,
    weeks_1_to_5_max_debt_weeks NUMERIC(5,2) NOT NULL,
    created_at_utc DATETIME2(7) NOT NULL
        CONSTRAINT DF_holiday_rules_created_at_utc DEFAULT SYSUTCDATETIME(),
    CONSTRAINT CK_holiday_rules_weeks_1_to_5_days CHECK (weeks_1_to_5_days_per_month > 0),
    CONSTRAINT CK_holiday_rules_week_6_hours CHECK (week_6_hours_per_month >= 0),
    CONSTRAINT CK_holiday_rules_full_time_hours CHECK (full_time_weekly_hours > 0),
    CONSTRAINT CK_holiday_rules_weeks_1_to_5_start CHECK (weeks_1_to_5_earning_start_month BETWEEN 1 AND 12),
    CONSTRAINT CK_holiday_rules_weeks_1_to_5_usage CHECK (weeks_1_to_5_usage_months >= 12),
    CONSTRAINT CK_holiday_rules_week_6_start CHECK (week_6_earning_start_month BETWEEN 1 AND 12),
    CONSTRAINT CK_holiday_rules_week_6_offset CHECK (week_6_usage_offset_months >= 12),
    CONSTRAINT CK_holiday_rules_week_6_usage CHECK (week_6_usage_months > 0),
    CONSTRAINT CK_holiday_rules_main_days CHECK (main_holiday_working_days > 0),
    CONSTRAINT CK_holiday_rules_main_start CHECK (main_holiday_start_month BETWEEN 1 AND 12),
    CONSTRAINT CK_holiday_rules_main_end CHECK (main_holiday_end_month BETWEEN 1 AND 12),
    CONSTRAINT CK_holiday_rules_main_notice CHECK (main_holiday_notice_months >= 0),
    CONSTRAINT CK_holiday_rules_other_notice CHECK (other_holiday_notice_months >= 0),
    CONSTRAINT CK_holiday_rules_max_debt CHECK (weeks_1_to_5_max_debt_weeks >= 0)
);

CREATE TABLE dbo.non_working_days
(
    id UNIQUEIDENTIFIER NOT NULL CONSTRAINT PK_non_working_days PRIMARY KEY,
    calendar_date DATE NOT NULL,
    effective_from DATE NOT NULL,
    name NVARCHAR(200) NOT NULL,
    kind VARCHAR(30) NOT NULL,
    is_non_working BIT NOT NULL
        CONSTRAINT DF_non_working_days_is_non_working DEFAULT (1),
    created_at_utc DATETIME2(7) NOT NULL
        CONSTRAINT DF_non_working_days_created_at_utc DEFAULT SYSUTCDATETIME(),
    CONSTRAINT UQ_non_working_days_calendar_effective UNIQUE (calendar_date, effective_from),
    CONSTRAINT CK_non_working_days_name CHECK (LEN(LTRIM(RTRIM(name))) > 0),
    CONSTRAINT CK_non_working_days_kind CHECK (kind IN ('PublicHoliday', 'CompanyDayOff'))
);

INSERT INTO dbo.holiday_rules
(
    id, effective_from, weeks_1_to_5_days_per_month, week_6_hours_per_month,
    full_time_weekly_hours, week_6_enabled,
    weeks_1_to_5_earning_start_month, weeks_1_to_5_usage_months,
    week_6_earning_start_month, week_6_usage_offset_months, week_6_usage_months,
    main_holiday_working_days, main_holiday_start_month, main_holiday_end_month,
    main_holiday_notice_months, other_holiday_notice_months, weeks_1_to_5_max_debt_weeks
)
VALUES
(
    NEWID(), CONVERT(date, '20260101', 112), 2.08, 3.083, 37, 1,
    9, 16, 1, 16, 12, 15, 5, 9, 3, 1, 1
);
