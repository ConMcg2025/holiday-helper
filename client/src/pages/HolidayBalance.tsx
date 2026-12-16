import {useCallback, useEffect, useState} from "react";
import {apiRequest} from "../api";

type HolidayAccount = {
    accountId: string | null;
    accountType: string;
    earningStart: string;
    earningEnd: string;
    usageStart: string;
    usageEnd: string;
    accruedHours: number;
    adjustmentHours: number;
    approvedHours: number;
    reservedHours: number;
    availableHours: number;
};

type BalanceResponse = {
    asOf: string;
    isProjection: boolean;
    accounts: HolidayAccount[];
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

function formatHours(value: number) {
    return `${Number(value || 0).toFixed(2)} hours`;
}

function HolidayBalance() {
    const [balance, setBalance] =
        useState<BalanceResponse | null>(null);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadBalance = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const response = await apiRequest(
                "/api/employee/holiday-balance"
            );

            if (!response.ok) {
                throw new Error(
                    "Could not retrieve your holiday balance :("
                );
            }

            setBalance(await response.json());
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Something went wrong :("
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadBalance();
    }, [loadBalance]);

    const accounts = balance?.accounts ?? [];

    const ordinaryAccounts = accounts.filter(
        x => x.accountType === "Weeks1To5"
    );

    const week6Accounts = accounts.filter(
        x => x.accountType === "Week6"
    );

    function totalAvailable(items: HolidayAccount[]) {
        return items.reduce(
            (total, item) => total + item.availableHours,
            0
        );
    }

    function totalAccrued(items: HolidayAccount[]) {
        return items.reduce(
            (total, item) => total + item.accruedHours,
            0
        );
    }

    function totalReserved(items: HolidayAccount[]) {
        return items.reduce(
            (total, item) => total + item.reservedHours,
            0
        );
    }

    function renderAccounts(
        title: string,
        items: HolidayAccount[]
    ) {
        return (
            <section className="accountant-panel">
                <div className="accountant-panel-heading">
                    <div>
                        <p className="eyebrow">HOLIDAY ACCOUNT</p>
                        <h3>{title}</h3>
                    </div>

                    <strong>
                        {formatHours(totalAvailable(items))}
                    </strong>
                </div>

                {items.length === 0 ? (
                    <p className="muted-text">
                        No holiday accounts available
                    </p>
                ) : (
                    <div className="table-scroll">
                        <table className="accountant-table">
                            <thead>
                            <tr>
                                <th>Earning period</th>
                                <th>Accrued</th>
                                <th>Approved</th>
                                <th>Reserved</th>
                                <th>Available</th>
                                <th>Usage deadline</th>
                            </tr>
                            </thead>

                            <tbody>
                            {items.map((item, index) => (
                                <tr
                                    key={
                                        item.accountId ||
                                        `${item.accountType}-${item.earningStart}-${index}`
                                    }
                                >
                                    <td>
                                        {formatDate(item.earningStart)}
                                        {" – "}
                                        {formatDate(item.earningEnd)}
                                    </td>

                                    <td>
                                        {formatHours(item.accruedHours)}
                                    </td>

                                    <td>
                                        {formatHours(item.approvedHours)}
                                    </td>

                                    <td>
                                        {formatHours(item.reservedHours)}
                                    </td>

                                    <td>
                                        <strong>
                                            {formatHours(item.availableHours)}
                                        </strong>
                                    </td>

                                    <td>
                                        {formatDate(item.usageEnd)}
                                    </td>
                                </tr>
                            ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        );
    }

    return (
        <div className="accountant-page">
            <div className="accountant-page-heading">
                <div>
                    <p className="eyebrow">YOUR HOLIDAY OVERVIEW</p>
                    <h2>My holiday balance</h2>
                    <p className="muted-text">
                        An overview of your holiday balance
                    </p>
                </div>
            </div>

            {error && (
                <p className="admin-error" role="alert">
                    {error}
                </p>
            )}

            {loading ? (
                <p className="muted-text">
                    Calculating your holiday balance...
                </p>
            ) : balance && (
                <>
                    <div className="accountant-stat-grid">
                        <article className="accountant-stat-card">
                            <span>Ordinary holiday available</span>

                            <strong>
                                {formatHours(totalAvailable(ordinaryAccounts))}
                            </strong>

                            <small>Weeks 1–5</small>
                        </article>

                        <article className="accountant-stat-card">
                            <span>Sixth-week available</span>

                            <strong>
                                {formatHours(totalAvailable(week6Accounts))}
                            </strong>

                            <small>
                                {formatHours(totalAccrued(week6Accounts))} accrued in total.
                                Availability depends on the account's usage period.
                            </small>
                        </article>

                        <article className="accountant-stat-card">
                            <span>Ordinary holiday reserved</span>

                            <strong>
                                {formatHours(totalReserved(ordinaryAccounts))}
                            </strong>

                            <small>Pending requests</small>
                        </article>

                        <article className="accountant-stat-card">
                            <span>Sixth-week reserved</span>

                            <strong>
                                {formatHours(totalReserved(week6Accounts))}
                            </strong>

                            <small>Pending requests</small>
                        </article>
                    </div>

                    {renderAccounts("Weeks 1–5", ordinaryAccounts)}

                    {renderAccounts("Week 6", week6Accounts)}

                    <p className="muted-text">
                        Balance calculated as of {formatDate(balance.asOf)}.
                        {balance.isProjection
                            ? " This is a projected balance"
                            : ""}
                    </p>
                </>
            )}
        </div>
    );
}

export default HolidayBalance;