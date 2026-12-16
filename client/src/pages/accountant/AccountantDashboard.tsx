import {useCallback, useEffect, useState} from "react";
import {Link} from "react-router";
import {apiRequest} from "../../api";

type Employee = {
    id: string;
    fullName: string;
};

type HolidayRequest = {
    id: string;
    employeeName: string;
    employeeEmail: string;
    accountType: string;
    startDate: string;
    endDate: string;
    requestedHours: number;
    status: string;
};

type HolidayBalance = {
    employeeUserId: string;
    employeeName: string;
    accountType: string;
    usageEnd: string;
    remainingHours: number;
};

function AccountantDashboard() {
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [requests, setRequests] = useState<HolidayRequest[]>([]);
    const [transfers, setTransfers] = useState<{status:string}[]>([]);
    const [balances, setBalances] = useState<HolidayBalance[]>([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadDashboard = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const [
                employeeResponse,
                requestResponse,
                balanceResponse, transferResponse
            ] = await Promise.all([
                apiRequest("/api/accountant/employees"),
                apiRequest("/api/accountant/holiday-requests?status=Pending"),
                apiRequest("/api/accountant/employees/holiday-balances"),
                apiRequest("/api/accountant/transfers")
            ]);

            if (!employeeResponse.ok) {
                throw new Error("Could not load employee information:(");
            }

            if (!requestResponse.ok) {
                throw new Error("Could not load pending requests:(");
            }

            if (!balanceResponse.ok) {
                throw new Error("Could not load holiday balances:(");
            }

            setEmployees(await employeeResponse.json());
            setRequests(await requestResponse.json());
            setBalances(await balanceResponse.json());
            if (!transferResponse.ok) throw new Error("Could not load transfers.");
            setTransfers(await transferResponse.json());

        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Could not load dashboard information:("
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadDashboard();
    }, [loadDashboard]);

    const today = new Date().toISOString().slice(0, 10);

    const ninetyDaysFromNow = new Date();
    ninetyDaysFromNow.setDate(ninetyDaysFromNow.getDate() + 90);

    const expiryLimit = ninetyDaysFromNow.toISOString().slice(0, 10);

    const expiringBalances = balances.filter(balance =>
        balance.remainingHours > 0 &&
        balance.usageEnd >= today &&
        balance.usageEnd <= expiryLimit
    );

    const upcomingRequests = requests.slice(0, 5);

    return (
        <div className="accountant-page">
            <div className="accountant-page-heading">
                <div>
                    <p className="eyebrow">WORK QUEUE</p>

                    <h2>Quick overview</h2>

                    <p className="muted-text">
                        Welcome back
                    </p>
                </div>
            </div>

            {error && (
                <p className="admin-error" role="alert">
                    {error}
                </p>
            )}

            <div className="accountant-stat-grid">
                <article className="accountant-stat-card">
                    <span>Pending holiday requests</span>

                    <strong>
                        {loading ? "—" : requests.length}
                    </strong>

                    <small>Waiting for a decision</small>
                </article>

                <article className="accountant-stat-card">
                    <span>Transfer requests</span>

                    <strong>{loading ? "—" : transfers.filter(t=>t.status==="Pending").length}</strong>

                    <small>
                        Waiting for a decision
                    </small>
                </article>

                <article className="accountant-stat-card">
                    <span>Employees</span>

                    <strong>
                        {loading ? "—" : employees.length}
                    </strong>

                    <small>Employee accounts</small>
                </article>

                <article className="accountant-stat-card warning-stat">
                    <span>Upcoming expiry</span>

                    <strong>
                        {loading ? "—" : expiringBalances.length}
                    </strong>

                    <small>
                        Holiday accounts expiring within 90 days
                    </small>
                </article>
            </div>

            <section className="accountant-panel">
                <div className="accountant-panel-heading">
                    <div>
                        <p className="eyebrow">TO DO</p>
                        <h3>Needs your attention</h3>
                    </div>

                    <Link
                        to="/accountant/requests"
                        className="text-link"
                    >
                        View all requests →
                    </Link>
                </div>

                {loading ? (
                    <p className="muted-text">
                        Loading pending requests...
                    </p>
                ) : upcomingRequests.length > 0 ? (
                    <div className="accountant-action-list">
                        {upcomingRequests.map(request => (
                            <div
                                className="accountant-action-row"
                                key={request.id}
                            >
                                <span className="status-dot pending-dot"/>

                                <div>
                                    <strong>
                                        Holiday request · {request.employeeName}
                                    </strong>

                                    <small>
                                        {request.startDate} – {request.endDate}
                                        {" · "}
                                        {request.accountType}
                                    </small>
                                </div>

                                <span className="status-pill pending-pill">
                                    Pending
                                </span>
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="muted-text">
                        There are currently no pending holiday requests
                    </p>
                )}
            </section>

            <section className="accountant-panel">
                <div className="accountant-panel-heading">
                    <div>
                        <p className="eyebrow">QUICK ACCESS</p>
                        <h3>Accountant tools</h3>
                    </div>
                </div>

                <div className="admin-quick-links">
                    <Link
                        to="/accountant/requests"
                        className="admin-quick-link"
                    >
                        <strong>Review requests</strong>
                        <span>Approve or decline holiday requests</span>
                    </Link>

                    <Link
                        to="/accountant/employees"
                        className="admin-quick-link"
                    >
                        <strong>Employees</strong>
                        <span>View employee information and schedules</span>
                    </Link>

                    <Link
                        to="/accountant/resources"
                        className="admin-quick-link"
                    >
                        <strong>Expiring holiday</strong>
                        <span>Review upcoming balance expiry dates</span>
                    </Link>

                    <Link
                        to="/accountant/history"
                        className="admin-quick-link"
                    >
                        <strong>Activity history</strong>
                        <span>View recorded accountant decisions</span>
                    </Link>
                </div>
            </section>
        </div>
    );
}

export default AccountantDashboard;
