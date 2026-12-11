import {Fragment, useState} from "react";

type Employee = {
    name: string;
    email: string;
    department: string;
    schedule: string;
    weeklyHours: string;
    status: string;
};

type VacationDay = {
    day: number;
};

const employees: Employee[] = [
    {
        name: "Harry Potter",
        email: "harry.potter@businessesbjerg.com",
        department: "Fælles",
        schedule: "Mon–Thu 08:00–15:45 · Fri 08:00–14:00",
        weeklyHours: "37.00 h",
        status: "Active",
    },
    {
        name: "Dolly Parton",
        email: "dolly.parton@businessesbjerg.com",
        department: "Fælles",
        schedule: "Mon–Fri 08:00–14:00",
        weeklyHours: "30.00 h",
        status: "Active",
    },
    {
        name: "50 Cent",
        email: "fifty.cent@businessesbjerg.com",
        department: "Communications",
        schedule: "Mon–Thu 08:00–14:00 · Fri 08:00–12:00",
        weeklyHours: "30.00 h",
        status: "Active",
    },
    {
        name: "Mads Mikkelsen",
        email: "mads.mikkelsen@businessesbjerg.com",
        department: "Business",
        schedule: "Mon–Thu 08:00–15:30 · Fri 08:00–15:00",
        weeklyHours: "37.00 h",
        status: "Active",
    },
    {
        name: "Gretha Thunberg",
        email: "gretha.thunberg@businessesbjerg.com",
        department: "Business",
        schedule: "Mon–Thu 08:00–15:30 · Fri 08:00–15:00",
        weeklyHours: "37.00 h",
        status: "Active",
    },
    {
        name: "Karsten Ree",
        email: "karsten.ree@businessesbjerg.com",
        department: "Business",
        schedule: "Mon–Fri 08:00–12:00",
        weeklyHours: "20.00 h",
        status: "Active",
    },
    {
        name: "Mette Blomsterberg",
        email: "mette.blomsterberg@businessesbjerg.com",
        department: "Marketing",
        schedule: "Mon–Thu 08:00–15:30 · Fri 08:00–15:00",
        weeklyHours: "37.00 h",
        status: "Active",
    },
];


const demoVacation: Record<string, Record<string, VacationDay[]>> = {
    "Harry Potter": {
        "2026-05": [{day: 4}, {day: 5}, {day: 6}],
        "2026-10": [{day: 12}, {day: 13}],
        "2027-02": [{day: 8}, {day: 9}],
    },

    "Dolly Parton": {
        "2026-07": [{day: 6}, {day: 7}, {day: 8}],
        "2026-12": [{day: 21}],
    },

    "50 Cent": {
        "2026-08": [
            {day: 3},
            {day: 4},
            {day: 5},
            {day: 6},
            {day: 7},
        ],
    },

    "Mads Mikkelsen": {
        "2026-06": [{day: 5}, {day: 8}],
        "2027-01": [{day: 11}, {day: 12}],
    },

    "Gretha Thunberg": {
        "2026-09": [{day: 14}, {day: 15}, {day: 16}],
        "2027-03": [{day: 1}],
    },

    "Karsten Ree": {
        "2026-11": [{day: 16}, {day: 17}],
    },

    "Mette Blomsterberg": {
        "2026-05": [{day: 18}, {day: 19}],
        "2027-04": [{day: 6}],
    },
};

const months = [
    {key: "2026-05", label: "May", year: 2026, month: 4},
    {key: "2026-06", label: "June", year: 2026, month: 5},
    {key: "2026-07", label: "July", year: 2026, month: 6},
    {key: "2026-08", label: "August", year: 2026, month: 7},
    {key: "2026-09", label: "September", year: 2026, month: 8},
    {key: "2026-10", label: "October", year: 2026, month: 9},
    {key: "2026-11", label: "November", year: 2026, month: 10},
    {key: "2026-12", label: "December", year: 2026, month: 11},
    {key: "2027-01", label: "January", year: 2027, month: 0},
    {key: "2027-02", label: "February", year: 2027, month: 1},
    {key: "2027-03", label: "March", year: 2027, month: 2},
    {key: "2027-04", label: "April", year: 2027, month: 3},
];

const departments = ["Fælles", "Business", "Marketing"];

function AccountantEmployees() {
    const [tab, setTab] = useState<"employees" | "planner">("employees");

    const defaultMonth = {
        key: "2026-05",
        label: "May",
        year: 2026,
        month: 4,
    };

    const [selectedMonth, setSelectedMonth] =
        useState(defaultMonth.key);

    const month =
        months.find(item => item.key === selectedMonth) ?? defaultMonth;

    const daysInMonth = new Date(
        month.year,
        month.month + 1,
        0
    ).getDate();

    function hasVacation(employeeName: string, day: number) {
        return demoVacation[employeeName]?.[month.key]?.some(
            vacation => vacation.day === day
        ) ?? false;
    }

    return (
        <div className="accountant-page">
            <div className="accountant-page-heading">
                <div>
                    <p className="eyebrow">EMPLOYEE OVERVIEW</p>
                    <h2>Employees</h2>
                    <p className="muted-text">
                        View employee accounts, working schedules and planned vacation
                    </p>
                </div>
            </div>

            {/* Tabs */}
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

            {/* Employee list */}
            {tab === "employees" && (
                <>
                    <div className="accountant-panel">
                        <div className="table-scroll">
                            <table className="accountant-table">
                                <thead>
                                <tr>
                                    <th>Employee</th>
                                    <th>Department</th>
                                    <th>Working schedule</th>
                                    <th>Weekly hours</th>
                                    <th>Status</th>
                                </tr>
                                </thead>

                                <tbody>
                                {employees.map(employee => (
                                    <tr key={employee.email}>
                                        <td>
                                            <strong>{employee.name}</strong>
                                            <small>{employee.email}</small>
                                        </td>

                                        <td>{employee.department}</td>
                                        <td>{employee.schedule}</td>
                                        <td>{employee.weeklyHours}</td>

                                        <td>
                                                <span className="status-pill approved-pill">
                                                    {employee.status}
                                                </span>
                                        </td>
                                    </tr>
                                ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </>
            )}

            {/* Year planner */}
            {tab === "planner" && (
                <section className="year-planner">
                    <div className="planner-heading">
                        <div>
                            <p className="eyebrow">HOLIDAY YEAR</p>
                            <h3>May 2026 – April 2027</h3>
                            <p className="muted-text">
                                See which employees have planned vacation
                            </p>
                        </div>

                    </div>

                    {/* Month selector */}
                    <div className="planner-months">
                        {months.map(item => (
                            <button
                                key={item.key}
                                className={
                                    selectedMonth === item.key
                                        ? "planner-month active"
                                        : "planner-month"
                                }
                                onClick={() => setSelectedMonth(item.key)}
                            >
                                {item.label}
                            </button>
                        ))}
                    </div>

                    {/* Calendar table */}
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
                            {departments.map(department => (
                                <Fragment key={department}>
                                    <tr className="planner-department-row">
                                        <th colSpan={32}>
                                            {department}
                                        </th>
                                    </tr>

                                    {employees
                                        .filter(
                                            employee =>
                                                employee.department === department
                                        )
                                        .map(employee => (
                                            <tr key={employee.email}>
                                                <th
                                                    className="planner-employee-name"
                                                    title={employee.email}
                                                >
                                                    {employee.name}
                                                </th>

                                                {Array.from(
                                                    {length: 31},
                                                    (_, index) => {
                                                        const day = index + 1;

                                                        const validDay =
                                                            day <= daysInMonth;

                                                        const date = new Date(
                                                            month.year,
                                                            month.month,
                                                            day
                                                        );

                                                        const weekend =
                                                            validDay &&
                                                            (date.getDay() === 0 ||
                                                                date.getDay() === 6);

                                                        const vacation =
                                                            validDay &&
                                                            hasVacation(
                                                                employee.name,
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
                                                                        ? `${employee.name}: Vacation on ${day} ${month.label}`
                                                                        : `${day} ${month.label}`
                                                                }
                                                            >
                                                                {vacation ? "F" : ""}
                                                            </td>
                                                        );
                                                    }
                                                )}
                                            </tr>
                                        ))}
                                </Fragment>
                            ))}
                            </tbody>
                        </table>
                    </div>

                    <div className="planner-legend">
                        <span>
                            <i className="legend-swatch legend-holiday"/>
                            F = Vacation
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

