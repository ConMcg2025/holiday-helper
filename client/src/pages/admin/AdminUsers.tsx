import { useState } from "react";
import type { FormEvent } from "react";

type AccountRole = "Employee" | "Accountant" | "Admin";

type User = {
    id: number;
    name: string;
    email: string;
    role: AccountRole;
    department: string;
    status: "Active" | "Inactive";
};

const departments = [
    "Fælles",
    "Finance",
    "Communications",
    "Business Development",
];

const initialUsers: User[] = [
    {
        id: 1,
        name: "Harry Potter",
        email: "harry.potter@businessesbjerg.com",
        role: "Employee",
        department: "Fælles",
        status: "Active",
    },
    {
        id: 2,
        name: "Dolly Parton",
        email: "dolly.parton@businessesbjerg.com",
        role: "Employee",
        department: "Fælles",
        status: "Active",
    },
    {
        id: 3,
        name: "Accountant Account",
        email: "accountant@businessesbjerg.com",
        role: "Accountant",
        department: "",
        status: "Active",
    },
    {
        id: 4,
        name: "Admin Account",
        email: "admin@businessesbjerg.com",
        role: "Admin",
        department: "",
        status: "Active",
    },
];

function AdminUsers() {
    const [users, setUsers] = useState<User[]>(initialUsers);
    const [showForm, setShowForm] = useState(false);

    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [role, setRole] = useState<AccountRole>("Employee");
    const [department, setDepartment] = useState("");

    const [error, setError] = useState("");

    function resetForm() {
        setName("");
        setEmail("");
        setRole("Employee");
        setDepartment("");
        setError("");
        setShowForm(false);
    }

    function createUser(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        const cleanEmail = email.trim().toLowerCase();

        if (users.some(user => user.email.toLowerCase() === cleanEmail)) {
            setError("An account with this email already exists");
            return;
        }

        if (role === "Employee" && !department) {
            setError("Please select a department for the employee");
            return;
        }

        const newUser: User = {
            id: Date.now(),
            name: name.trim(),
            email: cleanEmail,
            role,
            department: role === "Employee" ? department : "",
            status: "Active",
        };

        setUsers(current => [...current, newUser]);
        resetForm();
    }

    function toggleStatus(id: number) {
        setUsers(current =>
            current.map(user =>
                user.id === id
                    ? {
                        ...user,
                        status: user.status === "Active" ? "Inactive" : "Active",
                    }
                    : user
            )
        );
    }

    return (
        <div className="accountant-page">
            <div className="accountant-page-heading">
                <div>
                    <p className="eyebrow">USER ADMINISTRATION</p>
                    <h2>User Management</h2>
                    <p className="muted-text">
                        Create and manage accounts for employees, accountants and admins
                    </p>
                </div>

                <button
                    className="admin-primary-button"
                    onClick={() => {
                        if (showForm) {
                            resetForm();
                        } else {
                            setShowForm(true);
                        }
                    }}
                >
                    {showForm ? "Close form" : "+ Create user"}
                </button>
            </div>

            {showForm && (
                <section className="accountant-panel">
                    <div className="accountant-panel-heading">
                        <div>
                            <p className="eyebrow">NEW ACCOUNT</p>
                            <h3>Create a new account</h3>
                        </div>
                    </div>

                    <form className="admin-form" onSubmit={createUser}>
                        <label>
                            Name
                            <input
                                value={name}
                                onChange={event => setName(event.target.value)}
                                placeholder="Full name"
                                required
                            />
                        </label>

                        <label>
                            Organization email
                            <input
                                type="email"
                                value={email}
                                onChange={event => setEmail(event.target.value)}
                                placeholder="name@businessesbjerg.com"
                                pattern=".+@businessesbjerg\.com"
                                title="Use a Business Esbjerg email address"
                                required
                            />
                        </label>

                        <label>
                            Account role
                            <select
                                value={role}
                                onChange={event => {
                                    setRole(event.target.value as AccountRole);
                                    setDepartment("");
                                }}
                            >
                                <option value="Employee">Employee</option>
                                <option value="Accountant">Accountant</option>
                                <option value="Admin">Admin</option>
                            </select>
                        </label>

                        {role === "Employee" && (
                            <label>
                                Department
                                <select
                                    value={department}
                                    onChange={event => setDepartment(event.target.value)}
                                    required
                                >
                                    <option value="">Select department</option>

                                    {departments.map(item => (
                                        <option key={item} value={item}>
                                            {item}
                                        </option>
                                    ))}
                                </select>
                            </label>
                        )}

                        {error && <p className="admin-error">{error}</p>}

                        <p className="muted-text">
                            Each account has one role. To give the same person another
                            role, please create another separate account
                        </p>

                        <div className="admin-form-actions">
                            <button type="submit" className="admin-primary-button">
                                Create account
                            </button>

                            <button
                                type="button"
                                className="admin-secondary-button"
                                onClick={resetForm}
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
                </div>

                <div className="table-scroll">
                    <table className="accountant-table">
                        <thead>
                        <tr>
                            <th>Name</th>
                            <th>Email / login</th>
                            <th>Department</th>
                            <th>Role</th>
                            <th>Status</th>
                            <th>Action</th>
                        </tr>
                        </thead>

                        <tbody>
                        {users.map(user => (
                            <tr key={user.id}>
                                <td>
                                    <strong>{user.name}</strong>
                                </td>

                                <td>{user.email}</td>

                                <td>
                                    {user.department || "—"}
                                </td>

                                <td>{user.role}</td>

                                <td>
                                        <span
                                            className={
                                                user.status === "Active"
                                                    ? "status-pill approved-pill"
                                                    : "status-pill declined-pill"
                                            }
                                        >
                                            {user.status}
                                        </span>
                                </td>

                                <td>
                                    <button
                                        className="admin-table-button"
                                        onClick={() => toggleStatus(user.id)}
                                    >
                                        {user.status === "Active"
                                            ? "Deactivate"
                                            : "Activate"}
                                    </button>
                                </td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>
            </section>
        </div>
    );
}

export default AdminUsers;

