import { Outlet, useLocation, Link } from "react-router";
import Sidebar from "./Sidebar";
import BrandLogo from "./BrandLogo";
import { clearAuth } from "../api";
function Layout() {
    return (
        <div className="app-layout">
            <Sidebar />

            <div className="main-area">
                <header className="topbar">
                    <div className="page-header">
                        <div className="page-header-brand">
                            <BrandLogo />
                        </div>
                    </div>

                    <div className="user-menu">
                        <div className="user-avatar">𓁷</div>

                        <div className="user-details">
                            <strong>Fake User</strong>
                            <span>Employee</span>
                        </div>

                        <Link
                            to="/login"
                            className="logout-link"
                            onClick={clearAuth}
                        >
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