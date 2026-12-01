import { Outlet, useLocation, Link } from "react-router";
import Sidebar from "./Sidebar";

function Layout() {
    const location = useLocation();

    const pageTitles: Record<string, string> = {
        "/dashboard": "Dashboard",
        "/holiday-balance": "My holiday balance",
        "/holiday-requests": "My holiday requests",
        "/calendar": "Holiday calendar",
    };

    const currentTitle =
        pageTitles[location.pathname] ?? "Holiday Helper";

    return (
        <div className="app-layout">
            <Sidebar />

            <div className="main-area">
                <header className="topbar">
                    <div>
                        <span className="topbar-subtitle">
                            HOLIDAY HELPER
                        </span>
                        <h1>{currentTitle}</h1>
                    </div>

                    <div className="user-menu">
                        <div className="user-avatar">U</div>

                        <div className="user-details">
                            <strong>Example User</strong>
                            <span>Employee</span>
                        </div>

                        <Link to="/login" className="logout-link">
                            Log out
                        </Link>
                    </div>
                </header>

                <main className="page-content">
                    <Outlet />
                </main>

                <footer className="app-footer">
                    <span>Business Esbjerg</span>
                    <span>Holiday Helper</span>
                </footer>
            </div>
        </div>
    );
}

export default Layout;