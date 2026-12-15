import {useCallback, useEffect, useState} from "react";
import {apiRequest} from "../../api";

type HolidayType = "Public holiday" | "Company holiday";

type CompanyHoliday = {
    id: string;
    name: string;
    calendarDate: string;
    kind: "PublicHoliday" | "CompanyDayOff";
    isNonWorking: boolean;
};

function getErrorMessage(data: any): string {
    return data?.message || data?.title || "Something went wrong";
}

async function readError(response: Response): Promise<string> {
    const data = await response.json().catch(() => null);
    return getErrorMessage(data);
}

function AdminCompanyCalendar() {
    const [holidays, setHolidays] = useState<CompanyHoliday[]>([]);

    const [name, setName] = useState("");
    const [date, setDate] = useState("");
    const [type, setType] = useState<HolidayType>("Company holiday");

    const [editingId, setEditingId] = useState<string | null>(null);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const loadHolidays = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const response = await apiRequest(
                "/api/admin/non-working-days"
            );

            if (!response.ok) {
                throw new Error(await readError(response));
            }

            const data: CompanyHoliday[] = await response.json();

            setHolidays(data);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Could not load the company calendar:("
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadHolidays();
    }, [loadHolidays]);

    function resetForm() {
        setName("");
        setDate("");
        setType("Company holiday");
        setEditingId(null);
        setError("");
    }

    function editHoliday(holiday: CompanyHoliday) {
        setEditingId(holiday.id);
        setName(holiday.name);
        setDate(holiday.calendarDate);

        setType(
            holiday.kind === "PublicHoliday"
                ? "Public holiday"
                : "Company holiday"
        );

        setError("");
        setSuccess("");
    }

    // Add a new holiday or update an existing one
    async function saveHoliday(
        event: React.FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        setError("");
        setSuccess("");
        setSaving(true);

        try {
            const kind =
                type === "Public holiday"
                    ? "PublicHoliday"
                    : "CompanyDayOff";

            const isEditing = editingId !== null;

            const url = isEditing
                ? `/api/admin/non-working-days/${editingId}`
                : "/api/admin/non-working-days";

            const response = await apiRequest(url, {
                method: isEditing ? "PUT" : "POST",
                body: JSON.stringify(
                    isEditing
                        ? {name: name.trim(), kind}
                        : {
                            calendarDate: date,
                            name: name.trim(),
                            kind,
                        }
                ),
            });

            if (!response.ok) {
                throw new Error(await readError(response));
            }

            setSuccess(
                isEditing
                    ? "Calendar entry updated successfully"
                    : "Calendar entry added successfully:("
            );

            resetForm();

            await loadHolidays();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Could not save the calendar entry:("
            );
        } finally {
            setSaving(false);
        }
    }


    async function deleteHoliday(id: string) {
        const confirmed = window.confirm(
            "Are you sure you want to remove this company calendar entry?"
        );

        if (!confirmed) return;

        setError("");
        setSuccess("");

        try {
            const response = await apiRequest(
                `/api/admin/non-working-days/${id}`,
                {method: "DELETE"}
            );

            if (!response.ok) {
                throw new Error(await readError(response));
            }

            setSuccess("Calendar entry removed successfully!");

            if (editingId === id) {
                resetForm();
            }

            await loadHolidays();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Could not remove the calendar entry:("
            );
        }
    }

    const sortedHolidays = [...holidays].sort((a, b) =>
        a.calendarDate.localeCompare(b.calendarDate)
    );

    return (
        <div className="accountant-page">
            <div className="accountant-page-heading">
                <div>
                    <p className="eyebrow">COMPANYWIDE DAYS OFF</p>

                    <h2>Company calendar</h2>

                    <p className="muted-text">
                        Add and manage official public holidays
                        and company days off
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
                        <p className="eyebrow">
                            {editingId === null
                                ? "ADD HOLIDAY"
                                : "EDIT HOLIDAY"}
                        </p>

                        <h3>
                            {editingId === null
                                ? "Add a company calendar entry"
                                : "Update calendar entry"}
                        </h3>
                    </div>
                </div>

                <form className="admin-form" onSubmit={saveHoliday}>
                    <label>
                        Holiday name

                        <input
                            value={name}
                            onChange={event => setName(event.target.value)}
                            placeholder="Store Bededag?"
                            maxLength={200}
                            required
                        />
                    </label>

                    <label>
                        Date

                        <input
                            type="date"
                            value={date}
                            onChange={event => setDate(event.target.value)}
                            disabled={editingId !== null}
                            required
                        />
                    </label>

                    {editingId !== null && (
                        <p className="muted-text">
                            You can edit the name or type, but not the date of an existing calendar entry
                        </p>
                    )}

                    <label>
                        Type

                        <select
                            value={type}
                            onChange={event =>
                                setType(event.target.value as HolidayType)
                            }
                        >
                            <option value="Public holiday">
                                Public holiday
                            </option>

                            <option value="Company holiday">
                                Company holiday
                            </option>
                        </select>
                    </label>

                    <p className="muted-text">
                        New calendar entries must be future weekdays.
                        Existing entries are managed through versioned
                        database records
                    </p>

                    <div className="admin-form-actions">
                        <button
                            type="submit"
                            className="admin-primary-button"
                            disabled={saving}
                        >
                            {saving
                                ? "Saving..."
                                : editingId === null
                                    ? "Add holiday"
                                    : "Save changes"}
                        </button>

                        {editingId !== null && (
                            <button
                                type="button"
                                className="admin-secondary-button"
                                onClick={resetForm}
                                disabled={saving}
                            >
                                Cancel editing
                            </button>
                        )}
                    </div>
                </form>
            </section>

            <section className="accountant-panel">
                <div className="accountant-panel-heading">
                    <div>
                        <p className="eyebrow">COMPANY CALENDAR</p>

                        <h3>
                            {holidays.length} calendar entries
                        </h3>
                    </div>

                    <button
                        type="button"
                        className="admin-secondary-button"
                        onClick={() => void loadHolidays()}
                        disabled={loading}
                    >
                        Refresh list
                    </button>
                </div>

                {loading ? (
                    <p className="muted-text">
                        Loading company calendar...
                    </p>
                ) : (
                    <div className="table-scroll">
                        <table className="accountant-table">
                            <thead>
                            <tr>
                                <th>Date</th>
                                <th>Name</th>
                                <th>Type</th>
                                <th>Actions</th>
                            </tr>
                            </thead>

                            <tbody>
                            {sortedHolidays.map(holiday => (
                                <tr key={holiday.id}>
                                    <td>
                                        <strong>
                                            {holiday.calendarDate}
                                        </strong>
                                    </td>

                                    <td>{holiday.name}</td>

                                    <td>
                                        {holiday.kind === "PublicHoliday"
                                            ? "Public holiday"
                                            : "Company holiday"}
                                    </td>

                                    <td>
                                        <div className="admin-inline-actions">
                                            <button
                                                type="button"
                                                className="admin-table-button"
                                                onClick={() =>
                                                    editHoliday(holiday)
                                                }
                                            >
                                                Edit
                                            </button>

                                            <button
                                                type="button"
                                                className="admin-table-button danger"
                                                onClick={() =>
                                                    void deleteHoliday(
                                                        holiday.id
                                                    )
                                                }
                                            >
                                                Remove
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}

                            {holidays.length === 0 && (
                                <tr>
                                    <td colSpan={4}>
                                        No company holidays have been registered:(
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

export default AdminCompanyCalendar;

