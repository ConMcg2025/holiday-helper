
import { useState } from "react";

type HolidayRule = {
    id: number;
    account: "Weeks 1–5" | "Week 6";
    accrualRate: number;
    unit: "days" | "hours";
    effectiveFrom: string;
};

const initialRules: HolidayRule[] = [
    {
        id: 1,
        account: "Weeks 1–5",
        accrualRate: 2.08,
        unit: "days",
        effectiveFrom: "2026-01-01",
    },
    {
        id: 2,
        account: "Week 6",
        accrualRate: 3.083,
        unit: "hours",
        effectiveFrom: "2026-01-01",
    },
];

function AdminRules() {
    const [rules, setRules] = useState<HolidayRule[]>(initialRules);
    const [account, setAccount] =
        useState<HolidayRule["account"]>("Weeks 1–5");
    const [accrualRate, setAccrualRate] = useState("2.08");
    const [effectiveFrom, setEffectiveFrom] = useState("");
    const [error, setError] = useState("");

    function addRule(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();

        const rate = Number(accrualRate);

        if (!Number.isFinite(rate) || rate <= 0) {
            setError("Enter a valid accrual rate greater than zero.");
            return;
        }

        if (!effectiveFrom) {
            setError("Choose an effective date.");
            return;
        }

        const unit = account === "Weeks 1–5" ? "days" : "hours";

        const duplicate = rules.some(rule =>
            rule.account === account &&
            rule.effectiveFrom === effectiveFrom
        );

        if (duplicate) {
            setError("A rule for this account already exists on that date.");
            return;
        }

        setRules(current => [
            ...current,
            {
                id: Date.now(),
                account,
                accrualRate: rate,
                unit,
                effectiveFrom,
            },
        ]);

        setEffectiveFrom("");
        setError("");
    }

    const sortedRules = [...rules].sort((a, b) =>
        a.account.localeCompare(b.account) ||
        a.effectiveFrom.localeCompare(b.effectiveFrom)
    );

    return (
        <div className="accountant-page">
            <div className="accountant-page-heading">
                <div>
                    <p className="eyebrow">HOLIDAY CONFIGURATION</p>
                    <h2>Global holiday rules</h2>
                    <p className="muted-text">
                        Configure accrual rates for the two separate holiday accounts.
                    </p>
                </div>
            </div>

            <section className="accountant-panel">
                <div className="accountant-panel-heading">
                    <div>
                        <p className="eyebrow">CURRENT BUSINESS RULES</p>
                        <h3>Accrual settings</h3>
                    </div>
                </div>

                <div className="admin-rule-summary">
                    <div>
                        <strong>Weeks 1–5</strong>
                        <span>2.08 days accrued per month</span>
                        <small>Earning period: September–August</small>
                    </div>

                    <div>
                        <strong>Week 6</strong>
                        <span>3.083 hours accrued per month</span>
                        <small>Earning period: January–December</small>
                    </div>
                </div>
            </section>

            <section className="accountant-panel">
                <div className="accountant-panel-heading">
                    <div>
                        <p className="eyebrow">NEW RULE VERSION</p>
                        <h3>Add an accrual rate</h3>
                    </div>
                </div>

                <form className="admin-form" onSubmit={addRule}>
                    <label>
                        Holiday account
                        <select
                            value={account}
                            onChange={event => {
                                const nextAccount =
                                    event.target.value as HolidayRule["account"];

                                setAccount(nextAccount);
                                setAccrualRate(
                                    nextAccount === "Weeks 1–5" ? "2.08" : "3.083"
                                );
                            }}
                        >
                            <option value="Weeks 1–5">Weeks 1–5</option>
                            <option value="Week 6">Week 6</option>
                        </select>
                    </label>

                    <label>
                        Accrual per month ({account === "Weeks 1–5" ? "days" : "hours"})
                        <input
                            type="number"
                            min="0.01"
                            step="0.001"
                            value={accrualRate}
                            onChange={event => setAccrualRate(event.target.value)}
                            required
                        />
                    </label>

                    <label>
                        Effective from
                        <input
                            type="date"
                            value={effectiveFrom}
                            onChange={event => setEffectiveFrom(event.target.value)}
                            required
                        />
                    </label>

                    <p className="muted-text">
                        This creates a new rule version. It should only affect
                        accrual from its effective date and must not recalculate
                        historic transactions.
                    </p>

                    {error && <p className="admin-error">{error}</p>}

                    <div className="admin-form-actions">
                        <button type="submit" className="admin-primary-button">
                            Add rule version
                        </button>
                    </div>
                </form>
            </section>

            <section className="accountant-panel">
                <div className="accountant-panel-heading">
                    <div>
                        <p className="eyebrow">RULE HISTORY</p>
                        <h3>Registered rule versions</h3>
                    </div>
                </div>

                <div className="table-scroll">
                    <table className="accountant-table">
                        <thead>
                        <tr>
                            <th>Account</th>
                            <th>Accrual rate</th>
                            <th>Effective from</th>
                        </tr>
                        </thead>
                        <tbody>
                        {sortedRules.map(rule => (
                            <tr key={rule.id}>
                                <td><strong>{rule.account}</strong></td>
                                <td>
                                    {rule.accrualRate.toFixed(3)} {rule.unit} / month
                                </td>
                                <td>{rule.effectiveFrom}</td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>
            </section>
        </div>
    );
}

export default AdminRules;
