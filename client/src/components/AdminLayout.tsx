import { Link, Outlet, useLocation } from "react-router";
import AdminSidebar from "./AdminSidebar";
import BrandLogo from "./BrandLogo";


function AdminLayout() {
    return (
        <div className="app-layout">
            <AdminSidebar />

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
                            <strong>Fake Admin</strong>
                            <span>System owner</span>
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

export default AdminLayout;
