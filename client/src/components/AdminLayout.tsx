import {Link, Outlet} from "react-router";
import AdminSidebar from "./AdminSidebar";
import BrandLogo from "./BrandLogo";
import {clearAuth, getAuth} from "../api";

function AdminLayout() {
    const auth = getAuth();

    const fullName = auth?.fullName || "Administrator";
    const role = auth?.role || "Admin";

    const initials = fullName
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(part => part.charAt(0).toUpperCase())
        .join("");

    return (
        <div className="app-layout">
            <AdminSidebar/>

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
                            <span>{role === "Admin" ? "Administrator" : role}</span>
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

export default AdminLayout;

