type Activity = { date: string; actor: string; action: string; employee: string; detail: string; };
const activities: Activity[] = [
    {
        date: "2 Dec 2026 · 09:14",
        actor: "Fake Accountant",
        action: "Viewed request",
        employee: "Harry Potter",
        detail: "Holiday request for 12–16 January 2027"
    },
    {
        date: "1 Dec 2026 · 15:42",
        actor: "System owner",
        action: "Updated company holiday",
        employee: "All employees",
        detail: "Company closure date added"
    },
    {
        date: "30 Nov 2026 · 11:05",
        actor: "Fake Accountant",
        action: "Reviewed transfer request",
        employee: "Karsten Rees",
        detail: "No decision recorded in this sample"
    },
];

function AccountantHistory() {
    return (
        <div className="accountant-page">
            <div className="accountant-page-heading">
                <div><p className="eyebrow">AUDIT TRAIL</p><h2>Activity history</h2><p className="muted-text">Keep track
                    of changes and decisions</p></div>
            </div>
            <div className="accountant-panel">
                <div className="accountant-history-list">
                    {activities.map((activity, index) => <article className="history-item"
                                                                  key={`${activity.date}-${index}`}>
                        <div className="history-date">{activity.date}</div>
                        <div className="history-content"><strong>{activity.action} · {activity.employee}</strong>
                            <p>{activity.detail}</p><small>By {activity.actor}</small></div>
                    </article>)}
                </div>
            </div>
        </div>
    );
}

export default AccountantHistory;
