type ExpiryItem = { employee: string; account: string; balance: string; expiry: string; suggestedAction: string; };
const expiryItems: ExpiryItem[] = [
    {
        employee: "Harry Potter",
        account: "Weeks 1–5",
        balance: "18.50 hours",
        expiry: "31 December 2026",
        suggestedAction: "Review planned holiday"
    },
    {
        employee: "50 Cent",
        account: "Weeks 1–5",
        balance: "7.40 hours",
        expiry: "31 December 2026",
        suggestedAction: "Check transfer eligibility"
    },
    {
        employee: "Gretha Thunberg",
        account: "Week 6",
        balance: "11.10 hours",
        expiry: "30 April 2027",
        suggestedAction: "Review before expiry"
    },
];

function AccountantResources() {
    return (
        <div className="accountant-page">
            <div className="accountant-page-heading">
                <div><p className="eyebrow">BALANCE FOLLOW-UP</p><h2>Expiring holiday</h2>
                    <p className="muted-text"> Balances approaching their usage deadline</p></div>
            </div>
            <div className="accountant-panel">
                <div className="table-scroll">
                    <table className="accountant-table">
                        <thead>
                        <tr>
                            <th>Employee</th>
                            <th>Account</th>
                            <th>Remaining</th>
                            <th>Expiry date</th>
                            <th>Follow-up</th>
                        </tr>
                        </thead>
                        <tbody>
                        {expiryItems.map(item => <tr key={`${item.employee}-${item.account}`}>
                            <td><strong>{item.employee}</strong></td>
                            <td>{item.account}</td>
                            <td>{item.balance}</td>
                            <td>
    <span className="expiry-date-warning">
        {item.expiry}
    </span></td>
                            <td>{item.suggestedAction}</td>
                        </tr>)}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

export default AccountantResources;
