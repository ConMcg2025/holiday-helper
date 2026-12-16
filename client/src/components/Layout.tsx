import {Link, Outlet} from "react-router";
import Sidebar from "./Sidebar";
import BrandLogo from "./BrandLogo";
import {clearAuth, getAuth} from "../api";

function Layout() {
    const auth = getAuth();

    const fullName = auth?.fullName || "Employee";
    const role = auth?.role || "Employee";

    const initials = fullName
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(part => part.charAt(0).toUpperCase())
        .join("");

    return (
        <div className="app-layout">
            <Sidebar/>

            <div className="main-area">
                <header className="topbar">
                    <div className="page-header">
                        <div className="page-header-brand">
                            <BrandLogo/>
                        </div>
                    </div>

                    <div className="user-menu">
                        <div className="user-avatar">
                            {initials || "𓁷"}
                        </div>

                        <div className="user-details">
                            <strong>{fullName}</strong>
                            <span>{role}</span>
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

export default Layout;