import {useCallback, useEffect, useState} from "react";
import {apiRequest} from "../../api";

type Activity = {
    requestId: string;
    employeeUserId: string;

    employeeName: string;
    employeeEmail: string;

    accountType: string;

    startDate: string;
    endDate: string;

    requestedHours: number;
    status: string;

    declineComment: string | null;

    createdAtUtc: string;
    decidedAtUtc: string;

    decidedBy: string;
};

function formatAccount(value: string) {
    switch (value) {
        case "Weeks1To5":
            return "Weeks 1–5";

        case "Week6":
            return "Week 6";

        default:
            return value;
    }
}

function formatDate(value: string) {
    if (!value) return "—";

    const date = new Date(`${value.slice(0, 10)}T12:00:00`);

    return date.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

function formatDateTime(value: string) {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return value;

    return date.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}

function AccountantHistory() {
    const [activities, setActivities] = useState<Activity[]>([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [filter, setFilter] = useState<
        "All" | "Approved" | "Declined"
    >("All");

    const loadHistory = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const response = await apiRequest(
                "/api/accountant/decision-history"
            );

            if (!response.ok) {
                throw new Error(
                    "Could not retrieve accountant decision history"
                );
            }

            const data: Activity[] = await response.json();

            setActivities(data);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Could not load activity history"
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadHistory();
    }, [loadHistory]);

    const filteredActivities = activities.filter(activity =>
        filter === "All" || activity.status === filter
    );

    return (
        <div className="accountant-page">
            <div className="accountant-page-heading">
                <div>
                    <p className="eyebrow">AUDIT TRAIL</p>

                    <h2>Activity history</h2>

                    <p className="muted-text">
                        Review recorded holiday request decisions
                        and the accountants responsible
                    </p>
                </div>
            </div>

            {error && (
                <p className="admin-error" role="alert">
                    {error}
                </p>
            )}

            <div
                className="accountant-filter-row"
                role="group"
                aria-label="Filter activity history"
            >
                {(["All", "Approved", "Declined"] as const).map(option => (
                    <button
                        key={option}
                        type="button"
                        className={
                            filter === option
                                ? "filter-button selected"
                                : "filter-button"
                        }
                        onClick={() => setFilter(option)}
                        aria-pressed={filter === option}
                    >
                        {option}
                    </button>
                ))}
            </div>

            <section className="accountant-panel">
                <div className="accountant-panel-heading">
                    <div>
                        <p className="eyebrow">RECORDED DECISIONS</p>

                        <h3>
                            {loading
                                ? "Loading..."
                                : `${filteredActivities.length} activities`}
                        </h3>
                    </div>
                </div>

                {loading ? (
                    <p className="muted-text">
                        Loading activity history...
                    </p>
                ) : filteredActivities.length > 0 ? (
                    <div className="accountant-history-list">
                        {filteredActivities.map(activity => (
                            <article
                                className="history-item"
                                key={activity.requestId}
                            >
                                <div className="history-date">
                                    {formatDateTime(activity.decidedAtUtc)}
                                </div>

                                <div className="history-content">
                                    <strong>
                                        Holiday request {activity.status.toLowerCase()}
                                        {" · "}
                                        {activity.employeeName}
                                    </strong>

                                    <p>
                                        {formatDate(activity.startDate)}
                                        {" – "}
                                        {formatDate(activity.endDate)}
                                        {" · "}
                                        {formatAccount(activity.accountType)}
                                        {" · "}
                                        {Number(activity.requestedHours).toFixed(2)}
                                        {" hours"}
                                    </p>

                                    <small>
                                        Submitted:{" "}
                                        {formatDateTime(activity.createdAtUtc)}
                                    </small>

                                    <small>
                                        Decision by: {activity.decidedBy}
                                    </small>

                                    {activity.declineComment && (
                                        <p className="decline-comment-display">
                                            <strong>Decline reason:</strong>
                                            {" "}
                                            {activity.declineComment}
                                        </p>
                                    )}
                                </div>

                                <span
                                    className={
                                        activity.status === "Approved"
                                            ? "status-pill approved-pill"
                                            : "status-pill declined-pill"
                                    }
                                >
                                    {activity.status}
                                </span>
                            </article>
                        ))}
                    </div>
                ) : (
                    <p className="muted-text">
                        No recorded decisions match this filter
                    </p>
                )}
            </section>
        </div>
    );
}

export default AccountantHistory;

