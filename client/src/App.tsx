import {Routes, Route, Navigate} from "react-router";

import ProtectedRoute from "./components/ProtectedRoute";

import Layout from "./components/Layout";

import LoginPage from "./pages/LoginPage";
import Dashboard from "./pages/Dashboard";
import HolidayBalance from "./pages/HolidayBalance";
import HolidayRequests from "./pages/HolidayRequests";
import CalendarPage from "./pages/CalendarPage";
import EmployeeProfile from "./pages/EmployeeProfile";

import AccountantLayout from "./components/AccountantLayout";
import AccountantDashboard from "./pages/accountant/AccountantDashboard";
import AccountantRequests from "./pages/accountant/AccountantRequests";
import AccountantEmployees from "./pages/accountant/AccountantEmployees";
import AccountantResources from "./pages/accountant/AccountantResources";
import AccountantHistory from "./pages/accountant/AccountantHistory";

import AdminLayout from "./components/AdminLayout";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminSchedules from "./pages/admin/AdminSchedules";
import AdminCompanyCalendar from "./pages/admin/AdminCompanyCalendar";
import AdminRules from "./pages/admin/AdminRules";

function App() {
    return (
        <Routes>
            <Route path="/login" element={<LoginPage/>}/>

            {/* Employee pages */}
            <Route element={<ProtectedRoute allowedRoles={["Employee"]}/>}>
                <Route element={<Layout/>}>
                    <Route
                        path="/"
                        element={<Navigate to="/dashboard" replace/>}
                    />
                    <Route path="/dashboard" element={<Dashboard/>}/>
                    <Route path="/holiday-balance" element={<HolidayBalance/>}/>
                    <Route path="/holiday-requests" element={<HolidayRequests/>}/>
                    <Route path="/calendar" element={<CalendarPage/>}/>
                    <Route path="/profile" element={<EmployeeProfile/>}/>
                </Route>
            </Route>

            {/* Accountant pages */}
            <Route element={<ProtectedRoute allowedRoles={["Accountant"]}/>}>
                <Route path="/accountant" element={<AccountantLayout/>}>
                    <Route index element={<AccountantDashboard/>}/>
                    <Route path="requests" element={<AccountantRequests/>}/>
                    <Route path="employees" element={<AccountantEmployees/>}/>
                    <Route path="resources" element={<AccountantResources/>}/>
                    <Route path="history" element={<AccountantHistory/>}/>
                    <Route
                        path="calendar"
                        element={<CalendarPage accountantView/>}
                    />
                </Route>
            </Route>

            {/* Admin pages */}
            <Route element={<ProtectedRoute allowedRoles={["Admin"]}/>}>
                <Route path="/admin" element={<AdminLayout/>}>
                    <Route index element={<AdminDashboard/>}/>
                    <Route path="users" element={<AdminUsers/>}/>
                    <Route path="schedules" element={<AdminSchedules/>}/>
                    <Route
                        path="company-calendar"
                        element={<AdminCompanyCalendar/>}
                    />
                    <Route path="rules" element={<AdminRules/>}/>
                </Route>
            </Route>

            {/* Unknown routes */}
            <Route
                path="*"
                element={<h1>404 - Page Not Found</h1>}
            />
        </Routes>
    );
}

export default App;
