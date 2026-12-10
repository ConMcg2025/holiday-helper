import {useState} from "react";

type RequestStatus = "Pending" | "Approved" | "Declined";

type RequestItem = {
    id: number;
    kind: "Holiday" | "Transfer";
    employee: string;
    details: string;
    account: string;
    submitted: string;
    status: RequestStatus;
    declineComment?: string;
};

const initialRequests: RequestItem[] = [
    {
        id: 1,
        kind: "Holiday",
        employee: "Harry Potter",
        details: "12–16 January 2027 · 5 working days · 37.00 hours",
        account: "Weeks 1–5",
        submitted: "1 December 2026",
        status: "Pending",
    },
    {
        id: 2,
        kind: "Holiday",
        employee: "Dolly Parton",
        details: "8–9 February 2027 · 2 working days · 15.00 hours",
        account: "Week 6",
        submitted: "30 November 2026",
        status: "Pending",
    },
    {
        id: 3,
        kind: "Transfer",
        employee: "Karsten Ree",
        details: "Transfer request for 5.00 days",
        account: "Weeks 1–5",
        submitted: "29 November 2026",
        status: "Pending",
    },
    {
        id: 4,
        kind: "Holiday",
        employee: "Mette Blomsterberg",
        details: "21–23 December 2026 · 3 working days · 22.00 hours",
        account: "Weeks 1–5",
        submitted: "27 November 2026",
        status: "Approved",
    },
];

function AccountantRequests() {
    const [requests, setRequests] = useState(initialRequests);

    const [filter, setFilter] = useState<
        "All" | "Holiday" | "Transfer"
    >("All");

    const [declineDrafts, setDeclineDrafts] =
        useState<Record<number, string>>({});

    const [commentErrors, setCommentErrors] =
        useState<Record<number, string>>({});

    function updateStatus(
        id: number,
        status: RequestStatus
    ) {
        setRequests(current =>
            current.map(request =>
                request.id === id
                    ? {
                        ...request,
                        status,
                        declineComment:
                            status === "Declined"
                                ? declineDrafts[id]?.trim()
                                : undefined,
                    }
                    : request
            )
        );

        setCommentErrors(current => ({
            ...current,
            [id]: "",
        }));
    }

    function declineRequest(id: number) {
        if (!declineDrafts[id]?.trim()) {
            setCommentErrors(current => ({
                ...current,
                [id]: "If declining, please provide a comment explaining the reason",
            }));

            return;
        }

        updateStatus(id, "Declined");
    }

    const visibleRequests = requests.filter(
        request =>
            filter === "All" || request.kind === filter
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
                    >
                        {option}
                    </button>
                ))}
            </div>

            <div className="accountant-request-list">
                {visibleRequests.map(request => (
                    <article
                        className="accountant-request-card"
                        key={request.id}
                    >
                        <div className="request-card-top">
                            <span className="request-type">
                                {request.kind} request
                            </span>

                            <span
                                className={`status-pill ${request.status.toLowerCase()}-pill`}
                            >
                                {request.status}
                            </span>
                        </div>

                        <h3>{request.employee}</h3>
                        <p>{request.details}</p>

                        <div className="request-meta">
                            <span>
                                <strong>Account:</strong> {request.account}
                            </span>

                            <span>
                                <strong>Submitted:</strong> {request.submitted}
                            </span>
                        </div>

                        {request.status === "Pending" && (
                            <div className="request-decision">
                                <label htmlFor={`comment-${request.id}`}>
                                    Comment (required when declining)
                                </label>

                                <textarea
                                    id={`comment-${request.id}`}
                                    value={declineDrafts[request.id] ?? ""}
                                    onChange={event => {
                                        setDeclineDrafts(current => ({
                                            ...current,
                                            [request.id]: event.target.value,
                                        }));

                                        setCommentErrors(current => ({
                                            ...current,
                                            [request.id]: "",
                                        }));
                                    }}
                                    placeholder="If declining, please provide a comment explaining the reason"
                                    rows={3}
                                />

                                {commentErrors[request.id] && (
                                    <p className="comment-error" role="alert">
                                        {commentErrors[request.id]}
                                    </p>
                                )}

                                <div className="request-actions">
                                    <button
                                        className="action-button approve-button"
                                        onClick={() =>
                                            updateStatus(request.id, "Approved")
                                        }
                                    >
                                        Approve
                                    </button>

                                    <button
                                        className="action-button decline-button"
                                        onClick={() =>
                                            declineRequest(request.id)
                                        }
                                    >
                                        Decline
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
                    </article>
                ))}

                {visibleRequests.length === 0 && (
                    <p className="muted-text">
                        No requests in this category
                    </p>
                )}
            </div>
        </div>
    );
}

export default AccountantRequests;

