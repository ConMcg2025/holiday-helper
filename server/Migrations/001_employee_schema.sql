BEGIN;

CREATE TABLE public.schema_migrations (
    version integer PRIMARY KEY,
    applied_at_utc timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.employee_profiles (
    user_id uuid PRIMARY KEY REFERENCES public.app_users(id),
    employment_start_date date NOT NULL
);

CREATE TABLE public.working_schedules (
    id uuid PRIMARY KEY,
    employee_user_id uuid NOT NULL REFERENCES public.employee_profiles(user_id),
    effective_from date NOT NULL,
    created_at_utc timestamptz NOT NULL DEFAULT now(),
    UNIQUE (employee_user_id, effective_from)
);

CREATE TABLE public.working_schedule_days (
    schedule_id uuid NOT NULL REFERENCES public.working_schedules(id),
    weekday integer NOT NULL CHECK (weekday BETWEEN 1 AND 5),
    start_time time NOT NULL,
    end_time time NOT NULL,
    PRIMARY KEY (schedule_id, weekday),
    CHECK (end_time > start_time)
);

ALTER TABLE public.schema_migrations OWNER TO team;
ALTER TABLE public.employee_profiles OWNER TO team;
ALTER TABLE public.working_schedules OWNER TO team;
ALTER TABLE public.working_schedule_days OWNER TO team;

INSERT INTO public.schema_migrations (version) VALUES (1);
COMMIT;
