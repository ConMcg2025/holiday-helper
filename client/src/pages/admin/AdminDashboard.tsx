
import { Link } from "react-router";

function AdminDashboard() {
    return (
        <div className="accountant-page">
            <div className="accountant-page-heading">
                <div>
                    <p className="eyebrow">SYSTEM ADMINISTRATION</p>
                    <h2>Admin overview</h2>
                    <p className="muted-text">
                        Manage accounts, employee schedules and companywide holiday settings
                    </p>
                </div>
            </div>

            <div className="accountant-stat-grid">
                <div className="accountant-stat-card">
                    <span>Employee accounts</span>
                    <strong>24</strong>
                    <small>Active accounts</small>
                </div>

                <div className="accountant-stat-card">
                    <span>Accountant accounts</span>
                    <strong>1</strong>
                    <small>Separate accountant login</small>
                </div>

                <div className="accountant-stat-card">
                    <span>Admin accounts</span>
                    <strong>1</strong>
                    <small>Separate admin login</small>
                </div>

                <div className="accountant-stat-card">
                    <span>Company holidays</span>
                    <strong>12</strong>
                    <small>Configured dates</small>
                </div>
            </div>

            <section className="accountant-panel">
                <div className="accountant-panel-heading">
                    <div>
                        <p className="eyebrow">ADMINISTRATION</p>
                        <h3>Quick actions</h3>
                    </div>
                </div>

                <div className="admin-quick-links">
                    <Link to="/admin/users" className="admin-quick-link">
                        <strong>Manage users</strong>
                        <span>Create employee and accountant accounts</span>
                    </Link>

                    <Link to="/admin/schedules" className="admin-quick-link">
                        <strong>Manage schedules</strong>
                        <span>View and update employees' working hours</span>
                    </Link>

                    <Link to="/admin/company-calendar" className="admin-quick-link">
                        <strong>Edit company calendar</strong>
                        <span>Add or remove companywide holidays</span>
                    </Link>

                    <Link to="/admin/rules" className="admin-quick-link">
                        <strong>Manage holiday rules</strong>
                        <span>Review accrual rates and effective dates</span>
                    </Link>
                </div>
            </section>
        </div>
    );
}

export default AdminDashboard;
