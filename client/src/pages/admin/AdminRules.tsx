import {useCallback, useEffect, useState} from "react";
import type {FormEvent} from "react";
import {apiRequest} from "../../api";

type AccountType = "Weeks 1–5" | "Week 6";

type HolidayRule = {
    id: string;
    effectiveFrom: string;
    weeks1To5DaysPerMonth: number;
    week6HoursPerMonth: number;
    fullTimeWeeklyHours: number;
    week6Enabled: boolean;
    weeks1To5EarningStartMonth: number;
    weeks1To5UsageMonths: number;
    week6EarningStartMonth: number;
    week6UsageOffsetMonths: number;
    week6UsageMonths: number;
    mainHolidayWorkingDays: number;
    mainHolidayStartMonth: number;
    mainHolidayEndMonth: number;
    mainHolidayNoticeMonths: number;
    otherHolidayNoticeMonths: number;
    weeks1To5MaxDebtWeeks: number;
    createdAtUtc: string;
};

type CreateHolidayRuleRequest = Omit<
    HolidayRule,
    "id" | "createdAtUtc"
>;

const months = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
];

async function readError(response: Response): Promise<string> {
    const data = await response.json().catch(() => null);

    return (
        data?.message ||
        data?.title ||
        "Something went wrong:("
    );
}

function AdminRules() {
    const [rules, setRules] = useState<HolidayRule[]>([]);
    const [currentRule, setCurrentRule] =
        useState<HolidayRule | null>(null);

    const [account, setAccount] =
        useState<AccountType>("Weeks 1–5");

    const [accrualRate, setAccrualRate] = useState("");

    const [effectiveFrom, setEffectiveFrom] = useState("");

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const loadRules = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const [historyResponse, currentResponse] =
                await Promise.all([
                    apiRequest("/api/admin/holiday-rules"),
                    apiRequest("/api/admin/holiday-rules/current"),
                ]);

            if (!historyResponse.ok) {
                throw new Error(await readError(historyResponse));
            }

            const history: HolidayRule[] =
                await historyResponse.json();

            let current: HolidayRule | null = null;

            if (currentResponse.ok) {
                current = await currentResponse.json();
            } else if (currentResponse.status !== 404) {
                throw new Error(await readError(currentResponse));
            }

            const sorted = [...history].sort(
                (a, b) =>
                    b.effectiveFrom.localeCompare(a.effectiveFrom)
            );

            setRules(sorted);
            setCurrentRule(current);

            if (current) {
                setAccrualRate(
                    String(current.weeks1To5DaysPerMonth)
                );
            }
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Could not load holiday rules:("
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadRules();
    }, [loadRules]);

    function handleAccountChange(nextAccount: AccountType) {
        setAccount(nextAccount);

        const baseRule = rules[0];

        if (baseRule) {
            setAccrualRate(
                String(
                    nextAccount === "Weeks 1–5"
                        ? baseRule.weeks1To5DaysPerMonth
                        : baseRule.week6HoursPerMonth
                )
            );
        }
    }

    async function addRule(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        setError("");
        setSuccess("");

        const rate = Number(accrualRate);

        if (!Number.isFinite(rate) || rate < 0) {
            setError("Enter a valid accrual rate");
            return;
        }

        if (account === "Weeks 1–5" && rate <= 0) {
            setError(
                "Weeks 1–5 accrual must be greater than zero"
            );
            return;
        }

        if (!effectiveFrom) {
            setError("Choose an effective date");
            return;
        }

        const latestRule = rules[0];

        if (!latestRule) {
            setError(
                "There is no existing rule to use as a starting point"
            );
            return;
        }

        if (
            effectiveFrom <=
            new Date().toISOString().slice(0, 10)
        ) {
            setError(
                "Please pick a date in the future for the new rule to take effect"
            );
            return;
        }

        if (effectiveFrom <= latestRule.effectiveFrom) {
            setError(
                `The new rule must start after ${latestRule.effectiveFrom}.`
            );
            return;
        }

        // Copy all existing settings so that changing one
        // accrual rate does not reset the other settings
        const requestBody: CreateHolidayRuleRequest = {
            effectiveFrom,

            weeks1To5DaysPerMonth:
                account === "Weeks 1–5"
                    ? rate
                    : latestRule.weeks1To5DaysPerMonth,

            week6HoursPerMonth:
                account === "Week 6"
                    ? rate
                    : latestRule.week6HoursPerMonth,

            fullTimeWeeklyHours:
            latestRule.fullTimeWeeklyHours,

            week6Enabled:
            latestRule.week6Enabled,

            weeks1To5EarningStartMonth:
            latestRule.weeks1To5EarningStartMonth,

            weeks1To5UsageMonths:
            latestRule.weeks1To5UsageMonths,

            week6EarningStartMonth:
            latestRule.week6EarningStartMonth,

            week6UsageOffsetMonths:
            latestRule.week6UsageOffsetMonths,

            week6UsageMonths:
            latestRule.week6UsageMonths,

            mainHolidayWorkingDays:
            latestRule.mainHolidayWorkingDays,

            mainHolidayStartMonth:
            latestRule.mainHolidayStartMonth,

            mainHolidayEndMonth:
            latestRule.mainHolidayEndMonth,

            mainHolidayNoticeMonths:
            latestRule.mainHolidayNoticeMonths,

            otherHolidayNoticeMonths:
            latestRule.otherHolidayNoticeMonths,

            weeks1To5MaxDebtWeeks:
            latestRule.weeks1To5MaxDebtWeeks,
        };

        setSaving(true);

        try {
            const response = await apiRequest(
                "/api/admin/holiday-rules",
                {
                    method: "POST",
                    body: JSON.stringify(requestBody),
                }
            );

            if (!response.ok) {
                throw new Error(await readError(response));
            }

            setSuccess("New holiday rule version saved successfully");

            setEffectiveFrom("");

            await loadRules();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Could not save the new holiday rule:("
            );
        } finally {
            setSaving(false);
        }
    }

    const weeks1To5Rate =
        currentRule?.weeks1To5DaysPerMonth;

    const week6Rate =
        currentRule?.week6HoursPerMonth;

    return (
        <div className="accountant-page">
            <div className="accountant-page-heading">
                <div>
                    <p className="eyebrow">HOLIDAY CONFIGURATION</p>

                    <h2>Global holiday rules</h2>

                    <p className="muted-text">
                        View current holiday settings and register
                        new accrual rule versions
                    </p>
                </div>
            </div>

            {success && (
                <p className="success-message" role="status">
                    {success}
                </p>
            )}

            {error && (
                <p className="admin-error" role="alert">
                    {error}
                </p>
            )}

            <section className="accountant-panel">
                <div className="accountant-panel-heading">
                    <div>
                        <p className="eyebrow">CURRENT BUSINESS RULES</p>
                        <h3>Accrual settings</h3>
                    </div>
                </div>

                {loading ? (
                    <p className="muted-text">
                        Loading holiday rules...
                    </p>
                ) : currentRule ? (
                    <div className="admin-rule-summary">
                        <div>
                            <strong>Weeks 1–5</strong>

                            <span>
                                {Number(weeks1To5Rate).toFixed(3)}
                                {" "}days accrued per month
                            </span>

                            <small>
                                Earning starts in{" "}
                                {months[currentRule.weeks1To5EarningStartMonth - 1]}
                                {" "}· Usage period:{" "}
                                {currentRule.weeks1To5UsageMonths} months
                            </small>
                        </div>

                        <div>
                            <strong>Week 6</strong>

                            <span>
                                {Number(week6Rate).toFixed(3)}
                                {" "}hours accrued per month
                            </span>

                            <small>
                                {currentRule.week6Enabled
                                    ? `Enabled · Earning starts in ${months[currentRule.week6EarningStartMonth - 1]}`
                                    : "Disabled"}
                            </small>
                        </div>

                        <div>
                            <strong>Standard working hours</strong>

                            <span>
                                {currentRule.fullTimeWeeklyHours} hours per week
                            </span>

                            <small>
                                Maximum Weeks 1–5 debt:{" "}
                                {currentRule.weeks1To5MaxDebtWeeks} weeks
                            </small>
                        </div>
                    </div>
                ) : (
                    <p className="muted-text">
                        No currently applicable holiday rule was found.
                    </p>
                )}

                {currentRule && (
                    <p className="muted-text">
                        Current rules effective from:{" "}
                        <strong>{currentRule.effectiveFrom}</strong>
                    </p>
                )}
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
                            onChange={event =>
                                handleAccountChange(
                                    event.target.value as AccountType
                                )
                            }
                        >
                            <option value="Weeks 1–5">
                                Weeks 1–5
                            </option>

                            <option value="Week 6">
                                Week 6
                            </option>
                        </select>
                    </label>

                    <label>
                        Accrual per month (
                        {account === "Weeks 1–5" ? "days" : "hours"}
                        )

                        <input
                            type="number"
                            min={account === "Weeks 1–5" ? "0.0001" : "0"}
                            step="0.0001"
                            value={accrualRate}
                            onChange={event =>
                                setAccrualRate(event.target.value)
                            }
                            required
                        />
                    </label>

                    <label>
                        Effective from

                        <input
                            type="date"
                            value={effectiveFrom}
                            onChange={event =>
                                setEffectiveFrom(event.target.value)
                            }
                            required
                        />
                    </label>

                    <p className="muted-text">
                        A new version must start after the latest
                        registered rule. All other holiday settings
                        will be carried forward unchanged.
                    </p>

                    <div className="admin-form-actions">
                        <button
                            type="submit"
                            className="admin-primary-button"
                            disabled={saving || loading || rules.length === 0}
                        >
                            {saving
                                ? "Saving..."
                                : "Add rule version"}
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

                {loading ? (
                    <p className="muted-text">
                        Loading rule history...
                    </p>
                ) : (
                    <div className="table-scroll">
                        <table className="accountant-table">
                            <thead>
                            <tr>
                                <th>Effective from</th>
                                <th>Weeks 1–5</th>
                                <th>Week 6</th>
                                <th>Weekly hours</th>
                            </tr>
                            </thead>

                            <tbody>
                            {rules.map(rule => (
                                <tr key={rule.id}>
                                    <td>
                                        <strong>
                                            {rule.effectiveFrom}
                                        </strong>
                                    </td>

                                    <td>
                                        {Number(
                                            rule.weeks1To5DaysPerMonth
                                        ).toFixed(3)} days/month
                                    </td>

                                    <td>
                                        {Number(
                                            rule.week6HoursPerMonth
                                        ).toFixed(3)} hours/month

                                        <small>
                                            {rule.week6Enabled
                                                ? "Enabled"
                                                : "Disabled"}
                                        </small>
                                    </td>

                                    <td>
                                        {rule.fullTimeWeeklyHours} h
                                    </td>
                                </tr>
                            ))}

                            {rules.length === 0 && (
                                <tr>
                                    <td colSpan={4}>
                                        No holiday rules have been registered.
                                    </td>
                                </tr>
                            )}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </div>
    );
}

export default AdminRules;
