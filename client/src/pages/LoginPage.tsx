
import { useState } from "react";
import windBanner from "../assets/logos/bewind-cover.jpeg";

function LoginPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();

        // Authentication will be connected to the backend later.
        console.log("Login submitted", { email, password });
    }


    return (
        <div className="login-page">

            {/* Full-width Business Esbjerg banner */}
            <div className="login-hero">
                <img
                    src={windBanner}
                    alt="Business Esbjerg wind energy"
                    className="login-banner"
                />
                <div className="login-hero-overlay" />
            </div>

            {/* Login section */}
            <main className="login-main">
                <div className="login-content">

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
                                placeholder="Please enter your password"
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

                <footer className="login-footer">
                    © Business Esbjerg · Holiday Helper
                </footer>
            </main>
        </div>
    );
}

export default LoginPage;
