import {useEffect, useState} from "react";
import {Link} from "react-router";
import {apiRequest, getAuth} from "../api";

type HolidayBalance = {
    asOf: string;
    accounts: {
        accountType: string;
        availableHours: number;
        remainingHours: number;
        usageEnd: string;
    }[];
};

type HolidayRequest = {
    id: string;
    startDate: string;
    endDate: string;
    requestedHours: number;
    status: string;
    accountType: string;
};

function formatDate(value: string) {
    if (!value) return "—";

    return new Date(`${value.slice(0, 10)}T12:00:00`)
        .toLocaleDateString("en-GB", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
}

function getDaysUntilDeadline(deadline: string, asOf: string) {
    const today = new Date(`${asOf.slice(0, 10)}T00:00:00Z`);
    const usageEnd = new Date(`${deadline.slice(0, 10)}T00:00:00Z`);

    return Math.ceil(
        (usageEnd.getTime() - today.getTime()) /
        (1000 * 60 * 60 * 24)
    );
}

function Dashboard() {
    const auth = getAuth();

    const [balance, setBalance] =
        useState<HolidayBalance | null>(null);

    const [requests, setRequests] =
        useState<HolidayRequest[]>([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        async function loadDashboard() {
            try {
                const [balanceResponse, requestResponse] =
                    await Promise.all([
                        apiRequest("/api/employee/holiday-balance"),
                        apiRequest("/api/employee/holiday-requests")
                    ]);

                if (!balanceResponse.ok || !requestResponse.ok) {
                    throw new Error(
                        "Could not load your dashboard information :("
                    );
                }

                const balanceData = await balanceResponse.json();
                const requestData = await requestResponse.json();

                setBalance(balanceData);
                setRequests(requestData);

            } catch (err) {
                setError(
                    err instanceof Error
                        ? err.message
                        : "Something went wrong :("
                );
            } finally {
                setLoading(false);
            }
        }

        void loadDashboard();
    }, []);

    const ordinaryHours = (balance?.accounts ?? [])
        .filter(x => x.accountType === "Weeks1To5")
        .reduce((sum, x) => sum + x.availableHours, 0);

    const week6Hours = (balance?.accounts ?? [])
        .filter(x => x.accountType === "Week6")
        .reduce((sum, x) => sum + x.availableHours, 0);

    // Find accounts with remaining hours and a deadline within 60 days.
    const expiringAccounts = (balance?.accounts ?? [])
        .filter(account => {
            if (account.remainingHours <= 0 || !account.usageEnd) {
                return false;
            }

            const daysLeft = getDaysUntilDeadline(
                account.usageEnd,
                balance!.asOf
            );

            return daysLeft <= 60;
        })
        .sort((a, b) =>
            a.usageEnd.localeCompare(b.usageEnd)
        );

    const totalExpiringHours = expiringAccounts.reduce(
        (sum, account) => sum + account.remainingHours,
        0
    );

    const pendingRequests = requests.filter(
        x => x.status === "Pending"
    );

    const nextHoliday = requests
        .filter(x =>
            x.status === "Approved" &&
            x.startDate >= new Date().toLocaleDateString("en-CA")
        )
        .sort((a, b) =>
            a.startDate.localeCompare(b.startDate)
        )[0];

    return (
        <div className="accountant-page">
            <div className="accountant-page-heading dashboard-heading">
                <div className="dashboard-welcome">
                    <p className="eyebrow">EMPLOYEE OVERVIEW</p>

                    <h2>
                        Welcome back{auth?.fullName
                        ? `, ${auth.fullName.split(" ")[0]}`
                        : ""}
                    </h2>

                    <p className="muted-text">
                        Here's an overview of your holiday information
                    </p>
                </div>

                {!loading && expiringAccounts.length > 0 && (
                    <Link
                        to="/holiday-balance"
                        className="dashboard-expiry-card"
                    >
                        <div className="dashboard-expiry-icon">
                            !
                        </div>

                        <div className="dashboard-expiry-content">
                            <strong>Holiday hours expiring soon</strong>

                            <span className="dashboard-expiry-hours">
                                {totalExpiringHours.toFixed(2)} hours
                            </span>

                            <span className="dashboard-expiry-description">
                                You have holiday hours that will expire within the next 60 days
                            </span>

                            <div className="dashboard-expiry-deadlines">
                                {expiringAccounts.map((account, index) => {
                                    const daysLeft = getDaysUntilDeadline(
                                        account.usageEnd,
                                        balance!.asOf
                                    );

                                    return (
                                        <span key={`${account.accountType}-${account.usageEnd}-${index}`}>
                                            {account.accountType === "Week6"
                                                ? "Week 6"
                                                : "Weeks 1–5"}
                                            {" · "}
                                            {account.remainingHours.toFixed(2)} h
                                            {" · "}
                                            {daysLeft < 0
                                                ? "Deadline passed"
                                                : daysLeft === 0
                                                    ? "Ends today"
                                                    : `${daysLeft} days left`}
                                        </span>
                                    );
                                })}
                            </div>

                            <span className="dashboard-expiry-link">
                                View holiday balance →
                            </span>
                        </div>
                    </Link>
                )}
            </div>

            {error && (
                <p className="admin-error">{error}</p>
            )}

            <div className="accountant-stat-grid">
                <article className="accountant-stat-card">
                    <span>Available holiday</span>

                    <strong>
                        {loading
                            ? "—"
                            : `${ordinaryHours.toFixed(2)} h`}
                    </strong>

                    <small>Weeks 1–5</small>
                </article>

                <article className="accountant-stat-card">
                    <span>Sixth-week holiday</span>

                    <strong>
                        {loading
                            ? "—"
                            : `${week6Hours.toFixed(2)} h`}
                    </strong>

                    <small>Separate Week 6 account</small>
                </article>

                <article className="accountant-stat-card">
                    <span>Pending requests</span>

                    <strong>
                        {loading ? "—" : pendingRequests.length}
                    </strong>

                    <small>Waiting for review</small>
                </article>

                <article className="accountant-stat-card">
                    <span>All requests</span>

                    <strong>
                        {loading ? "—" : requests.length}
                    </strong>

                    <small>Your request history</small>
                </article>
            </div>

            <section className="accountant-panel">
                <div className="accountant-panel-heading">
                    <div>
                        <p className="eyebrow">UPCOMING HOLIDAY</p>
                        <h3>Your next approved holiday</h3>
                    </div>
                </div>

                {loading ? (
                    <p className="muted-text">Loading...</p>
                ) : nextHoliday ? (
                    <div className="accountant-action-row">
                        <span className="status-dot approved-dot"/>

                        <div>
                            <strong>
                                {formatDate(nextHoliday.startDate)}
                                {" – "}
                                {formatDate(nextHoliday.endDate)}
                            </strong>

                            <small>
                                {nextHoliday.requestedHours.toFixed(2)}
                                {" hours"}
                            </small>
                        </div>

                        <span className="status-pill approved-pill">
                            Approved
                        </span>
                    </div>
                ) : (
                    <p className="muted-text">
                        You don't have any upcoming approved holidays
                    </p>
                )}
            </section>

            <section className="accountant-panel">
                <div className="accountant-panel-heading">
                    <div>
                        <p className="eyebrow">QUICK ACCESS</p>
                        <h3>What would you like to do?</h3>
                    </div>
                </div>

                <div className="admin-quick-links">
                    <Link
                        to="/holiday-requests"
                        className="admin-quick-link"
                    >
                        <strong>Request holiday</strong>
                        <span>Submit a new holiday request</span>
                    </Link>

                    <Link
                        to="/holiday-balance"
                        className="admin-quick-link"
                    >
                        <strong>View holiday balance</strong>
                        <span>See your available holiday hours</span>
                    </Link>

                    <Link
                        to="/calendar"
                        className="admin-quick-link"
                    >
                        <strong>Holiday calendar</strong>
                        <span>See company holidays and planned time off</span>
                    </Link>

                    <Link
                        to="/profile"
                        className="admin-quick-link"
                    >
                        <strong>My profile</strong>
                        <span>View your information</span>
                    </Link>
                </div>
            </section>
        </div>
    );
}

export default Dashboard;