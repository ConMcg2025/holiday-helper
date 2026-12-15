import {Navigate, Outlet} from "react-router";
import {getAuth} from "../api";

type AccountRole = "Employee" | "Accountant" | "Admin";

type ProtectedRouteProps = {
    allowedRoles: AccountRole[];
};

function getHomePage(role: AccountRole) {
    switch (role) {
        case "Admin":
            return "/admin";
        case "Accountant":
            return "/accountant";
        case "Employee":
            return "/dashboard";
    }
}

function ProtectedRoute({allowedRoles}: ProtectedRouteProps) {
    const auth = getAuth();

    // No valid login session: send the user to login
    if (!auth) {
        return <Navigate to="/login" replace/>;
    }

    // Logged in, but the user's role ain't allowed to be here >:(
    if (!allowedRoles.includes(auth.role)) {
        return <Navigate to={getHomePage(auth.role)} replace/>;
    }

    // The user has access to this page
    return <Outlet/>;
}

export default ProtectedRoute;
