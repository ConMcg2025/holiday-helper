import {Link, Outlet, useLocation} from "react-router";
import AccountantSidebar from "./AccountantSidebar";
import BrandLogo from "./BrandLogo";
import {clearAuth} from "../api";


function AccountantLayout() {
    return (
        <div className="app-layout">
            <AccountantSidebar/>

            <div className="main-area">
                <header className="topbar">
                    <div className="page-header">
                        <div className="page-header-brand">
                            <BrandLogo/>
                        </div>
                    </div>

                    <div className="user-menu">
                        <div className="user-avatar">𓁷</div>
                        <div className="user-details">
                            <strong>Fake Accountant</strong>
                            <span>Accountant</span>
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

export default AccountantLayout;