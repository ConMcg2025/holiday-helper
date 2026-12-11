
import { useState } from "react";

type HolidayType = "Public holiday" | "Company holiday";

type CompanyHoliday = {
    id: number;
    name: string;
    date: string;
    type: HolidayType;
};

const initialHolidays: CompanyHoliday[] = [
    {
        id: 1,
        name: "New Year's Day",
        date: "2027-01-01",
        type: "Public holiday",
    },
    {
        id: 2,
        name: "Additional company holiday",
        date: "2027-01-06",
        type: "Company holiday",
    },
    {
        id: 3,
        name: "Christmas Day",
        date: "2026-12-25",
        type: "Public holiday",
    },
];

function AdminCompanyCalendar() {
    const [holidays, setHolidays] = useState<CompanyHoliday[]>(initialHolidays);
    const [name, setName] = useState("");
    const [date, setDate] = useState("");
    const [type, setType] = useState<HolidayType>("Company holiday");
    const [editingId, setEditingId] = useState<number | null>(null);
    const [error, setError] = useState("");

    function resetForm() {
        setName("");
        setDate("");
        setType("Company holiday");
        setEditingId(null);
        setError("");
    }

    function saveHoliday(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();

        const duplicate = holidays.some(holiday =>
            holiday.date === date && holiday.id !== editingId
        );

        if (duplicate) {
            setError("There is already a company calendar entry on this date.");
            return;
        }

        if (editingId !== null) {
            setHolidays(current =>
                current.map(holiday =>
                    holiday.id === editingId
                        ? { ...holiday, name: name.trim(), date, type }
                        : holiday
                )
            );
        } else {
            setHolidays(current => [
                ...current,
                {
                    id: Date.now(),
                    name: name.trim(),
                    date,
                    type,
                },
            ]);
        }

        resetForm();
    }

    function editHoliday(holiday: CompanyHoliday) {
        setEditingId(holiday.id);
        setName(holiday.name);
        setDate(holiday.date);
        setType(holiday.type);
        setError("");
    }

    function deleteHoliday(id: number) {
        const confirmed = window.confirm(
            "Are you sure you want to remove this company calendar entry?"
        );

        if (!confirmed) return;

        setHolidays(current =>
            current.filter(holiday => holiday.id !== id)
        );

        if (editingId === id) {
            resetForm();
        }
    }

    const sortedHolidays = [...holidays].sort((a, b) =>
        a.date.localeCompare(b.date)
    );

    return (
        <div className="accountant-page">
            <div className="accountant-page-heading">
                <div>
                    <p className="eyebrow">COMPANYWIDE DAYS OFF</p>
                    <h2>Company calendar</h2>
                    <p className="muted-text">
                        Add holidays (official or company) to the calendar
                    </p>
                </div>
            </div>

            <section className="accountant-panel">
                <div className="accountant-panel-heading">
                    <div>
                        <p className="eyebrow">
                            {editingId === null ? "ADD HOLIDAY" : "EDIT HOLIDAY"}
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
                            placeholder="For example: Store Bededag"
                            required
                        />
                    </label>

                    <label>
                        Date
                        <input
                            type="date"
                            value={date}
                            onChange={event => setDate(event.target.value)}
                            required
                        />
                    </label>

                    <label>
                        Type
                        <select
                            value={type}
                            onChange={event =>
                                setType(event.target.value as HolidayType)
                            }
                        >
                            <option value="Public holiday">Public holiday</option>
                            <option value="Company holiday">Company holiday</option>
                        </select>
                    </label>

                    {error && <p className="admin-error">{error}</p>}

                    <div className="admin-form-actions">
                        <button type="submit" className="admin-primary-button">
                            {editingId === null ? "Add holiday" : "Save changes"}
                        </button>

                        {editingId !== null && (
                            <button
                                type="button"
                                className="admin-secondary-button"
                                onClick={resetForm}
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
                        <h3>{holidays.length} calendar entries</h3>
                    </div>
                </div>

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
                                <td><strong>{holiday.date}</strong></td>
                                <td>{holiday.name}</td>
                                <td>{holiday.type}</td>
                                <td>
                                    <div className="admin-inline-actions">
                                        <button
                                            className="admin-table-button"
                                            onClick={() => editHoliday(holiday)}
                                        >
                                            Edit
                                        </button>
                                        <button
                                            className="admin-table-button danger"
                                            onClick={() => deleteHoliday(holiday.id)}
                                        >
                                            Remove
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}

                        {holidays.length === 0 && (
                            <tr>
                                <td colSpan={4}>No company holidays have been added</td>
                            </tr>
                        )}
                        </tbody>
                    </table>
                </div>
            </section>
        </div>
    );
}

export default AdminCompanyCalendar;
