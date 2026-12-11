import { NavLink } from "react-router";
function Sidebar() {
    return (
        <aside className="sidebar">
            <div className="sidebar-brand">
                <div className="sidebar-brand-title">
                    HOLIDAY
                    <strong>HELPER</strong>
                </div>
            </div>

            <div className="sidebar-section">
                <span className="sidebar-label">MENU</span>

                <nav className="sidebar-nav">
                    <NavLink
                        to="/dashboard"
                        className={({ isActive }) =>
                            isActive ? "nav-link active" : "nav-link"
                        }
                    >
                        <span className="nav-icon">⌂</span>
                        Dashboard
                    </NavLink>

                    <NavLink
                        to="/holiday-balance"
                        className={({ isActive }) =>
                            isActive ? "nav-link active" : "nav-link"
                        }
                    >
                        <span className="nav-icon">◷</span>
                        My holiday balance
                    </NavLink>

                    <NavLink
                        to="/holiday-requests"
                        className={({ isActive }) =>
                            isActive ? "nav-link active" : "nav-link"
                        }
                    >
                        <span className="nav-icon">▤</span>
                        My requests
                    </NavLink>

                    <NavLink
                        to="/calendar"
                        className={({ isActive }) =>
                            isActive ? "nav-link active" : "nav-link"
                        }
                    >
                        <span className="nav-icon">▦</span>
                        Holiday calendar
                    </NavLink>
                </nav>
            </div>

            <div className="sidebar-footer">
                <span className="sidebar-label">HOLIDAY HELPER</span>
                <p>Holiday Management System</p>
            </div>
        </aside>
    );
}

export default Sidebar;