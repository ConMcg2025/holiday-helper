import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { apiRequest } from "../../api";

type Employee = {
    id: string;
    email: string;
    fullName: string;
    department: string | null;
    role: "Employee" | "Accountant";
    employmentStartDate: string;
};

type WorkingDay = {
    weekday: number;
    startTime: string;
    endTime: string;
};

type ScheduleResponse = {
    id: string;
    effectiveFrom: string;
    workingDays: WorkingDay[];
    weeklyHours: number;
};

type Schedule = {
    id: string;
    employeeId: string;
    employee: string;
    email: string;
    department: string;
    effectiveFrom: string;
    days: WorkingDay[];
    weeklyHours: number;
};

const weekdays = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
];

const emptyDays = [
    { from: "", to: "" },
    { from: "", to: "" },
    { from: "", to: "" },
    { from: "", to: "" },
    { from: "", to: "" },
];

function getErrorMessage(data: any): string {
    return data?.message || data?.title || "Something went wrong:(";
}

async function readError(response: Response): Promise<string> {
    const data = await response.json().catch(() => null);
    return getErrorMessage(data);
}

function formatTime(time: string): string {
    return time.slice(0, 5);
}

function formatSchedule(days: WorkingDay[]): string {
    if (!days.length) {
        return "No working hours entered";
    }

    return [...days]
        .sort((a, b) => a.weekday - b.weekday)
        .map(day => {
            const weekday = weekdays[day.weekday - 1];

            return `${weekday?.slice(0, 3)} ${formatTime(day.startTime)}–${formatTime(day.endTime)}`;
        })
        .join(" · ");
}

function timeToMinutes(time: string): number {
    const [hours = "0", minutes = "0"] = time.split(":");

    return Number(hours) * 60 + Number(minutes);
}

function AdminSchedules() {
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [schedules, setSchedules] = useState<Schedule[]>([]);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [showForm, setShowForm] = useState(false);

    const [selectedDepartment, setSelectedDepartment] = useState("");
    const [selectedEmployeeId, setSelectedEmployeeId] = useState("");

    const [historyDepartment, setHistoryDepartment] = useState("");
    const [historySearch, setHistorySearch] = useState("");

    const [effectiveFrom, setEffectiveFrom] = useState("");

    const [days, setDays] = useState(emptyDays);
    const [allFrom, setAllFrom] = useState("");
    const [allTo, setAllTo] = useState("");

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    
    const loadSchedules = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const employeeResponse = await apiRequest(
                "/api/admin/employees"
            );

            if (!employeeResponse.ok) {
                throw new Error(await readError(employeeResponse));
            }

            const employeeData: Employee[] =
                await employeeResponse.json();

            const scheduleResults = await Promise.all(
                employeeData.map(async employee => {
                    const response = await apiRequest(
                        `/api/admin/employees/${employee.id}/working-schedules`
                    );

                    if (!response.ok) {
                        throw new Error(
                            `Could not retrieve schedules for ${employee.fullName} :(`
                        );
                    }

                    const data: ScheduleResponse[] =
                        await response.json();

                    return data.map(schedule => ({
                        id: schedule.id,
                        employeeId: employee.id,
                        employee: employee.fullName,
                        email: employee.email,
                        department: employee.department || "—",
                        effectiveFrom: schedule.effectiveFrom,
                        days: schedule.workingDays,
                        weeklyHours: schedule.weeklyHours,
                    }));
                })
            );

            setEmployees(employeeData);
            setSchedules(scheduleResults.flat());
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Could not load employee schedules:("
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadSchedules();
    }, [loadSchedules]);

    const departments = useMemo(
        () =>
            [...new Set(
                employees
                    .map(employee => employee.department)
                    .filter((department): department is string =>
                        Boolean(department)
                    )
            )].sort(),
        [employees]
    );

    const filteredEmployees = useMemo(
        () =>
            employees.filter(employee =>
                !selectedDepartment ||
                employee.department === selectedDepartment
            ),
        [employees, selectedDepartment]
    );

    const filteredSchedules = useMemo(() => {
        const search = historySearch.trim().toLowerCase();

        return schedules.filter(schedule => {
            const matchesDepartment =
                !historyDepartment ||
                schedule.department === historyDepartment;

            const matchesSearch =
                !search ||
                schedule.employee.toLowerCase().includes(search) ||
                schedule.email.toLowerCase().includes(search);

            return matchesDepartment && matchesSearch;
        });
    }, [schedules, historyDepartment, historySearch]);

    const weeklyHours = useMemo(
        () =>
            days.reduce((total, day) => {
                if (!day.from || !day.to) return total;

                return total +
                    (timeToMinutes(day.to) - timeToMinutes(day.from)) / 60;
            }, 0),
        [days]
    );

    function resetScheduleForm() {
        setDays(emptyDays);
        setAllFrom("");
        setAllTo("");
        setEffectiveFrom("");
        setSelectedDepartment("");
        setSelectedEmployeeId("");
        setError("");
        setShowForm(false);
    }

    function updateDay(
        index: number,
        field: "from" | "to",
        value: string
    ) {
        setDays(current =>
            current.map((day, i) =>
                i === index
                    ? { ...day, [field]: value }
                    : day
            )
        );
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

        setDays(
            weekdays.map(() => ({
                from: allFrom,
                to: allTo,
            }))
        );

        setError("");
    }

    async function addSchedule(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        setError("");
        setSuccess("");

        const employee = employees.find(
            item => item.id === selectedEmployeeId
        );

        if (!employee) {
            setError("Please select an employee");
            return;
        }

        if (!effectiveFrom) {
            setError("Please choose an effective date");
            return;
        }

        if (
            effectiveFrom <=
            new Date().toISOString().slice(0, 10)
        ) {
            setError("The new schedule must start in the future");
            return;
        }

        const workingDays = [];

        for (let index = 0; index < weekdays.length; index++) {
            const day = days[index] ?? { from: "", to: "" };
            const { from, to } = day;

            if (!from && !to) continue;

            if (!from || !to) {
                setError(
                    `Please enter both times for ${weekdays[index]}`
                );
                return;
            }

            if (timeToMinutes(to) <= timeToMinutes(from)) {
                setError(
                    `The end time must be after the start time on ${weekdays[index]}`
                );
                return;
            }

            workingDays.push({
                weekday: index + 1,
                startTime: `${from}:00`,
                endTime: `${to}:00`,
            });
        }

        if (workingDays.length === 0) {
            setError("Enter at least one working day");
            return;
        }

        const hasLaterSchedule = schedules.some(
            schedule =>
                schedule.employeeId === selectedEmployeeId &&
                schedule.effectiveFrom >= effectiveFrom
        );

        if (hasLaterSchedule) {
            setError(
                "There is already a schedule for this employee on or after that date"
            );
            return;
        }

        setSaving(true);

        try {
            const response = await apiRequest(
                `/api/admin/employees/${selectedEmployeeId}/working-schedules`,
                {
                    method: "POST",
                    body: JSON.stringify({
                        effectiveFrom,
                        workingDays,
                    }),
                }
            );

            if (!response.ok) {
                throw new Error(await readError(response));
            }

            setSuccess(
                `A new schedule was saved for ${employee.fullName}`
            );

            resetScheduleForm();

            await loadSchedules();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Could not save the schedule:("
            );
        } finally {
            setSaving(false);
        }
    }

    return (
        <div className="accountant-page">
            <div className="accountant-page-heading">
                <div>
                    <p className="eyebrow">WORKING HOURS</p>

                    <h2>Employee schedules</h2>

                    <p className="muted-text">
                        View schedule history and make changes with an
                        effective date
                    </p>
                </div>

                <div className="admin-inline-actions">
                    <button
                        type="button"
                        className="admin-primary-button"
                        onClick={() => {
                            setShowForm(!showForm);
                            setError("");
                            setSuccess("");
                        }}
                    >
                        {showForm ? "Close form" : "+ Add schedule"}
                    </button>
                </div>
            </div>

            {success && (
                <p className="success-message" role="status">
                    {success}
                </p>
            )}

            {error && (
                <p className="admin-error" role="alert">
                    {error}
                </p>
            )}

            {showForm && (
                <section className="accountant-panel">
                    <div className="accountant-panel-heading">
                        <div>
                            <p className="eyebrow">NEW SCHEDULE PERIOD</p>
                            <h3>Change working hours</h3>
                        </div>
                    </div>

                    <form
                        className="admin-form"
                        onSubmit={addSchedule}
                    >
                        <label>
                            Department

                            <select
                                value={selectedDepartment}
                                onChange={event => {
                                    setSelectedDepartment(event.target.value);
                                    setSelectedEmployeeId("");
                                }}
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

                        <label>
                            Employee / Accountant

                            <select
                                value={selectedEmployeeId}
                                onChange={event =>
                                    setSelectedEmployeeId(event.target.value)
                                }
                                required
                            >
                                <option value="">
                                    Select an account
                                </option>

                                {filteredEmployees.map(employee => (
                                    <option
                                        key={employee.id}
                                        value={employee.id}
                                    >
                                        {employee.fullName} — {employee.department || employee.role}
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
                                    Enter the times once and apply them
                                    to Monday–Friday
                                </p>
                            </div>

                            <div className="schedule-all-days-inputs">
                                <label>
                                    From

                                    <input
                                        type="time"
                                        value={allFrom}
                                        onChange={event =>
                                            setAllFrom(event.target.value)
                                        }
                                    />
                                </label>

                                <label>
                                    To

                                    <input
                                        type="time"
                                        value={allTo}
                                        onChange={event =>
                                            setAllTo(event.target.value)
                                        }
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
                            {weekdays.map((day, index) => (
                                <div
                                    className="schedule-day-row"
                                    key={day}
                                >
                                    <strong>{day}</strong>

                                    <label>
                                        From

                                        <input
                                            type="time"
                                            value={days[index]?.from ?? ""}
                                            onChange={event =>
                                                updateDay(
                                                    index,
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
                                            value={days[index]?.to ?? ""}
                                            onChange={event =>
                                                updateDay(
                                                    index,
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
                            <strong>{weeklyHours.toFixed(2)} h</strong>
                        </p>

                        <p className="muted-text">
                            Weekly hours are calculated using the full
                            time between start and end times. Breaks are not part of this calculation
                        </p>

                        <div className="admin-form-actions">
                            <button
                                type="submit"
                                className="admin-primary-button"
                                disabled={saving || employees.length === 0}
                            >
                                {saving
                                    ? "Saving..."
                                    : "Save schedule period"}
                            </button>

                            <button
                                type="button"
                                className="admin-secondary-button"
                                onClick={resetScheduleForm}
                                disabled={saving}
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
                                <option
                                    key={department}
                                    value={department}
                                >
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
                            onChange={event =>
                                setHistorySearch(event.target.value)
                            }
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

                {loading ? (
                    <p className="muted-text">
                        Loading employee schedules...
                    </p>
                ) : (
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
                                            b.effectiveFrom.localeCompare(a.effectiveFrom)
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

                                            <td>
                                                {schedule.effectiveFrom}
                                            </td>

                                            <td>
                                                {formatSchedule(schedule.days)}
                                            </td>

                                            <td>
                                                <strong>
                                                    {Number(schedule.weeklyHours).toFixed(2)} h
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
                )}
            </section>
        </div>
    );
}

export default AdminSchedules;


