import {useCallback, useEffect, useState} from "react";
import {apiRequest} from "../../api";

type RequestStatus = "Pending" | "Approved" | "Declined";
type RequestFilter = "All" | "Holiday" | "Transfer";

type RequestItem = {
    id: string;
    employeeUserId: string;
    employeeName: string;
    employeeEmail: string;
    accountType: string;
    startDate: string;
    endDate: string;
    requestedHours: number;
    status: RequestStatus;
    createdAtUtc: string;
    decidedByUserId: string | null;
    decidedAtUtc: string | null;
    declineComment: string | null;
};

function formatDate(value: string): string {
    if (!value) return "—";

    const date = new Date(`${value.substring(0, 10)}T00:00:00`);

    if (Number.isNaN(date.getTime())) return value;

    return new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
    }).format(date);
}

function formatDateTime(value: string | null): string {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return value;

    return new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    }).format(date);
}

function formatAccount(value: string): string {
    switch (value) {
        case "Weeks1To5":
            return "Weeks 1–5";
        case "Week6":
            return "Week 6";
        default:
            return value;
    }
}

async function readError(
    response: Response,
    fallback: string
): Promise<string> {
    try {
        const body = await response.json();
        return body.message || body.title || fallback;
    } catch {
        return fallback;
    }
}

function AccountantRequests() {
    const [requests, setRequests] = useState<RequestItem[]>([]);

    const [filter, setFilter] =
        useState<RequestFilter>("All");

    const [declineDrafts, setDeclineDrafts] =
        useState<Record<string, string>>({});

    const [commentErrors, setCommentErrors] =
        useState<Record<string, string>>({});

    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [actionError, setActionError] = useState("");

    const [actionId, setActionId] =
        useState<string | null>(null);

    const loadRequests = useCallback(async () => {
        setLoading(true);
        setLoadError("");

        try {
            const response = await apiRequest(
                "/api/accountant/holiday-requests"
            );

            if (!response.ok) {
                throw new Error(
                    await readError(
                        response,
                        "Could not load holiday requests."
                    )
                );
            }

            const data: RequestItem[] = await response.json();
            setRequests(data);
        } catch (error) {
            setLoadError(
                error instanceof Error
                    ? error.message
                    : "An unexpected error occurred while loading requests."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadRequests();
    }, [loadRequests]);

    function updateDraft(requestId: string, value: string) {
        setDeclineDrafts(current => ({
            ...current,
            [requestId]: value,
        }));

        setCommentErrors(current => ({
            ...current,
            [requestId]: "",
        }));

        setActionError("");
    }

    async function approveRequest(request: RequestItem) {
        if (request.status !== "Pending") return;

        setActionId(request.id);
        setActionError("");

        try {
            const response = await apiRequest(
                `/api/accountant/holiday-requests/${request.id}/approve`,
                {
                    method: "POST",
                }
            );

            if (!response.ok) {
                throw new Error(
                    await readError(
                        response,
                        "Could not approve this request."
                    )
                );
            }

            await loadRequests();
        } catch (error) {
            setActionError(
                error instanceof Error
                    ? error.message
                    : "Could not approve this request."
            );
        } finally {
            setActionId(null);
        }
    }

    async function declineRequest(request: RequestItem) {
        const comment = (
            declineDrafts[request.id] ?? ""
        ).trim();

        if (!comment) {
            setCommentErrors(current => ({
                ...current,
                [request.id]:
                    "If declining, please provide a comment explaining the reason.",
            }));

            return;
        }

        if (comment.length > 1000) {
            setCommentErrors(current => ({
                ...current,
                [request.id]:
                    "The comment cannot exceed 1000 characters.",
            }));

            return;
        }

        if (request.status !== "Pending") return;

        setActionId(request.id);
        setActionError("");

        try {
            const response = await apiRequest(
                `/api/accountant/holiday-requests/${request.id}/decline`,
                {
                    method: "POST",
                    body: JSON.stringify({comment}),
                }
            );

            if (!response.ok) {
                throw new Error(
                    await readError(
                        response,
                        "Could not decline this request."
                    )
                );
            }

            await loadRequests();
        } catch (error) {
            setActionError(
                error instanceof Error
                    ? error.message
                    : "Could not decline this request."
            );
        } finally {
            setActionId(null);
        }
    }

    // The current backend provides holiday requests only.
    // Keep the original Transfer filter without showing invented records.
    const visibleRequests = requests.filter(
        () => filter === "All" || filter === "Holiday"
    );

    return (
        <div className="accountant-page">
            <div className="accountant-page-heading">
                <div>
                    <p className="eyebrow">PENDING REQUESTS</p>

                    <h2>Requests</h2>

                    <p className="muted-text">
                        Review holiday requests and transfer requests
                    </p>
                </div>
            </div>

            <div
                className="accountant-filter-row"
                role="group"
                aria-label="Filter requests"
            >
                {(["All", "Holiday", "Transfer"] as const).map(option => (
                    <button
                        key={option}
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

            {actionError && (
                <div className="request-error" role="alert">
                    {actionError}
                </div>
            )}

            {loading && (
                <p className="muted-text">
                    Loading requests...
                </p>
            )}

            {!loading && loadError && (
                <div className="request-error" role="alert">
                    <p>{loadError}</p>

                    <button
                        className="action-button"
                        onClick={() => void loadRequests()}
                    >
                        Try again
                    </button>
                </div>
            )}

            {!loading && !loadError && (
                <div className="accountant-request-list">
                    {visibleRequests.map(request => (
                        <article
                            className="accountant-request-card"
                            key={request.id}
                        >
                            <div className="request-card-top">
                                <span className="request-type">
                                    Holiday request
                                </span>

                                <span
                                    className={`status-pill ${request.status.toLowerCase()}-pill`}
                                >
                                    {request.status}
                                </span>
                            </div>

                            <h3>{request.employeeName}</h3>

                            <p>
                                {formatDate(request.startDate)}
                                {" – "}
                                {formatDate(request.endDate)}
                                {" · "}
                                {Number(request.requestedHours).toFixed(2)}
                                {" hours"}
                            </p>

                            <div className="request-meta">
                                <span>
                                    <strong>Account:</strong>{" "}
                                    {formatAccount(request.accountType)}
                                </span>

                                <span>
                                    <strong>Submitted:</strong>{" "}
                                    {formatDateTime(request.createdAtUtc)}
                                </span>
                            </div>

                            {request.status === "Pending" && (
                                <div className="request-decision">
                                    <label htmlFor={`comment-${request.id}`}>
                                        Comment (required when declining)
                                    </label>

                                    <textarea
                                        id={`comment-${request.id}`}
                                        value={
                                            declineDrafts[request.id] ?? ""
                                        }
                                        onChange={event =>
                                            updateDraft(
                                                request.id,
                                                event.target.value
                                            )
                                        }
                                        placeholder="If declining, please provide a comment explaining the reason"
                                        rows={3}
                                        maxLength={1000}
                                        disabled={actionId !== null}
                                    />

                                    <p className="muted-text">
                                        {
                                            (declineDrafts[request.id] ?? "")
                                                .length
                                        }
                                        /1000 characters
                                    </p>

                                    {commentErrors[request.id] && (
                                        <p
                                            className="comment-error"
                                            role="alert"
                                        >
                                            {commentErrors[request.id]}
                                        </p>
                                    )}

                                    <div className="request-actions">
                                        <button
                                            className="action-button approve-button"
                                            onClick={() =>
                                                void approveRequest(request)
                                            }
                                            disabled={actionId !== null}
                                        >
                                            {actionId === request.id
                                                ? "Processing..."
                                                : "Approve"}
                                        </button>

                                        <button
                                            className="action-button decline-button"
                                            onClick={() =>
                                                void declineRequest(request)
                                            }
                                            disabled={actionId !== null}
                                        >
                                            {actionId === request.id
                                                ? "Processing..."
                                                : "Decline"}
                                        </button>
                                    </div>
                                </div>
                            )}

                            {request.status === "Declined" &&
                                request.declineComment && (
                                    <div className="decline-comment-display">
                                        <strong>Reason for declining</strong>
                                        <p>{request.declineComment}</p>
                                    </div>
                                )}

                            {request.status !== "Pending" && (
                                <div className="request-decision-info">
                                    <p>
                                        Decision date:{" "}
                                        {formatDateTime(request.decidedAtUtc)}
                                    </p>
                                </div>
                            )}
                        </article>
                    ))}

                    {visibleRequests.length === 0 && (
                        <p className="muted-text">
                            {filter === "Transfer"
                                ? "Transfer requests are not available yet."
                                : "No requests in this category"}
                        </p>
                    )}
                </div>
            )}
        </div>
    );
}

export default AccountantRequests;


