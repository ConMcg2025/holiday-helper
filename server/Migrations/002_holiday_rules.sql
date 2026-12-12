BEGIN;
LOCK TABLE public.schema_migrations IN EXCLUSIVE MODE;
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.schema_migrations WHERE version = 1)
       OR EXISTS (SELECT 1 FROM public.schema_migrations WHERE version = 2) THEN
        RAISE EXCEPTION 'Migration 002 requires version 001 and must not already be applied';
    END IF;
END $$;

CREATE TABLE public.holiday_rules (
    id uuid PRIMARY KEY,
    effective_from date NOT NULL UNIQUE,
    weeks_1_to_5_days_per_month numeric(8,4) NOT NULL CHECK (weeks_1_to_5_days_per_month > 0),
    week_6_hours_per_month numeric(8,4) NOT NULL CHECK (week_6_hours_per_month >= 0),
    full_time_weekly_hours numeric(6,2) NOT NULL CHECK (full_time_weekly_hours > 0),
    week_6_enabled boolean NOT NULL,
    weeks_1_to_5_earning_start_month integer NOT NULL CHECK (weeks_1_to_5_earning_start_month BETWEEN 1 AND 12),
    weeks_1_to_5_usage_months integer NOT NULL CHECK (weeks_1_to_5_usage_months >= 12),
    week_6_earning_start_month integer NOT NULL CHECK (week_6_earning_start_month BETWEEN 1 AND 12),
    week_6_usage_offset_months integer NOT NULL CHECK (week_6_usage_offset_months >= 12),
    week_6_usage_months integer NOT NULL CHECK (week_6_usage_months > 0),
    main_holiday_working_days integer NOT NULL CHECK (main_holiday_working_days > 0),
    main_holiday_start_month integer NOT NULL CHECK (main_holiday_start_month BETWEEN 1 AND 12),
    main_holiday_end_month integer NOT NULL CHECK (main_holiday_end_month BETWEEN 1 AND 12),
    main_holiday_notice_months integer NOT NULL CHECK (main_holiday_notice_months >= 0),
    other_holiday_notice_months integer NOT NULL CHECK (other_holiday_notice_months >= 0),
    weeks_1_to_5_max_debt_weeks numeric(5,2) NOT NULL CHECK (weeks_1_to_5_max_debt_weeks >= 0),
    created_at_utc timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.non_working_days (
    id uuid PRIMARY KEY,
    calendar_date date NOT NULL,
    effective_from date NOT NULL,
    name varchar(200) NOT NULL CHECK (length(trim(name)) > 0),
    kind varchar(30) NOT NULL CHECK (kind IN ('PublicHoliday', 'CompanyDayOff')),
    is_non_working boolean NOT NULL DEFAULT true,
    created_at_utc timestamptz NOT NULL DEFAULT now(),
    UNIQUE (calendar_date, effective_from)
);

INSERT INTO public.holiday_rules (
    id, effective_from, weeks_1_to_5_days_per_month, week_6_hours_per_month,
    full_time_weekly_hours, week_6_enabled,
    weeks_1_to_5_earning_start_month, weeks_1_to_5_usage_months,
    week_6_earning_start_month, week_6_usage_offset_months, week_6_usage_months,
    main_holiday_working_days, main_holiday_start_month, main_holiday_end_month,
    main_holiday_notice_months, other_holiday_notice_months, weeks_1_to_5_max_debt_weeks
) VALUES (gen_random_uuid(), DATE '2026-01-01', 2.08, 3.083, 37, true,
          9, 16, 1, 16, 12, 15, 5, 9, 3, 1, 1);

ALTER TABLE public.holiday_rules OWNER TO team;
ALTER TABLE public.non_working_days OWNER TO team;
INSERT INTO public.schema_migrations (version) VALUES (2);
COMMIT;
