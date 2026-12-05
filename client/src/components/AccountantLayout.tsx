import {Link, Outlet, useLocation} from "react-router";
import AccountantSidebar from "./AccountantSidebar";

const pageTitles: Record<string, string> = {
    "/accountant": "Quick overview",
    "/accountant/requests": "Holiday requests",
    "/accountant/employees": "Employees",
    "/accountant/resources": "Expiring holiday",
    "/accountant/history": "Activity history",
    "/accountant/calendar": "Holiday calendar",
};

function AccountantLayout() {
    const location = useLocation();
    const title = pageTitles[location.pathname] ?? "Accountant workspace";

    return (
        <div className="app-layout">
            <AccountantSidebar/>

            <div className="main-area">
                <header className="topbar">
                    <div>
                        <span className="topbar-subtitle">
                            HOLIDAY HELPER · ACCOUNTANT
                        </span>
                        <h1>{title}</h1>
                    </div>

                    <div className="user-menu">
                        <div className="user-avatar">𓁷</div>
                        <div className="user-details">
                            <strong>Fake Accountant</strong>
                            <span>Accountant</span>
                        </div>
                        <Link to="/login" className="logout-link">
                            Log out
                        </Link>
                    </div>
                </header>

                <main className="page-content">
                    <Outlet/>
                </main>

                <footer className="app-footer">
                    <span>Business Esbjerg</span>
                    <span>Holiday Helper</span>
                </footer>
            </div>
        </div>
    );
}
export default AccountantLayout;