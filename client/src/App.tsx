import { Routes, Route, Navigate } from "react-router";

import Layout from "./components/Layout";

import LoginPage from "./pages/LoginPage";
import Dashboard from "./pages/Dashboard";
import HolidayBalance from "./pages/HolidayBalance";
import HolidayRequests from "./pages/HolidayRequests";

function App() {
    return (
        <Routes>
            <Route path="/login" element={<LoginPage />} />

            {/* All the pages share the same layout */}
            <Route element={<Layout />}>
                <Route
                    path="/"
                    element={<Navigate to="/dashboard" replace />}
                />

                <Route
                    path="/dashboard"
                    element={<Dashboard />}
                />

                <Route
                    path="/holiday-balance"
                    element={<HolidayBalance />}
                />

                <Route
                    path="/holiday-requests"
                    element={<HolidayRequests />}
                />
            </Route>

            <Route
                path="*"
                element={<h1>404 - Page Not Found</h1>}
            />
        </Routes>
    );
}

export default App;