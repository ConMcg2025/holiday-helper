import TransferPanel from "../components/TransferPanel";
import CancellationPanel from "../components/CancellationPanel";
import {useCallback, useEffect, useState} from "react";
import {apiRequest} from "../api";

type HolidayRequest = {
    id: string;
    accountType: string;
    startDate: string;
    endDate: string;
    requestedHours: number;
    status: string;
    employeeComment: string | null;
    createdAtUtc: string;
    decidedAtUtc: string | null;
};


type HolidayRequestPreview = {
    accountType: string;
    startDate: string;
    endDate: string;
    requestedHours: number;
    availableHours: number;
    remainingHours: number;
};


function formatDate(value: string) {
    return new Date(`${value.slice(0, 10)}T12:00:00`)
        .toLocaleDateString("en-GB", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
}

function formatAccount(value: string) {
    return value === "Week6" ? "Week 6" : "Weeks 1–5";
}

function statusClass(status: string) {
    switch (status) {
        case "Approved":
            return "approved-pill";
        case "Cancelled":
        case "Declined":
            return "declined-pill";
        default:
            return "pending-pill";
    }
}

function HolidayRequests() {
    const [requests, setRequests] =
        useState<HolidayRequest[]>([]);

    const [accountType, setAccountType] =
        useState("Weeks1To5");

    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");

    const [preview, setPreview] = useState<HolidayRequestPreview | null>(null);
    const [previewLoading, setPreviewLoading] = useState(false);
    const [previewError, setPreviewError] = useState("");

    const [comment, setComment] = useState("");

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const loadRequests = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const response = await apiRequest(
                "/api/employee/holiday-requests"
            );

            if (!response.ok) {
                throw new Error("Could not load your holiday requests:(");
            }

            setRequests(await response.json());
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Could not load requests:("
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadRequests();
    }, [loadRequests]);


    useEffect(() => {
        if (!startDate || !endDate || endDate < startDate) {
            setPreview(null);
            setPreviewError("");
            return;
        }

        let cancelled = false;

        async function loadPreview() {
            setPreviewLoading(true);
            setPreviewError("");
            setPreview(null);

            try {
                const params = new URLSearchParams({
                    accountType,
                    startDate,
                    endDate
                });

                const response = await apiRequest(
                    `/api/employee/holiday-request-preview?${params}`
                );

                const result = await response.json().catch(() => null);

                if (!response.ok) {
                    throw new Error(
                        result?.message ||
                        "Could not calculate your requested hours:("
                    );
                }

                if (!cancelled) {
                    setPreview(result);
                }
            } catch (err) {
                if (!cancelled) {
                    setPreviewError(
                        err instanceof Error
                            ? err.message
                            : "Could not calculate your requested hours:("
                    );
                }
            } finally {
                if (!cancelled) {
                    setPreviewLoading(false);
                }
            }
        }

        void loadPreview();

        return () => {
            cancelled = true;
        };
    }, [accountType, startDate, endDate]);


    async function handleSubmit(
        event: React.FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        setError("");
        setSuccess("");

        if (!startDate || !endDate) {
            setError("Please select both dates");
            return;
        }

        if (endDate < startDate) {
            setError("The end date cannot be before the start date..");
            return;
        }

        setSubmitting(true);

        try {
            const response = await apiRequest(
                "/api/employee/holiday-requests",
                {
                    method: "POST",
                    body: JSON.stringify({
                        accountType,
                        startDate,
                        endDate,
                        employeeComment: comment.trim() || null
                    })
                }
            );

            const result = await response.json().catch(() => null);

            if (!response.ok) {
                throw new Error(
                    result?.message ||
                    "Your holiday request could not be submitted:("
                );
            }

            const warnings: string[] = result.warnings || [];

            setSuccess(
                warnings.length > 0
                    ? `Request submitted. Please note: ${warnings.join(" ")}`
                    : "Your holiday request was submitted successfully"
            );

            setStartDate("");
            setEndDate("");
            setComment("");

            await loadRequests();

        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Something went wrong:("
            );
        } finally {
            setSubmitting(false);
        }
    }

    const pending = requests.filter(
        x => x.status === "Pending"
    ).length;

    const approved = requests.filter(
        x => x.status === "Approved"
    ).length;

    const declined = requests.filter(
        x => x.status === "Declined"
    ).length;

    return (
        <div className="accountant-page">
            <div className="accountant-page-heading">
                <div>
                    <p className="eyebrow">HOLIDAY PLANNING</p>
                    <h2>My holiday requests</h2>
                    <p className="muted-text">
                        Submit a new request or see your previous requests below
                    </p>
                </div>
            </div>

            {error && (
                <p className="admin-error" role="alert">
                    {error}
                </p>
            )}

            {success && (
                <p className="request-success" role="status">
                    {success}
                </p>
            )}

            <div className="accountant-stat-grid">
                <article className="accountant-stat-card">
                    <span>Pending</span>
                    <strong>{loading ? "—" : pending}</strong>
                    <small>Awaiting review</small>
                </article>

                <article className="accountant-stat-card">
                    <span>Approved</span>
                    <strong>{loading ? "—" : approved}</strong>
                    <small>Accepted requests</small>
                </article>

                <article className="accountant-stat-card">
                    <span>Declined</span>
                    <strong>{loading ? "—" : declined}</strong>
                    <small>Declined requests</small>
                </article>

                <article className="accountant-stat-card">
                    <span>Total requests</span>
                    <strong>{loading ? "—" : requests.length}</strong>
                    <small>All your requests</small>
                </article>
            </div>

            <section className="accountant-panel">
                <div className="accountant-panel-heading">
                    <div>
                        <p className="eyebrow">NEW REQUEST</p>
                        <h3>Request holiday</h3>
                    </div>
                </div>

                <form
                    className="employee-request-form"
                    onSubmit={handleSubmit}
                >
                    <div className="form-group">
                        <label htmlFor="accountType">
                            Holiday account
                        </label>

                        <select
                            id="accountType"
                            value={accountType}
                            onChange={e => setAccountType(e.target.value)}
                            required
                        >
                            <option value="Weeks1To5">
                                Weeks 1–5
                            </option>

                            <option value="Week6">
                                Week 6
                            </option>
                        </select>
                    </div>

                    <div className="employee-date-grid">
                        <div className="form-group">
                            <label htmlFor="startDate">
                                First day of holiday
                            </label>

                            <input
                                id="startDate"
                                type="date"
                                value={startDate}
                                min={new Date().toLocaleDateString("en-CA")}
                                onChange={e => setStartDate(e.target.value)}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="endDate">
                                Last day of holiday
                            </label>

                            <input
                                id="endDate"
                                type="date"
                                value={endDate}
                                min={startDate || new Date().toLocaleDateString("en-CA")}
                                onChange={e => setEndDate(e.target.value)}
                                required
                            />
                        </div>
                    </div>

                    {startDate && endDate && (
                        <div className="holiday-request-preview">
                            <div className="holiday-preview-heading">
                                <span>HOLIDAY COST ESTIMATE</span>
                                <small>{formatAccount(accountType)}</small>
                            </div>

                            {previewLoading ? (
                                <p className="muted-text">
                                    Calculating your holiday hours...
                                </p>
                            ) : previewError ? (
                                <p className="admin-error">
                                    {previewError}
                                </p>
                            ) : preview ? (
                                <div className="holiday-preview-grid">
                                    <div>
                                        <span>Available balance</span>
                                        <strong>
                                            {preview.availableHours.toFixed(2)} hours
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Requested hours</span>
                                        <strong>
                                            {preview.requestedHours.toFixed(2)} hours
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Remaining balance</span>
                                        <strong className={
                                            preview.remainingHours < 0
                                                ? "negative-balance"
                                                : "positive-balance"
                                        }>
                                            {preview.remainingHours.toFixed(2)} hours
                                        </strong>
                                    </div>
                                </div>
                            ) : null}
                        </div>
                    )}


                    <div className="form-group">
                        <label htmlFor="employeeComment">
                            Comment (optional)
                        </label>

                        <textarea
                            id="employeeComment"
                            value={comment}
                            onChange={e => setComment(e.target.value)}
                            maxLength={500}
                            rows={4}
                            placeholder="Add any additional information..."
                        />
                    </div>

                    <button
                        type="submit"
                        className="employee-submit-button"
                        disabled={submitting}
                    >
                        {submitting
                            ? "Submitting..."
                            : "Submit holiday request"}
                    </button>
                </form>

                <p className="muted-text">
                    Your requested hours will be calculated using
                    your registered working schedule
                </p>
            </section>

            <CancellationPanel holidays={requests} onChanged={loadRequests}/>
            <TransferPanel onChanged={loadRequests}/>

            <section className="accountant-panel">
                <div className="accountant-panel-heading">
                    <div>
                        <p className="eyebrow">REQUEST HISTORY</p>
                        <h3>Your requests</h3>
                    </div>
                </div>

                {loading ? (
                    <p className="muted-text">
                        Loading your requests...
                    </p>
                ) : requests.length === 0 ? (
                    <p className="muted-text">
                        You haven't submitted any holiday requests yet
                    </p>
                ) : (
                    <div className="table-scroll">
                        <table className="accountant-table">
                            <thead>
                            <tr>
                                <th>Holiday period</th>
                                <th>Account</th>
                                <th>Requested hours</th>
                                <th>Submitted</th>
                                <th>Status</th>
                            </tr>
                            </thead>

                            <tbody>
                            {requests.map(request => (
                                <tr key={request.id}>
                                    <td>
                                        <strong>
                                            {formatDate(request.startDate)}
                                            {" – "}
                                            {formatDate(request.endDate)}
                                        </strong>
                                    </td>

                                    <td>
                                        {formatAccount(request.accountType)}
                                    </td>

                                    <td>
                                        {Number(request.requestedHours).toFixed(2)}
                                    </td>

                                    <td>
                                        {formatDate(request.createdAtUtc)}
                                    </td>

                                    <td>
                                            <span className={`status-pill ${statusClass(request.status)}`}>
                                                {request.status}
                                            </span>
                                    </td>
                                </tr>
                            ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </div>
    );
}

export default HolidayRequests;