import {useCallback, useEffect, useState} from "react";
import type {FormEvent} from "react";
import {apiRequest} from "../../api";

type AccountRole = "Employee" | "Accountant";

type User = {
    id: string;
    email: string;
    fullName: string;
    department: string | null;
    role: AccountRole;
    employmentStartDate: string;
};

const departments = [
    "Fælles",
    "Finance",
    "Communications",
    "Business Development",
    "Administration",
    "Accounting",
];

const DEFAULT_WORKING_DAYS = [
    {weekday: 1, startTime: "08:00:00", endTime: "16:00:00"},
    {weekday: 2, startTime: "08:00:00", endTime: "16:00:00"},
    {weekday: 3, startTime: "08:00:00", endTime: "16:00:00"},
    {weekday: 4, startTime: "08:00:00", endTime: "16:00:00"},
    {weekday: 5, startTime: "09:00:00", endTime: "14:00:00"},
];

function getTodayDate(): string {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

async function getErrorMessage(response: Response): Promise<string> {
    try {
        const data = await response.json();

        return data.message || data.title || "Something went wrong";
    } catch {
        return "Something went wrong. Please try again";
    }
}

function AdminUsers() {
    const [users, setUsers] = useState<User[]>([]);

    // Page state
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [showForm, setShowForm] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    // Form state
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [role, setRole] = useState<AccountRole>("Employee");
    const [department, setDepartment] = useState("");
    const [employmentStartDate, setEmploymentStartDate] =
        useState(getTodayDate());

    // Retrieve users from the API
    const loadUsers = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const response = await apiRequest("/api/admin/employees");

            if (!response.ok) {
                throw new Error(await getErrorMessage(response));
            }

            const data: User[] = await response.json();

            setUsers(data);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Could not retrieve users."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    // Load users when the page opens
    useEffect(() => {
        void loadUsers();
    }, [loadUsers]);

    // Reset the form
    function resetForm() {
        setName("");
        setEmail("");
        setPassword("");
        setRole("Employee");
        setDepartment("");
        setEmploymentStartDate(getTodayDate());
        setError("");
        setShowForm(false);
    }

    // Create a new account in the database
    async function createUser(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        setError("");
        setSuccess("");

        if (!department) {
            setError("Please select a department");
            return;
        }

        if (password.length < 12) {
            setError("Password must contain at least 12 characters");
            return;
        }

        setSaving(true);

        try {
            const requestBody = {
                email: email.trim().toLowerCase(),
                fullName: name.trim(),
                password,
                role,
                department,
                employmentStartDate,
                workingDays: DEFAULT_WORKING_DAYS,
            };

            const response = await apiRequest(
                "/api/admin/employees",
                {
                    method: "POST",
                    body: JSON.stringify(requestBody),
                }
            );

            if (!response.ok) {
                throw new Error(await getErrorMessage(response));
            }

            // Retrieve the updated list from the database after creating new account
            resetForm();

            await loadUsers();

            setSuccess(
                `${name.trim()} was successfully created as an ${role.toLowerCase()} account`
            );
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Could not create the account"
            );
        } finally {
            setSaving(false);
        }
    }

    return (
        <div className="accountant-page">
            <div className="accountant-page-heading">
                <div>
                    <p className="eyebrow">USER ADMINISTRATION</p>
                    <h2>User Management</h2>
                    <p className="muted-text">
                        Create and manage employee and accountant accounts
                    </p>
                </div>

                <button
                    className="admin-primary-button"
                    onClick={() => {
                        if (showForm) {
                            resetForm();
                        } else {
                            setError("");
                            setSuccess("");
                            setShowForm(true);
                        }
                    }}
                >
                    {showForm ? "Close form" : "+ Create user"}
                </button>
            </div>

            {success && (
                <p className="success-message" role="status">
                    {success}
                </p>
            )}

            {showForm && (
                <section className="accountant-panel">
                    <div className="accountant-panel-heading">
                        <div>
                            <p className="eyebrow">NEW ACCOUNT</p>
                            <h3>Create a new account</h3>
                        </div>
                    </div>

                    <form
                        className="admin-form"
                        onSubmit={createUser}
                    >
                        <label>
                            Full name
                            <input
                                value={name}
                                onChange={event =>
                                    setName(event.target.value)
                                }
                                placeholder="Full name"
                                maxLength={200}
                                required
                            />
                        </label>

                        <label>
                            Email
                            <input
                                type="email"
                                value={email}
                                onChange={event =>
                                    setEmail(event.target.value)
                                }
                                placeholder="name@businessesbjerg.com"
                                pattern=".+@businessesbjerg\.com"
                                title="Please use a Business Esbjerg email address"
                                required
                            />
                        </label>

                        <label>
                            Password
                            <input
                                type="password"
                                value={password}
                                onChange={event =>
                                    setPassword(event.target.value)
                                }
                                placeholder="Password"
                                minLength={8}
                                maxLength={256}
                                required
                            />
                        </label>

                        <label>
                            Account role
                            <select
                                value={role}
                                onChange={event =>
                                    setRole(
                                        event.target.value as AccountRole
                                    )
                                }
                            >
                                <option value="Employee">
                                    Employee
                                </option>
                                <option value="Accountant">
                                    Accountant
                                </option>
                            </select>
                        </label>

                        <label>
                            Department
                            <select
                                value={department}
                                onChange={event =>
                                    setDepartment(event.target.value)
                                }
                                required
                            >
                                <option value="">
                                    Select department
                                </option>

                                {departments.map(item => (
                                    <option key={item} value={item}>
                                        {item}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <label>
                            Employment start date
                            <input
                                type="date"
                                value={employmentStartDate}
                                onChange={event =>
                                    setEmploymentStartDate(
                                        event.target.value
                                    )
                                }
                                required
                            />
                        </label>

                        <div>
                            <p>
                                <strong>Default working schedule</strong>
                            </p>

                            <p className="muted-text">
                                Mon–Thu, 08:00–16:00

                                Fri, 09:00–14:00
                            </p>
                        </div>

                        {error && (
                            <p className="admin-error" role="alert">
                                {error}
                            </p>
                        )}

                        <div className="admin-form-actions">
                            <button
                                type="submit"
                                className="admin-primary-button"
                                disabled={saving}
                            >
                                {saving
                                    ? "Creating account..."
                                    : "Create account"}
                            </button>

                            <button
                                type="button"
                                className="admin-secondary-button"
                                onClick={resetForm}
                                disabled={saving}
                            >
                                Cancel
                            </button>
                        </div>
                    </form>
                </section>
            )}

            <section className="accountant-panel">
                <div className="accountant-panel-heading">
                    <div>
                        <p className="eyebrow">ALL ACCOUNTS</p>
                        <h3>{users.length} accounts</h3>
                    </div>

                    <button
                        className="admin-secondary-button"
                        onClick={() => void loadUsers()}
                        disabled={loading}
                    >
                        Refresh
                    </button>
                </div>

                {loading ? (
                    <p className="muted-text">
                        Loading accounts...
                    </p>
                ) : error && users.length === 0 ? (
                    <p className="admin-error">
                        {error}
                    </p>
                ) : users.length === 0 ? (
                    <p className="muted-text">
                        No employee or accountant accounts found
                    </p>
                ) : (
                    <div className="table-scroll">
                        <table className="accountant-table">
                            <thead>
                            <tr>
                                <th>Name</th>
                                <th>Email / login</th>
                                <th>Department</th>
                                <th>Role</th>
                                <th>Employment start</th>
                            </tr>
                            </thead>

                            <tbody>
                            {users.map(user => (
                                <tr key={user.id}>
                                    <td>
                                        <strong>
                                            {user.fullName}
                                        </strong>
                                    </td>

                                    <td>{user.email}</td>

                                    <td>
                                        {user.department || "—"}
                                    </td>

                                    <td>{user.role}</td>

                                    <td>
                                        {user.employmentStartDate}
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

export default AdminUsers;