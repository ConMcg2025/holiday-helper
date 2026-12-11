import { useMemo, useState } from "react";
import type { FormEvent } from "react";

type Weekday =
    | "Monday"
    | "Tuesday"
    | "Wednesday"
    | "Thursday"
    | "Friday";

type DayHours = {
    from: string;
    to: string;
};

type Employee = {
    name: string;
    email: string;
    department: string;
};

type Schedule = {
    id: number;
    employee: string;
    email: string;
    department: string;
    effectiveFrom: string;
    days: Record<Weekday, DayHours>;
};

const weekdays: Weekday[] = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
];

const emptyDays: Record<Weekday, DayHours> = {
    Monday: { from: "", to: "" },
    Tuesday: { from: "", to: "" },
    Wednesday: { from: "", to: "" },
    Thursday: { from: "", to: "" },
    Friday: { from: "", to: "" },
};


const employees: Employee[] = [
    {
        name: "Harry Potter",
        email: "harry.potter@businessesbjerg.com",
        department: "Fælles",
    },
    {
        name: "Dolly Parton",
        email: "dolly.parton@businessesbjerg.com",
        department: "Fælles",
    },
    {
        name: "50 Cent",
        email: "fifty.cent@businessesbjerg.com",
        department: "Communications",
    },
    {
        name: "Mads Mikkelsen",
        email: "mads.mikkelsen@businessesbjerg.com",
        department: "Business",
    },
];

const departments = [
    ...new Set(employees.map(employee => employee.department)),
].sort();

const initialSchedules: Schedule[] = [
    {
        id: 1,
        employee: "Harry Potter",
        email: "harry.potter@businessesbjerg.com",
        department: "Fælles",
        effectiveFrom: "2026-01-01",
        days: {
            Monday: { from: "08:00", to: "15:30" },
            Tuesday: { from: "08:00", to: "15:30" },
            Wednesday: { from: "08:00", to: "15:30" },
            Thursday: { from: "08:00", to: "15:30" },
            Friday: { from: "08:00", to: "15:00" },
        },
    },
    {
        id: 2,
        employee: "Dolly Parton",
        email: "dolly.parton@businessesbjerg.com",
        department: "Fælles",
        effectiveFrom: "2026-01-01",
        days: {
            Monday: { from: "08:00", to: "14:00" },
            Tuesday: { from: "08:00", to: "14:00" },
            Wednesday: { from: "08:00", to: "14:00" },
            Thursday: { from: "08:00", to: "14:00" },
            Friday: { from: "08:00", to: "14:00" },
        },
    },
];

function timeToMinutes(time: string): number {
    const [hours = "0", minutes = "0"] = time.split(":");
    return Number(hours) * 60 + Number(minutes);
}

function getWeeklyHours(
    days: Record<Weekday, DayHours>
): number {
    const totalMinutes = weekdays.reduce((total, day) => {
        const { from, to } = days[day];

        if (!from || !to) return total;

        const difference =
            timeToMinutes(to) - timeToMinutes(from);

        return total + Math.max(0, difference);
    }, 0);

    return totalMinutes / 60;
}

function formatSchedule(
    days: Record<Weekday, DayHours>
): string {
    return (
        weekdays
            .filter(day => days[day].from && days[day].to)
            .map(
                day =>
                    `${day.slice(0, 3)} ${days[day].from}–${days[day].to}`
            )
            .join(" · ") || "No working hours entered"
    );
}

function AdminSchedules() {
    const [schedules, setSchedules] =
        useState<Schedule[]>(initialSchedules);

    // Filters and selections for the new schedule form
    const [selectedDepartment, setSelectedDepartment] =
        useState("");

    const [selectedEmail, setSelectedEmail] = useState(
        employees[0]?.email ?? ""
    );

    // Filters for the schedule history
    const [historyDepartment, setHistoryDepartment] =
        useState("");

    const [historyEmployee, setHistoryEmployee] = useState("");

    const [historySearch, setHistorySearch] = useState("");

    const [effectiveFrom, setEffectiveFrom] = useState("");
    const [days, setDays] = useState<Record<Weekday, DayHours>>(emptyDays);
    const [allFrom, setAllFrom] = useState("");
    const [allTo, setAllTo] = useState("");

    const [showForm, setShowForm] = useState(false);
    const [error, setError] = useState("");

    const weeklyHours = useMemo(
        () => getWeeklyHours(days),
        [days]
    );

    // Employees available in the new schedule form
    const filteredEmployees = useMemo(() => {
        if (!selectedDepartment) {
            return employees;
        }

        return employees.filter(
            employee =>
                employee.department === selectedDepartment
        );
    }, [selectedDepartment]);

    const filteredSchedules = useMemo(() => {
        return schedules.filter(schedule => {
            const matchesDepartment =
                !historyDepartment ||
                schedule.department === historyDepartment;

            const search = historySearch.trim().toLowerCase();

            const matchesSearch =
                !search ||
                schedule.employee.toLowerCase().includes(search) ||
                schedule.email.toLowerCase().includes(search);

            return matchesDepartment && matchesSearch;
        });
    }, [schedules, historyDepartment, historySearch]);
    function handleDepartmentChange(department: string) {
        setSelectedDepartment(department);

        const matchingEmployees = department
            ? employees.filter(
                employee => employee.department === department
            )
            : employees;

        // Keep the current employee if they are still in the list
        // Otherwise, select the first employee in the new list.
        const currentEmployeeStillAvailable =
            matchingEmployees.some(
                employee => employee.email === selectedEmail
            );

        if (!currentEmployeeStillAvailable) {
            setSelectedEmail(
                matchingEmployees[0]?.email ?? ""
            );
        }
    }

    function handleHistoryDepartmentChange(department: string) {
        setHistoryDepartment(department);

        // Clear the employee filter if that employee
        // does not belong to the newly selected department.
        if (historyEmployee) {
            const employeeStillMatches = employees.some(
                employee =>
                    employee.email === historyEmployee &&
                    (!department ||
                        employee.department === department)
            );

            if (!employeeStillMatches) {
                setHistoryEmployee("");
            }
        }
    }

    function updateDay(
        day: Weekday,
        field: "from" | "to",
        value: string
    ) {
        setDays(current => ({
            ...current,
            [day]: {
                ...current[day],
                [field]: value,
            },
        }));
    }

    function resetScheduleForm() {
        setDays(emptyDays);
        setAllFrom("");
        setAllTo("");
        setEffectiveFrom("");
        setSelectedDepartment("");
        setSelectedEmail(employees[0]?.email ?? "");
        setError("");
        setShowForm(false);
    }

    function applyToAllWeekdays() {
        if (!allFrom || !allTo) {
            setError("Please enter both a start and end time");
            return;
        }

        if (timeToMinutes(allTo) <= timeToMinutes(allFrom)) {
            setError("The end time must be after the start time");
            return;
        }

        const updatedDays = { ...days };

        weekdays.forEach(day => {
            updatedDays[day] = {
                from: allFrom,
                to: allTo
            };
        });

        setDays(updatedDays);
        setError("");
    }

    function addSchedule(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        const employee = employees.find(
            item => item.email === selectedEmail
        );

        if (!employee) {
            setError("Please select an employee.");
            return;
        }

        if (Object.values(days).every(
            day => !day.from && !day.to
        )) {
            setError("Enter at least one working day.");
            return;
        }

        for (const day of weekdays) {
            const { from, to } = days[day];

            if ((from && !to) || (!from && to)) {
                setError(`Please enter both times for ${day}.`);
                return;
            }

            if (
                from &&
                to &&
                timeToMinutes(to) <= timeToMinutes(from)
            ) {
                setError(
                    `The end time must be after the start time on ${day}.`
                );
                return;
            }
        }

        if (!effectiveFrom) {
            setError("Please choose an effective date.");
            return;
        }

        const hasLaterSchedule = schedules.some(
            schedule =>
                schedule.email === selectedEmail &&
                schedule.effectiveFrom >= effectiveFrom
        );

        if (hasLaterSchedule) {
            setError(
                "There is already a schedule for this employee on or after that date."
            );
            return;
        }

        setSchedules(current => [
            ...current,
            {
                id: Date.now(),
                employee: employee.name,
                email: employee.email,
                department: employee.department,
                effectiveFrom,
                days,
            },
        ]);

        resetScheduleForm();
    }

    return (
        <div className="accountant-page">
            <div className="accountant-page-heading">
                <div>
                    <p className="eyebrow">WORKING HOURS</p>
                    <h2>Employee schedules</h2>
                    <p className="muted-text">
                        View schedule history and make changes with an effective date
                    </p>
                </div>

                <button
                    className="admin-primary-button"
                    onClick={() => {
                        if (showForm) {
                            resetScheduleForm();
                        } else {
                            setShowForm(true);
                        }
                    }}
                >
                    {showForm ? "Close form" : "+ Add schedule"}
                </button>
            </div>

            {showForm && (
                <section className="accountant-panel">
                    <div className="accountant-panel-heading">
                        <div>
                            <p className="eyebrow">NEW SCHEDULE PERIOD</p>
                            <h3>Change working hours</h3>
                        </div>
                    </div>

                    <form className="admin-form" onSubmit={addSchedule}>
                        {/* Optional department filter */}
                        <label>
                            Department
                            <select
                                value={selectedDepartment}
                                onChange={event =>
                                    handleDepartmentChange(event.target.value)
                                }
                            >
                                <option value="">All departments</option>

                                {departments.map(department => (
                                    <option
                                        key={department}
                                        value={department}
                                    >
                                        {department}
                                    </option>
                                ))}
                            </select>
                        </label>

                        {/* Employee dropdown shows department too */}
                        <label>
                            Employee
                            <select
                                value={selectedEmail}
                                onChange={event =>
                                    setSelectedEmail(event.target.value)
                                }
                                required
                            >
                                {filteredEmployees.map(employee => (
                                    <option
                                        key={employee.email}
                                        value={employee.email}
                                    >
                                        {employee.name} — {employee.department}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <label>
                            Effective from
                            <input
                                type="date"
                                value={effectiveFrom}
                                onChange={event =>
                                    setEffectiveFrom(event.target.value)
                                }
                                required
                            />
                        </label>

                        <div className="schedule-all-days">
                            <div>
                                <strong>Same hours every weekday?</strong>
                                <p className="muted-text">
                                    Enter the times once and apply them to Monday–Friday.
                                </p>
                            </div>

                            <div className="schedule-all-days-inputs">
                                <label>
                                    From
                                    <input
                                        type="time"
                                        value={allFrom}
                                        onChange={event => setAllFrom(event.target.value)}
                                    />
                                </label>

                                <label>
                                    To
                                    <input
                                        type="time"
                                        value={allTo}
                                        onChange={event => setAllTo(event.target.value)}
                                    />
                                </label>

                                <button
                                    type="button"
                                    className="admin-secondary-button"
                                    onClick={applyToAllWeekdays}
                                >
                                    Apply to all weekdays
                                </button>
                            </div>
                        </div>
                        
                        <div className="schedule-input-grid">
                            {weekdays.map(day => (
                                <div
                                    className="schedule-day-row"
                                    key={day}
                                >
                                    <strong>{day}</strong>

                                    <label>
                                        From
                                        <input
                                            type="time"
                                            value={days[day].from}
                                            onChange={event =>
                                                updateDay(
                                                    day,
                                                    "from",
                                                    event.target.value
                                                )
                                            }
                                        />
                                    </label>

                                    <label>
                                        To
                                        <input
                                            type="time"
                                            value={days[day].to}
                                            onChange={event =>
                                                updateDay(
                                                    day,
                                                    "to",
                                                    event.target.value
                                                )
                                            }
                                        />
                                    </label>
                                </div>
                            ))}
                        </div>

                        <p className="schedule-total">
                            Weekly hours:{" "}
                            <strong>
                                {weeklyHours.toFixed(2)} h
                            </strong>
                        </p>

                        <p className="muted-text">
                            The calculation currently uses the full time
                            between the start and end times. Breaks are NOT
                            part of this calculation, as we have no
                            information about break handling.
                        </p>

                        {error && (
                            <p className="admin-error">{error}</p>
                        )}

                        <div className="admin-form-actions">
                            <button
                                type="submit"
                                className="admin-primary-button"
                            >
                                Save schedule period
                            </button>

                            <button
                                type="button"
                                className="admin-secondary-button"
                                onClick={() => {
                                    setShowForm(false);
                                    setError("");
                                    resetScheduleForm();
                                }}
                            >
                                Cancel
                            </button>
                        </div>
                    </form>
                </section>
            )}

            <section className="accountant-panel">
                <div className="accountant-panel-heading">
                    <div>
                        <p className="eyebrow">SCHEDULE HISTORY</p>
                        <h3>All registered schedule periods</h3>
                    </div>
                </div>

                {/* Schedule history filters */}
                <div className="admin-form schedule-history-filters">
                    <label>
                        Filter by department
                        <select
                            value={historyDepartment}
                            onChange={event =>
                                setHistoryDepartment(event.target.value)
                            }
                        >
                            <option value="">All departments</option>

                            {departments.map(department => (
                                <option key={department} value={department}>
                                    {department}
                                </option>
                            ))}
                        </select>
                    </label>

                    <label>
                        Search employee
                        <input
                            type="search"
                            placeholder="Search name or email"
                            value={historySearch}
                            onChange={event => setHistorySearch(event.target.value)}
                        />
                    </label>

                    <button
                        type="button"
                        className="admin-secondary-button"
                        onClick={() => {
                            setHistoryDepartment("");
                            setHistorySearch("");
                        }}
                    >
                        Clear filters
                    </button>
                </div>

                <div className="table-scroll">
                    <table className="accountant-table">
                        <thead>
                        <tr>
                            <th>Employee</th>
                            <th>Department</th>
                            <th>Effective from</th>
                            <th>Working days and hours</th>
                            <th>Weekly hours</th>
                        </tr>
                        </thead>

                        <tbody>
                        {filteredSchedules.length > 0 ? (
                            [...filteredSchedules]
                                .sort(
                                    (a, b) =>
                                        a.employee.localeCompare(b.employee) ||
                                        a.effectiveFrom.localeCompare(
                                            b.effectiveFrom
                                        )
                                )
                                .map(schedule => (
                                    <tr key={schedule.id}>
                                        <td>
                                            <strong>
                                                {schedule.employee}
                                            </strong>
                                            <small>
                                                {schedule.email}
                                            </small>
                                        </td>

                                        <td>{schedule.department}</td>

                                        <td>{schedule.effectiveFrom}</td>

                                        <td>
                                            {formatSchedule(schedule.days)}
                                        </td>

                                        <td>
                                            <strong>
                                                {getWeeklyHours(
                                                    schedule.days
                                                ).toFixed(2)} h
                                            </strong>
                                        </td>
                                    </tr>
                                ))
                        ) : (
                            <tr>
                                <td colSpan={5}>
                                    No schedule periods match these filters
                                </td>
                            </tr>
                        )}
                        </tbody>
                    </table>
                </div>
            </section>
        </div>
    );
}

export default AdminSchedules;

