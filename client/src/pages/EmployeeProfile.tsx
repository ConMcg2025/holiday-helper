import {useEffect, useState} from "react";
import {apiRequest} from "../api";

type EmployeeProfileData = {
    id: string;
    fullName: string;
    email: string;
    department: string | null;
    employmentStartDate: string;
};

function EmployeeProfile() {
    const [profile, setProfile] =
        useState<EmployeeProfileData | null>(null);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        async function loadProfile() {
            try {
                const response = await apiRequest(
                    "/api/employee/profile"
                );

                if (!response.ok) {
                    const result = await response.json().catch(() => null);

                    throw new Error(
                        result?.message ||
                        `Could not load your profile. Server returned ${response.status}.`
                    );
                }

                setProfile(await response.json());
            } catch (err) {
                setError(
                    err instanceof Error
                        ? err.message
                        : "Something went wrong:("
                );
            } finally {
                setLoading(false);
            }
        }

        void loadProfile();
    }, []);

    function formatDate(value: string) {
        if (!value) return "Not available";

        return new Date(`${value.slice(0, 10)}T12:00:00`)
            .toLocaleDateString("en-GB", {
                day: "numeric",
                month: "long",
                year: "numeric"
            });
    }

    return (
        <div className="accountant-page">
            <div className="accountant-page-heading">
                <div>
                    <p className="eyebrow">PERSONAL INFORMATION</p>
                    <h2>My profile</h2>
                    <p className="muted-text">
                        Your employee information
                    </p>
                </div>
            </div>

            {loading &&
                <p className="muted-text">Loading profile...</p>}

            {error && (
                <p className="admin-error">{error}</p>
            )}

            {profile && (
                <section className="accountant-panel">
                    <div className="accountant-panel-heading">
                        <div>
                            <p className="eyebrow">EMPLOYEE DETAILS</p>
                            <h3>{profile.fullName}</h3>
                        </div>
                    </div>

                    <div className="employee-profile-grid">
                        <div>
                            <span>Full name</span>
                            <strong>{profile.fullName}</strong>
                        </div>

                        <div>
                            <span>Email address</span>
                            <strong>{profile.email}</strong>
                        </div>

                        <div>
                            <span>Department</span>
                            <strong>
                                {profile.department || "Not assigned"}
                            </strong>
                        </div>

                        <div>
                            <span>Employment start date</span>
                            <strong>
                                {formatDate(profile.employmentStartDate)}
                            </strong>
                        </div>

                        <div>
                            <span>Role</span>
                            <strong>Employee</strong>
                        </div>
                    </div>
                </section>
            )}
        </div>
    );
}

export default EmployeeProfile;