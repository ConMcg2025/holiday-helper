import {Link} from "react-router";
function AccountantDashboard() {
    return (
        <div className="accountant-page">
            <div className="accountant-intro">
                <div>
                    <p className="eyebrow">WORK QUEUE</p>
                    <h2>Welcome back</h2>
                    <p className="muted-text">
                        A quick overview of items that may need your attention
                    </p>
                </div>
            </div>

            <div className="accountant-stat-grid">
                <article className="accountant-stat-card">
                    <span>Pending holiday requests</span>
                    <strong>4</strong>
                    <small>Waiting for a decision</small>
                </article>

                <article className="accountant-stat-card">
                    <span>Transfer requests</span>
                    <strong>1</strong>
                    <small>Written agreement to review</small>
                </article>

                <article className="accountant-stat-card">
                    <span>Employees</span>
                    <strong>38</strong>
                    <small>Active employee accounts</small>
                </article>

                <article className="accountant-stat-card warning-stat">
                    <span>Upcoming expiry</span>
                    <strong>6</strong>
                    <small>Balances to review</small>
                </article>
            </div>

            <section className="accountant-panel">
                <div className="accountant-panel-heading">
                    <div>
                        <p className="eyebrow">TO DO</p>
                        <h3>Needs your attention</h3>
                    </div>
                    <Link to="/accountant/requests" className="text-link">
                        View all requests →
                    </Link>
                </div>

                <div className="accountant-action-list">
                    <div className="accountant-action-row">
                        <span className="status-dot pending-dot"/>
                        <div>
                            <strong>Holiday request · Harry Potter</strong>
                            <small>12–16 January 2027 · Weeks 1–5</small>
                        </div>
                        <span className="status-pill pending-pill">Pending</span>
                    </div>

                    <div className="accountant-action-row">
                        <span className="status-dot pending-dot"/>
                        <div>
                            <strong>Transfer request · Karsten Ree</strong>
                            <small>Up to 5 days · Written agreement attached</small>
                        </div>
                        <span className="status-pill pending-pill">Pending</span>
                    </div>

                    <div className="accountant-action-row">
                        <span className="status-dot warning-dot"/>
                        <div>
                            <strong>Expiry review · 3 employees</strong>
                            <small>Weeks 1–5 balances expire 31 December</small>
                        </div>
                        <Link to="/accountant/resources" className="text-link">
                            Review
                        </Link>
                    </div>
                </div>
            </section>
        </div>
    );
}

export default AccountantDashboard;