import { NavLink } from "react-router";

function AdminSidebar() {
    return (
        <aside className="sidebar">
            <div className="sidebar-brand">
                <div className="sidebar-brand-title">
                    HOLIDAY
                    <strong>HELPER</strong>
                </div>
            </div>

            <div className="sidebar-section">
                <span className="sidebar-label">ADMIN MENU</span>

                <nav className="sidebar-nav">
                    <NavLink to="/admin" end className={({ isActive }) =>
                        isActive ? "nav-link active" : "nav-link"
                    }>
                        <span className="nav-icon">⌂</span>
                        Overview
                    </NavLink>

                    <NavLink to="/admin/users" className={({ isActive }) =>
                        isActive ? "nav-link active" : "nav-link"
                    }>
                        <span className="nav-icon">♙</span>
                        User management
                    </NavLink>

                    <NavLink to="/admin/schedules" className={({ isActive }) =>
                        isActive ? "nav-link active" : "nav-link"
                    }>
                        <span className="nav-icon">◷</span>
                        Employee schedules
                    </NavLink>

                    <NavLink to="/admin/company-calendar" className={({ isActive }) =>
                        isActive ? "nav-link active" : "nav-link"
                    }>
                        <span className="nav-icon">▦</span>
                        Company calendar
                    </NavLink>

                    <NavLink to="/admin/rules" className={({ isActive }) =>
                        isActive ? "nav-link active" : "nav-link"
                    }>
                        <span className="nav-icon">⚙</span>
                        Holiday rules
                    </NavLink>
                </nav>
            </div>

            <div className="sidebar-footer">
                <span className="sidebar-label">HOLIDAY HELPER</span>
                <p>System administration</p>
            </div>
        </aside>
    );
}

export default AdminSidebar;
