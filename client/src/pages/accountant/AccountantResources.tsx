import {useEffect, useState} from "react";
import {apiRequest} from "../../api";

type HolidayBalance = {
    employeeUserId: string;
    employeeName: string;
    employeeEmail: string;
    department: string | null;
    accountType: string;
    earningStart: string;
    earningEnd: string;
    usageStart: string;
    usageEnd: string;
    accruedHours: number;
    approvedHours: number;
    reservedHours: number;
    remainingHours: number;
    availableHours: number;
};

type ExpiryItem = {
    id: string;
    employee: string;
    account: string;
    balance: string;
    expiry: string;
    suggestedAction: string;
};

function AccountantResources() {
    const [balances, setBalances] = useState<HolidayBalance[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let cancelled = false;

        async function loadBalances() {
            try {
                setLoading(true);
                setError("");

                const response = await apiRequest(
                    "/api/accountant/employees/holiday-balances"
                );

                if (!response.ok) {
                    throw new Error(
                        "Could not load employee holiday balances"
                    );
                }

                const data: HolidayBalance[] = await response.json();

                if (!cancelled) {
                    setBalances(data);
                }
            } catch (err) {
                if (!cancelled) {
                    setError(
                        err instanceof Error
                            ? err.message
                            : "An unexpected error occurred"
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }

        loadBalances();

        return () => {
            cancelled = true;
        };
    }, []);

    // Only show balances expiring within the next two months
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const twoMonthsFromNow = new Date(today);
    twoMonthsFromNow.setMonth(twoMonthsFromNow.getMonth() + 2);

    function formatDate(date: string) {
        return new Date(`${date}T00:00:00`).toLocaleDateString(
            "en-GB",
            {
                day: "numeric",
                month: "long",
                year: "numeric",
            }
        );
    }

    const expiryItems: ExpiryItem[] = balances
        .filter((balance) => {
            if (balance.remainingHours <= 0 || !balance.usageEnd) {
                return false;
            }

            const expiryDate = new Date(`${balance.usageEnd}T00:00:00`);

            if (Number.isNaN(expiryDate.getTime())) {
                return false;
            }

            return expiryDate >= today && expiryDate <= twoMonthsFromNow;
        })
        .map((balance) => {
            const expiryDate = new Date(`${balance.usageEnd}T00:00:00`);

            const oneMonthFromNow = new Date(today);
            oneMonthFromNow.setMonth(oneMonthFromNow.getMonth() + 1);

            return {
                id: `${balance.employeeUserId}-${balance.accountType}-${balance.usageEnd}`,
                employee: balance.employeeName,
                account: balance.accountType,
                balance: `${balance.remainingHours.toFixed(2)} hours`,
                expiry: formatDate(balance.usageEnd),
                suggestedAction:
                    expiryDate <= oneMonthFromNow
                        ? "Prioritise holiday planning"
                        : "Review planned holiday",
            };
        })
        .sort((a, b) => {
            const dateA = new Date(
                `${balances.find(x => `${x.employeeUserId}-${x.accountType}-${x.usageEnd}` === a.id)?.usageEnd}T00:00:00`
            ).getTime();

            const dateB = new Date(
                `${balances.find(x => `${x.employeeUserId}-${x.accountType}-${x.usageEnd}` === b.id)?.usageEnd}T00:00:00`
            ).getTime();

            return dateA - dateB;
        });

    return (
        <div className="accountant-page">
            <div className="accountant-page-heading">
                <div>
                    <p className="eyebrow">BALANCE FOLLOW-UP</p>
                    <h2>Expiring holiday</h2>
                    <p className="muted-text">
                        Balances approaching their usage deadline
                    </p>
                </div>
            </div>

            <div className="accountant-panel">
                {loading ? (
                    <p className="muted-text">
                        Loading holiday balances...
                    </p>
                ) : error ? (
                    <p className="admin-error">{error}</p>
                ) : expiryItems.length === 0 ? (
                    <p className="muted-text">
                        No holiday balances are due to expire
                        within the next two months
                    </p>
                ) : (
                    <div className="table-scroll">
                        <table className="accountant-table">
                            <thead>
                            <tr>
                                <th>Employee</th>
                                <th>Account</th>
                                <th>Remaining</th>
                                <th>Expiry date</th>
                                <th>Follow-up</th>
                            </tr>
                            </thead>

                            <tbody>
                            {expiryItems.map((item) => (
                                <tr key={item.id}>
                                    <td>
                                        <strong>{item.employee}</strong>
                                    </td>
                                    <td>{item.account}</td>
                                    <td>{item.balance}</td>
                                    <td>
                                            <span className="expiry-date-warning">
                                                {item.expiry}
                                            </span>
                                    </td>
                                    <td>{item.suggestedAction}</td>
                                </tr>
                            ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}

export default AccountantResources;

