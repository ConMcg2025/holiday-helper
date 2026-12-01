import { useState } from "react";

function LoginPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();

        // Authentication will be connected to the backend later (for now, "logins" are just logged) 
        console.log("Login submitted", { email, password });
    }

    return (
        <div className="login-page">
            <div className="login-decoration">
                <div className="login-decoration-content">
                    <div className="login-logo-placeholder">
                        LOGO
                    </div>

                    <h1>HOLIDAY HELPER</h1>

                    <p>
                        Holiday management made simple!
                        Keep track of your holiday balance,
                        requests and planned time off
                    </p>

                    <div className="decoration-line" />

                    <span>BUSINESS ESBJERG</span>
                </div>
            </div>

            <div className="login-main">
                <div className="login-card">
                    <div className="login-mobile-logo">
                        LOGO
                    </div>

                    <span className="eyebrow">
                        EMPLOYEE PORTAL
                    </span>

                    <h2>Welcome back</h2>

                    <p className="login-description">
                        Sign in with your Business Esbjerg account
                        to access the holiday management system
                    </p>

                    <form onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label htmlFor="email">
                                Email address
                            </label>

                            <input
                                id="email"
                                type="email"
                                placeholder="example@businessesbjerg.com"
                                value={email}
                                onChange={(event) =>
                                    setEmail(event.target.value)
                                }
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="password">
                                Password
                            </label>

                            <input
                                id="password"
                                type="password"
                                placeholder="Enter your password"
                                value={password}
                                onChange={(event) =>
                                    setPassword(event.target.value)
                                }
                                required
                            />
                        </div>

                        <button type="submit" className="login-button">
                            Sign in
                            <span>→</span>
                        </button>
                    </form>

                    <p className="login-help">
                        Having trouble signing in? Please contact your
                        system administrator
                    </p>
                </div>

                <div className="login-footer">
                    © Business Esbjerg · Holiday Helper
                </div>
            </div>
        </div>
    );
}

export default LoginPage;