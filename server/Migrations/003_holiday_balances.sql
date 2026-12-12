BEGIN;
LOCK TABLE public.schema_migrations IN EXCLUSIVE MODE;
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.schema_migrations WHERE version = 2)
       OR EXISTS (SELECT 1 FROM public.schema_migrations WHERE version = 3) THEN
        RAISE EXCEPTION 'Migration 003 requires version 002 and must not already be applied';
    END IF;
END $$;

CREATE TABLE public.holiday_accounts (
    id uuid PRIMARY KEY,
    employee_user_id uuid NOT NULL REFERENCES public.employee_profiles(user_id),
    account_type varchar(30) NOT NULL CHECK (account_type IN ('Weeks1To5', 'Week6')),
    earning_start date NOT NULL,
    earning_end date NOT NULL,
    usage_start date NOT NULL,
    usage_end date NOT NULL,
    rule_id uuid NOT NULL REFERENCES public.holiday_rules(id),
    UNIQUE (employee_user_id, account_type, earning_start),
    UNIQUE (id, employee_user_id, account_type),
    CHECK (earning_end >= earning_start AND usage_end >= usage_start)
);

CREATE TABLE public.holiday_ledger_entries (
    id uuid PRIMARY KEY,
    account_id uuid NOT NULL REFERENCES public.holiday_accounts(id),
    effective_date date NOT NULL,
    entry_type varchar(30) NOT NULL CHECK (entry_type IN ('Accrual', 'ScheduleAdjustment')),
    hours numeric(12,2) NOT NULL CHECK (hours <> 0),
    rule_id uuid NOT NULL REFERENCES public.holiday_rules(id),
    schedule_id uuid NOT NULL REFERENCES public.working_schedules(id),
    created_at_utc timestamptz NOT NULL DEFAULT now(),
    UNIQUE (account_id, effective_date, entry_type),
    CHECK (entry_type <> 'Accrual' OR hours > 0)
);

ALTER TABLE public.holiday_requests ADD CONSTRAINT uq_holiday_request_employee_account
    UNIQUE (id, employee_user_id, account_type);
CREATE TABLE public.holiday_request_allocations (
    id uuid PRIMARY KEY,
    request_id uuid NOT NULL,
    account_id uuid NOT NULL,
    employee_user_id uuid NOT NULL,
    account_type varchar(30) NOT NULL,
    holiday_date date NOT NULL,
    hours numeric(12,2) NOT NULL CHECK (hours > 0),
    schedule_id uuid NOT NULL REFERENCES public.working_schedules(id),
    rule_id uuid NOT NULL REFERENCES public.holiday_rules(id),
    FOREIGN KEY (request_id, employee_user_id, account_type)
        REFERENCES public.holiday_requests(id, employee_user_id, account_type),
    FOREIGN KEY (account_id, employee_user_id, account_type)
        REFERENCES public.holiday_accounts(id, employee_user_id, account_type),
    UNIQUE (request_id, account_id, holiday_date)
);
CREATE INDEX ix_holiday_allocations_account ON public.holiday_request_allocations(account_id, holiday_date);

ALTER TABLE public.holiday_accounts OWNER TO team;
ALTER TABLE public.holiday_ledger_entries OWNER TO team;
ALTER TABLE public.holiday_request_allocations OWNER TO team;
INSERT INTO public.schema_migrations (version) VALUES (3);
COMMIT;
