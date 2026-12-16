import {useState} from "react";
import {useNavigate} from "react-router";
import windBanner from "../assets/logos/bewind-cover.jpeg";
import {API_BASE_URL, saveAuth, type LoginResponse} from "../api";
function LoginPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const navigate = useNavigate();
    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();

        setError("");
        setIsLoading(true);

        try {
            const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    email: email.trim().toLowerCase(),
                    password,
                }),
            });

            if (response.status === 401) {
                setError("Incorrect email or password.");
                return;
            }

            if (!response.ok) {
                const result = await response.json().catch(() => null);
                throw new Error(result?.message || "Login failed. Please try again.");
            }

            const auth = (await response.json()) as LoginResponse;

            saveAuth(auth);

            switch (auth.role) {
                case "Admin":
                    navigate("/admin", {replace: true});
                    break;
                case "Accountant":
                    navigate("/accountant", {replace: true});
                    break;
                case "Employee":
                    navigate("/dashboard", {replace: true});
                    break;
                default:
                    setError("Your account has a weird role");
            }
        } catch (error) {
            setError(
                error instanceof Error
                    ? error.message
                    : "Could not connect to the server"
            );
        } finally {
            setIsLoading(false);
        }
    }

    return (
        <div className="login-page">
            <div className="login-hero">
                <img
                    src={windBanner}
                    alt="Business Esbjerg wind energy"
                    className="login-banner"
                />
                <div className="login-hero-overlay"/>
            </div>

            <main className="login-main">
                <div className="login-content">
                    <span className="eyebrow">EMPLOYEE PORTAL</span>

                    <h2>Welcome back</h2>

                    <p className="login-description">
                        Sign in with your Business Esbjerg account
                        to access the holiday management system
                    </p>

                    <form onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label htmlFor="email">Email address</label>
                            <input
                                id="email"
                                type="email"
                                placeholder="example@businessesbjerg.com"
                                value={email}
                                onChange={event => setEmail(event.target.value)}
                                autoComplete="username"
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="password">Password</label>
                            <input
                                id="password"
                                type="password"
                                placeholder="Please enter your password"
                                value={password}
                                onChange={event => setPassword(event.target.value)}
                                autoComplete="current-password"
                                required
                            />
                        </div>

                        {error && (
                            <p className="admin-error" role="alert">
                                {error}
                            </p>
                        )}

                        <button
                            type="submit"
                            className="login-button"
                            disabled={isLoading}
                        >
                            {isLoading ? "Signing in..." : "Sign in"}
                            {!isLoading && <span>→</span>}
                        </button>
                    </form>

                    <p className="login-help">
                        Having trouble signing in? Please contact your
                        system administrator
                    </p>
                </div>

                <footer className="login-footer">
                    © Business Esbjerg · Holiday Helper
                </footer>
            </main>
        </div>
    );
}
export default LoginPage;
