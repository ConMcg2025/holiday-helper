-- 001: Employee profiles and working schedules.
CREATE TABLE dbo.employee_profiles
(
    user_id UNIQUEIDENTIFIER NOT NULL CONSTRAINT PK_employee_profiles PRIMARY KEY,
    employment_start_date DATE NOT NULL,
    CONSTRAINT FK_employee_profiles_app_users
        FOREIGN KEY (user_id) REFERENCES dbo.app_users(id)
);

CREATE TABLE dbo.working_schedules
(
    id UNIQUEIDENTIFIER NOT NULL CONSTRAINT PK_working_schedules PRIMARY KEY,
    employee_user_id UNIQUEIDENTIFIER NOT NULL,
    effective_from DATE NOT NULL,
    created_at_utc DATETIME2(7) NOT NULL
        CONSTRAINT DF_working_schedules_created_at_utc DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_working_schedules_employee_profiles
        FOREIGN KEY (employee_user_id) REFERENCES dbo.employee_profiles(user_id),
    CONSTRAINT UQ_working_schedules_employee_effective_from
        UNIQUE (employee_user_id, effective_from)
);

CREATE TABLE dbo.working_schedule_days
(
    schedule_id UNIQUEIDENTIFIER NOT NULL,
    weekday INT NOT NULL,
    start_time TIME(7) NOT NULL,
    end_time TIME(7) NOT NULL,
    CONSTRAINT PK_working_schedule_days PRIMARY KEY (schedule_id, weekday),
    CONSTRAINT FK_working_schedule_days_working_schedules
        FOREIGN KEY (schedule_id) REFERENCES dbo.working_schedules(id),
    CONSTRAINT CK_working_schedule_days_weekday CHECK (weekday BETWEEN 1 AND 5),
    CONSTRAINT CK_working_schedule_days_time CHECK (end_time > start_time)
);
