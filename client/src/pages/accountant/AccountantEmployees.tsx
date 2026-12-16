import {useCallback, useEffect, useMemo, useState, type FormEvent} from "react";
import {apiRequest} from "../../api";

type Employee = {
    id: string;
    email: string;
    fullName: string;
    department: string | null;
    employmentStartDate: string;
};

type WorkingDay = {
    weekday: number;
    startTime: string;
    endTime: string;
};

type WorkingSchedule = {
    id: string;
    effectiveFrom: string;
    workingDays: WorkingDay[];
    weeklyHours: number;
};

type ApprovedAllocation = {
    allocationId: string;
    requestId: string;
    employeeUserId: string;
    employeeName: string;
    employeeEmail: string;
    accountType: string;
    holidayDate: string;
    hours: number;
};

type EmployeeWithSchedule = Employee & {
    schedule: WorkingSchedule | null;
};

const weekdayNames = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday"
];

function formatTime(value: string) {
    return value.substring(0, 5);
}

function timeToMinutes(value: string) {
    const [hours, minutes] = value.split(":").map(Number);
    return hours! * 60 + minutes!;
}

function formatSchedule(schedule: WorkingSchedule | null) {
    if (!schedule || schedule.workingDays.length === 0) {
        return "No schedule registered";
    }

    return [...schedule.workingDays]
        .sort((a, b) => a.weekday - b.weekday)
        .map(day => {
            const name = weekdayNames[day.weekday - 1] ?? "Day";

            return `${name.slice(0, 3)} ${formatTime(day.startTime)}–${formatTime(day.endTime)}`;
        })
        .join(" · ");
}

function getHolidayYearMonths() {
    const today = new Date();

    const startYear =
        today.getMonth() >= 4
            ? today.getFullYear()
            : today.getFullYear() - 1;

    return Array.from({length: 12}, (_, index) => {
        const date = new Date(startYear, 4 + index, 1);

        return {
            key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`,
            label: date.toLocaleDateString("en-GB", {
                month: "long",
                year: "numeric"
            }),
            year: date.getFullYear(),
            month: date.getMonth()
        };
    });
}

function AccountantEmployees() {
    const [employees, setEmployees] = useState<EmployeeWithSchedule[]>([]);
    const [allocations, setAllocations] = useState<ApprovedAllocation[]>([]);

    const [tab, setTab] = useState<"employees" | "planner">("employees");

    const months = useMemo(() => getHolidayYearMonths(), []);

    const [selectedMonth, setSelectedMonth] = useState(
        () => {
            const today = new Date();
            const availableMonths = getHolidayYearMonths();

            const key = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;

            return availableMonths.find(month => month.key === key)?.key
                ?? availableMonths[0]!.key;
        }
    );

    const [departmentFilter, setDepartmentFilter] = useState("");
    const [search, setSearch] = useState("");

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [scheduleEmployee, setScheduleEmployee] = useState<EmployeeWithSchedule | null>(null);
    const [scheduleEffectiveFrom, setScheduleEffectiveFrom] = useState("");
    const [scheduleDays, setScheduleDays] = useState(
        Array.from({length: 5}, () => ({from: "", to: ""}))
    );
    const [scheduleSaving, setScheduleSaving] = useState(false);
    const [scheduleError, setScheduleError] = useState("");
    const [scheduleSuccess, setScheduleSuccess] = useState("");

    const loadEmployees = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const [
                employeeResponse,
                allocationResponse
            ] = await Promise.all([
                apiRequest("/api/accountant/employees"),
                apiRequest("/api/accountant/approved-allocations")
            ]);

            if (!employeeResponse.ok) {
                throw new Error("Could not retrieve employees");
            }

            if (!allocationResponse.ok) {
                throw new Error("Could not retrieve approved holiday allocations");
            }

            const employeeData: Employee[] =
                await employeeResponse.json();

            const allocationData: ApprovedAllocation[] =
                await allocationResponse.json();

            // Load the schedule history for every employee
            const employeeResults = await Promise.all(
                employeeData.map(async employee => {
                    const response = await apiRequest(
                        `/api/accountant/employees/${employee.id}/working-schedules`
                    );

                    if (!response.ok) {
                        throw new Error(
                            `Could not retrieve the schedule for ${employee.fullName}`
                        );
                    }

                    const schedules: WorkingSchedule[] =
                        await response.json();

                    const today = new Date().toISOString().slice(0, 10);

                    // Finds the schedule that applies today
                    const applicable = schedules
                        .filter(schedule => schedule.effectiveFrom <= today)
                        .sort((a, b) =>
                            b.effectiveFrom.localeCompare(a.effectiveFrom)
                        )[0] ?? null;

                    return {
                        ...employee,
                        schedule: applicable
                    };
                })
            );

            setEmployees(employeeResults);
            setAllocations(allocationData);

        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Could not load employee information"
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadEmployees();
    }, [loadEmployees]);

    const departments = useMemo(
        () =>
            [...new Set(
                employees
                    .map(employee => employee.department)
                    .filter((value): value is string => Boolean(value))
            )].sort(),
        [employees]
    );

    const filteredEmployees = useMemo(() => {
        const query = search.trim().toLowerCase();

        return employees.filter(employee => {
            const matchesDepartment =
                !departmentFilter ||
                employee.department === departmentFilter;

            const matchesSearch =
                !query ||
                employee.fullName.toLowerCase().includes(query) ||
                employee.email.toLowerCase().includes(query);

            return matchesDepartment && matchesSearch;
        });
    }, [employees, departmentFilter, search]);

    const selectedMonthData =
        months.find(month => month.key === selectedMonth) ?? months[0]!;

    const daysInMonth = new Date(
        selectedMonthData.year,
        selectedMonthData.month + 1,
        0
    ).getDate();

    function hasVacation(employeeId: string, day: number) {
        const dateKey =
            `${selectedMonthData.key}-${String(day).padStart(2, "0")}`;

        return allocations.some(allocation =>
            allocation.employeeUserId === employeeId &&
            allocation.holidayDate.slice(0, 10) === dateKey
        );
    }

    const groupedEmployees = departments
        .filter(department =>
            !departmentFilter || department === departmentFilter
        )
        .map(department => ({
            department,
            employees: filteredEmployees.filter(
                employee => employee.department === department
            )
        }))
        .filter(group => group.employees.length > 0);

    const unassignedEmployees = filteredEmployees.filter(
        employee => !employee.department
    );

    function openScheduleEditor(employee: EmployeeWithSchedule) {
        setScheduleEmployee(employee);
        setScheduleEffectiveFrom("");
        setScheduleDays(Array.from({length: 5}, () => ({from: "", to: ""})));
        setScheduleError("");
        setScheduleSuccess("");
    }

    async function saveEmployeeSchedule(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!scheduleEmployee) return;

        setScheduleError("");
        setScheduleSuccess("");

        if (!scheduleEffectiveFrom) {
            setScheduleError("Please choose an effective date");
            return;
        }

        if (scheduleEffectiveFrom <= new Date().toISOString().slice(0, 10)) {
            setScheduleError("The new schedule must start in the future");
            return;
        }

        const workingDays: WorkingDay[] = [];
        for (let index = 0; index < 5; index++) {
            const day = scheduleDays[index]!;
            if (!day.from && !day.to) continue;
            if (!day.from || !day.to) {
                setScheduleError(`Please enter both times for ${weekdayNames[index]}`);
                return;
            }
            if (day.to <= day.from) {
                setScheduleError(`The end time must be after the start time on ${weekdayNames[index]}`);
                return;
            }
            workingDays.push({
                weekday: index + 1,
                startTime: `${day.from}:00`,
                endTime: `${day.to}:00`
            });
        }

        if (workingDays.length === 0) {
            setScheduleError("Enter at least one working day");
            return;
        }

        setScheduleSaving(true);
        try {
            const response = await apiRequest(
                `/api/accountant/employees/${scheduleEmployee.id}/working-schedules`,
                {
                    method: "POST",
                    body: JSON.stringify({
                        effectiveFrom: scheduleEffectiveFrom,
                        workingDays
                    })
                }
            );

            if (!response.ok) {
                const body = await response.json().catch(() => null);
                throw new Error(body?.message || "Could not save the schedule");
            }

            setScheduleSuccess(`A new schedule was saved for ${scheduleEmployee.fullName}`);
            setScheduleEmployee(null);
            await loadEmployees();
        } catch (err) {
            setScheduleError(err instanceof Error ? err.message : "Could not save the schedule");
        } finally {
            setScheduleSaving(false);
        }
    }

    return (
        <div className="accountant-page">
            <div className="accountant-page-heading">
                <div>
                    <p className="eyebrow">EMPLOYEE OVERVIEW</p>

                    <h2>Employees</h2>

                    <p className="muted-text">
                        View employee accounts, working schedules
                        and approved vacation
                    </p>
                </div>
            </div>

            {error && (
                <p className="admin-error" role="alert">
                    {error}
                </p>
            )}

            {scheduleSuccess && (
                <p className="success-message" role="status">{scheduleSuccess}</p>
            )}

            {scheduleEmployee && (
                <section className="accountant-panel">
                    <div className="accountant-panel-heading">
                        <div>
                            <p className="eyebrow">NEW SCHEDULE PERIOD</p>
                            <h3>Change working hours — {scheduleEmployee.fullName}</h3>
                            <p className="muted-text">This creates a new schedule period and preserves previous schedule
                                history.</p>
                        </div>
                    </div>

                    {scheduleError && <p className="admin-error" role="alert">{scheduleError}</p>}

                    <form className="admin-form" onSubmit={saveEmployeeSchedule}>
                        <label>
                            Effective from
                            <input
                                type="date"
                                value={scheduleEffectiveFrom}
                                min={new Date(Date.now() + 86400000).toISOString().slice(0, 10)}
                                onChange={event => setScheduleEffectiveFrom(event.target.value)}
                                required
                            />
                        </label>

                        <div className="schedule-input-grid">
                            {weekdayNames.slice(0, 5).map((day, index) => (
                                <div className="schedule-day-row" key={day}>
                                    <strong>{day}</strong>
                                    <label>
                                        From
                                        <input
                                            type="time"
                                            value={scheduleDays[index]!.from}
                                            onChange={event => setScheduleDays(current =>
                                                current.map((item, i) => i === index ? {
                                                    ...item,
                                                    from: event.target.value
                                                } : item)
                                            )}
                                        />
                                    </label>
                                    <label>
                                        To
                                        <input
                                            type="time"
                                            value={scheduleDays[index]!.to}
                                            onChange={event => setScheduleDays(current =>
                                                current.map((item, i) => i === index ? {
                                                    ...item,
                                                    to: event.target.value
                                                } : item)
                                            )}
                                        />
                                    </label>
                                </div>
                            ))}
                        </div>

                        <p className="schedule-total">
                            Weekly hours: <strong>{scheduleDays.reduce((total, day) =>
                            day.from && day.to && timeToMinutes(day.to) > timeToMinutes(day.from)
                                ? total + (timeToMinutes(day.to) - timeToMinutes(day.from)) / 60
                                : total, 0).toFixed(2)} h</strong>
                        </p>

                        <div className="admin-form-actions">
                            <button type="submit" className="admin-primary-button" disabled={scheduleSaving}>
                                {scheduleSaving ? "Saving..." : "Save schedule"}
                            </button>
                            <button type="button" className="admin-secondary-button"
                                    onClick={() => setScheduleEmployee(null)} disabled={scheduleSaving}>
                                Cancel
                            </button>
                        </div>
                    </form>
                </section>
            )}

            <div className="employee-tabs" role="tablist">
                <button
                    role="tab"
                    aria-selected={tab === "employees"}
                    className={
                        tab === "employees"
                            ? "employee-tab active"
                            : "employee-tab"
                    }
                    onClick={() => setTab("employees")}
                >
                    Employee list
                </button>

                <button
                    role="tab"
                    aria-selected={tab === "planner"}
                    className={
                        tab === "planner"
                            ? "employee-tab active"
                            : "employee-tab"
                    }
                    onClick={() => setTab("planner")}
                >
                    Year planner
                </button>
            </div>

            {loading ? (
                <section className="accountant-panel">
                    <p className="muted-text">
                        Loading employee information...
                    </p>
                </section>
            ) : tab === "employees" ? (
                <section className="accountant-panel">
                    <div className="accountant-panel-heading">
                        <div>
                            <p className="eyebrow">EMPLOYEE ACCOUNTS</p>
                            <h3>{filteredEmployees.length} employees</h3>
                        </div>
                    </div>

                    <div className="admin-form schedule-history-filters">
                        <label>
                            Department

                            <select
                                value={departmentFilter}
                                onChange={event =>
                                    setDepartmentFilter(event.target.value)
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
                            Search employees

                            <input
                                type="search"
                                value={search}
                                onChange={event => setSearch(event.target.value)}
                                placeholder="Name or email"
                            />
                        </label>
                    </div>

                    <div className="table-scroll">
                        <table className="accountant-table">
                            <thead>
                            <tr>
                                <th>Employee</th>
                                <th>Department</th>
                                <th>Working schedule</th>
                                <th>Weekly hours</th>
                                <th>Employment start</th>
                                <th>Actions</th>
                            </tr>
                            </thead>

                            <tbody>
                            {filteredEmployees.map(employee => (
                                <tr key={employee.id}>
                                    <td>
                                        <strong>{employee.fullName}</strong>
                                        <small>{employee.email}</small>
                                    </td>

                                    <td>{employee.department || "—"}</td>

                                    <td>
                                        {formatSchedule(employee.schedule)}
                                    </td>

                                    <td>
                                        {employee.schedule
                                            ? `${Number(employee.schedule.weeklyHours).toFixed(2)} h`
                                            : "—"}
                                    </td>

                                    <td>{employee.employmentStartDate}</td>
                                    <td>
                                        <button
                                            type="button"
                                            className="admin-secondary-button"
                                            onClick={() => openScheduleEditor(employee)}
                                        >
                                            Edit schedule
                                        </button>
                                    </td>
                                </tr>
                            ))}

                            {filteredEmployees.length === 0 && (
                                <tr>
                                    <td colSpan={6}>
                                        No employees match your filters
                                    </td>
                                </tr>
                            )}
                            </tbody>
                        </table>
                    </div>
                </section>
            ) : (
                <section className="year-planner">
                    <div className="planner-heading">
                        <div>
                            <p className="eyebrow">HOLIDAY YEAR</p>

                            <h3>
                                {months[0]!.label} – {months[11]!.label}
                            </h3>
                        </div>
                    </div>

                    <div className="planner-months">
                        {months.map(month => (
                            <button
                                key={month.key}
                                className={
                                    selectedMonth === month.key
                                        ? "planner-month active"
                                        : "planner-month"
                                }
                                onClick={() => setSelectedMonth(month.key)}
                            >
                                {month.label.split(" ")[0]}
                            </button>
                        ))}
                    </div>

                    <div className="planner-table-scroll">
                        <table className="year-planner-table">
                            <thead>
                            <tr>
                                <th className="planner-name-column">
                                    Employee
                                </th>

                                {Array.from(
                                    {length: 31},
                                    (_, index) => (
                                        <th
                                            key={index}
                                            className={
                                                index + 1 > daysInMonth
                                                    ? "empty-day"
                                                    : ""
                                            }
                                        >
                                            {index + 1}
                                        </th>
                                    )
                                )}
                            </tr>
                            </thead>

                            <tbody>
                            {groupedEmployees.map(group => (
                                <>
                                    <tr
                                        className="planner-department-row"
                                        key={`department-${group.department}`}
                                    >
                                        <th colSpan={32}>
                                            {group.department}
                                        </th>
                                    </tr>

                                    {group.employees.map(employee => (
                                        <tr key={employee.id}>
                                            <th
                                                className="planner-employee-name"
                                                title={employee.email}
                                            >
                                                {employee.fullName}
                                            </th>

                                            {Array.from(
                                                {length: 31},
                                                (_, index) => {
                                                    const day = index + 1;

                                                    const validDay =
                                                        day <= daysInMonth;

                                                    const date = new Date(
                                                        selectedMonthData.year,
                                                        selectedMonthData.month,
                                                        day
                                                    );

                                                    const weekend =
                                                        validDay &&
                                                        (date.getDay() === 0 ||
                                                            date.getDay() === 6);

                                                    const vacation =
                                                        validDay &&
                                                        hasVacation(
                                                            employee.id,
                                                            day
                                                        );

                                                    let cellClass = "planner-cell";

                                                    if (!validDay) {
                                                        cellClass += " invalid";
                                                    } else if (vacation) {
                                                        cellClass += " leave-f";
                                                    } else if (weekend) {
                                                        cellClass += " weekend";
                                                    }

                                                    return (
                                                        <td
                                                            key={day}
                                                            className={cellClass}
                                                            title={
                                                                vacation
                                                                    ? `${employee.fullName}: Approved vacation on ${day} ${selectedMonthData.label}`
                                                                    : `${day} ${selectedMonthData.label}`
                                                            }
                                                        >
                                                            {vacation ? "F" : ""}
                                                        </td>
                                                    );
                                                }
                                            )}
                                        </tr>
                                    ))}
                                </>
                            ))}

                            {unassignedEmployees.length > 0 && (
                                <>
                                    <tr className="planner-department-row">
                                        <th colSpan={32}>
                                            No department
                                        </th>
                                    </tr>

                                    {unassignedEmployees.map(employee => (
                                        <tr key={employee.id}>
                                            <th className="planner-employee-name">
                                                {employee.fullName}
                                            </th>

                                            {Array.from(
                                                {length: 31},
                                                (_, index) => (
                                                    <td
                                                        key={index}
                                                        className={
                                                            index + 1 > daysInMonth
                                                                ? "planner-cell invalid"
                                                                : hasVacation(employee.id, index + 1)
                                                                    ? "planner-cell leave-f"
                                                                    : "planner-cell"
                                                        }
                                                    >
                                                        {index + 1 <= daysInMonth &&
                                                        hasVacation(employee.id, index + 1)
                                                            ? "F"
                                                            : ""}
                                                    </td>
                                                )
                                            )}
                                        </tr>
                                    ))}
                                </>
                            )}
                            </tbody>
                        </table>
                    </div>

                    <div className="planner-legend">
                        <span>
                            <i className="legend-swatch legend-holiday"/>
                            F = Approved vacation
                        </span>

                        <span>
                            <i className="legend-swatch legend-weekend"/>
                            Weekend
                        </span>
                    </div>
                </section>
            )}
        </div>
    );
}

export default AccountantEmployees;

