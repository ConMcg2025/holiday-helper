import {useCallback, useEffect, useState} from "react";
import {Link} from "react-router";
import {apiRequest} from "../../api";

type Employee = {
    id: string;
    email: string;
    fullName: string;
    department: string | null;
    role: "Employee" | "Accountant";
    employmentStartDate: string;
};

type CompanyHoliday = {
    id: string;
    calendarDate: string;
    name: string;
    kind: "PublicHoliday" | "CompanyDayOff";
    isNonWorking: boolean;
};

function AdminDashboard() {
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [holidays, setHolidays] = useState<CompanyHoliday[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadDashboard = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const [employeeResponse, holidayResponse] =
                await Promise.all([
                    apiRequest("/api/admin/employees"),
                    apiRequest("/api/admin/non-working-days"),
                ]);

            if (!employeeResponse.ok) {
                throw new Error("Could not retrieve employee accounts");
            }

            if (!holidayResponse.ok) {
                throw new Error("Could not retrieve the company calendar");
            }

            const employeeData: Employee[] =
                await employeeResponse.json();

            const holidayData: CompanyHoliday[] =
                await holidayResponse.json();

            setEmployees(employeeData);
            setHolidays(holidayData);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Could not load dashboard information"
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadDashboard();
    }, [loadDashboard]);

    const employeeCount = employees.filter(
        user => user.role === "Employee"
    ).length;

    const accountantCount = employees.filter(
        user => user.role === "Accountant"
    ).length;

    const today = new Date().toISOString().slice(0, 10);

    const upcomingHolidays = holidays.filter(
        holiday => holiday.calendarDate >= today
    );

    const nextHoliday = [...upcomingHolidays].sort(
        (a, b) => a.calendarDate.localeCompare(b.calendarDate)
    )[0];

    return (
        <div className="accountant-page">
            <div className="accountant-page-heading">
                <div>
                    <p className="eyebrow">SYSTEM ADMINISTRATION</p>

                    <h2>Admin overview</h2>

                    <p className="muted-text">
                        Manage accounts, employee schedules and
                        companywide holiday settings
                    </p>
                </div>
            </div>

            {error && (
                <p className="admin-error" role="alert">
                    {error}
                </p>
            )}

            <div className="accountant-stat-grid">
                <div className="accountant-stat-card">
                    <span>Employee accounts</span>

                    <strong>
                        {loading ? "..." : employeeCount}
                    </strong>
                </div>

                <div className="accountant-stat-card">
                    <span>Accountant accounts</span>

                    <strong>
                        {loading ? "..." : accountantCount}
                    </strong>
                </div>

                <div className="accountant-stat-card">
                    <span>Upcoming company holidays</span>

                    <strong>
                        {loading ? "..." : upcomingHolidays.length}
                    </strong>
                </div>

                <div className="accountant-stat-card">
                    <span>Next company holiday</span>

                    <strong>
                        {loading
                            ? "..."
                            : nextHoliday
                                ? nextHoliday.name
                                : "No upcoming holidays"}
                    </strong>

                    <small>
                        {nextHoliday
                            ? nextHoliday.calendarDate
                            : "None"}
                    </small>
                </div>
            </div>

            <section className="accountant-panel">
                <div className="accountant-panel-heading">
                    <div>
                        <p className="eyebrow">ADMINISTRATION</p>
                        <h3>Quick actions</h3>
                    </div>
                </div>

                <div className="admin-quick-links">
                    <Link
                        to="/admin/users"
                        className="admin-quick-link"
                    >
                        <strong>Manage users</strong>
                        <span>
                            Create and manage employee and accountant accounts
                        </span>
                    </Link>

                    <Link
                        to="/admin/schedules"
                        className="admin-quick-link"
                    >
                        <strong>Manage schedules</strong>
                        <span>
                            View and update employees' working hours
                        </span>
                    </Link>

                    <Link
                        to="/admin/company-calendar"
                        className="admin-quick-link"
                    >
                        <strong>Edit company calendar</strong>
                        <span>
                            Add or remove companywide holidays
                        </span>
                    </Link>

                    <Link
                        to="/admin/rules"
                        className="admin-quick-link"
                    >
                        <strong>Manage holiday rules</strong>
                        <span>
                            Review accrual rates and effective dates
                        </span>
                    </Link>
                </div>
            </section>
        </div>
    );
}

export default AdminDashboard;

