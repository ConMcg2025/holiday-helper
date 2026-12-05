import {NavLink} from "react-router";
function AccountantSidebar() {
    return (
        <aside className="sidebar">
            <div className="sidebar-brand">
                <div className="logo-placeholder">LOGO</div>
                <div className="brand-text">
                    <span>HOLIDAY</span>
                    <strong>HELPER</strong>
                </div>
            </div>

            <div className="sidebar-section">
                <span className="sidebar-label">ACCOUNTANT MENU</span>

                <nav className="sidebar-nav">
                    <NavLink to="/accountant" end className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>
                        <span className="nav-icon">𓀬</span> Overview
                    </NavLink>

                    <NavLink to="/accountant/requests"
                             className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>
                        <span className="nav-icon">𓁉</span> Requests
                    </NavLink>

                    <NavLink to="/accountant/employees"
                             className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>
                        <span className="nav-icon">𓁈</span> Employees
                    </NavLink>

                    <NavLink to="/accountant/resources"
                             className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>
                        <span className="nav-icon">◷</span> Expiring holiday
                    </NavLink>

                    <NavLink to="/accountant/history"
                             className={({isActive}) => isActive ? "nav-link active" : "nav-link"}>
                        <span className="nav-icon">𓀧</span> Activity history
                    </NavLink>

                    <NavLink
                        to="/accountant/calendar"
                        className={({isActive}) =>
                            isActive ? "nav-link active" : "nav-link"
                        }
                    >
                        <span className="nav-icon">𓀡</span>
                        Holiday calendar
                    </NavLink>
                </nav>
            </div>

            <div className="sidebar-footer">
                <span className="sidebar-label">HOLIDAY HELPER</span>
            </div>
        </aside>
    );
}

export default AccountantSidebar;