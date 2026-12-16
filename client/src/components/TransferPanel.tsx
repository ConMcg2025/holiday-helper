import {useEffect, useState} from "react";
import {apiRequest} from "../api";

type Balance = {accountId:string|null; accountType:string; earningEnd:string; usageStart:string; usageEnd:string; availableHours:number};
type Transfer = {id:string; sourceAccountId:string; accountType:string; usageEnd:string; targetUsageEnd:string; hours:number; agreement:string; status:string; employeeName:string; decisionComment:string|null};
export default function TransferPanel({accountant=false, onChanged}: {accountant?:boolean; onChanged:()=>Promise<void>}) {
    const path = `/api/${accountant ? "accountant" : "employee"}/transfers`;
    const [items,setItems] = useState<Transfer[]>([]);
    const [balances,setBalances] = useState<Balance[]>([]);
    const [source,setSource] = useState("");
    const [hours,setHours] = useState("");
    const [agreement,setAgreement] = useState("");
    const [comments,setComments] = useState<Record<string,string>>({});
    const [error,setError] = useState("");
    const [busy,setBusy] = useState(false);
    async function load() {
        const response = await apiRequest(path);
        if (!response.ok) throw new Error("Could not load transfer requests.");
        setItems(await response.json());
        if (!accountant) {
            const balanceResponse = await apiRequest("/api/employee/holiday-balance");
            if (!balanceResponse.ok) throw new Error("Could not load holiday accounts.");
            const data = await balanceResponse.json();
            setBalances(data.accounts);
        }
    }
    useEffect(()=>{void load().catch(e=>setError(e instanceof Error?e.message:"Could not load transfers."));},[path]);
    async function send(url:string,body:object) {
        setBusy(true);setError("");
        try {
            const response=await apiRequest(url,{method:"POST",body:JSON.stringify(body)});
            if (!response.ok) {const data=await response.json().catch(()=>({}));throw new Error(data.message||"Transfer request failed.");}
            setSource("");setHours("");setAgreement("");await load();await onChanged();
        } catch(e) {setError(e instanceof Error?e.message:"Transfer request failed.");} finally {setBusy(false);}
    }
    const today=new Date().toISOString().slice(0,10);
    const eligible=balances.filter(b=>b.accountId && b.earningEnd<today && b.usageStart<=today && b.usageEnd>=today && b.availableHours>0 && !items.some(t=>t.sourceAccountId===b.accountId && t.status!=="Declined"));
    const selected=eligible.find(b=>b.accountId===source);
    return <section className="accountant-panel">
        <div className="accountant-panel-heading"><h3>Holiday transfer requests</h3></div>
        {error && <p role="alert" className="admin-error">{error}</p>}
        {!accountant && <form className="employee-request-form" onSubmit={e=>{e.preventDefault();void send(path,{sourceAccountId:source,hours:Number(hours),agreement});}}>
            <p>Request a transfer of unused eligible holiday to the next earning period. The accountant must confirm the written agreement and eligibility.</p>
            <label className="form-group" style={{display:"block",marginBottom:12}}>Holiday account <select required value={source} onChange={e=>setSource(e.target.value)}><option value="">Choose account</option>{eligible.map(b=><option key={b.accountId} value={b.accountId!}>{b.accountType} · expires {b.usageEnd} · {b.availableHours} h available</option>)}</select></label>
            <label className="form-group" style={{display:"block",marginBottom:12}}>Hours to transfer <input required type="number" min="0.01" step="0.01" max={selected?.availableHours} value={hours} onChange={e=>setHours(e.target.value)}/></label>
            <label className="form-group" style={{display:"block",marginBottom:12}}>Written agreement / reference <textarea required maxLength={2000} value={agreement} onChange={e=>setAgreement(e.target.value)}/></label>
            <button className="employee-submit-button" type="submit" disabled={busy||!source||Number(hours)<=0||!agreement.trim()}>Request transfer</button>
            {eligible.length===0 && <p>No potentially eligible accounts.</p>}
        </form>}
        {items.length===0 && <p>No transfer requests.</p>}
        {items.map(t=><article key={t.id} style={{padding:12,borderBottom:"1px solid #ddd"}}>
            <strong>{accountant?t.employeeName+": ":""}{t.accountType}</strong> · {t.hours} h · {t.status}
            <p>Expiry: {t.usageEnd} → {t.targetUsageEnd}</p><p>Written agreement: {t.agreement}</p>
            {t.decisionComment && <p>Decision comment: {t.decisionComment}</p>}
            {accountant && t.status==="Pending" && <div className="employee-request-form"><label className="form-group" style={{display:"block",marginBottom:12}}>Decision comment <input maxLength={1000} value={comments[t.id]||""} onChange={e=>setComments(old=>({...old,[t.id]:e.target.value}))}/></label>
                <button className="action-button approve-button" disabled={busy} onClick={()=>void send(`${path}/${t.id}/decision`,{approve:true,comment:comments[t.id]||null})}>Approve transfer</button>
                <button className="action-button decline-button" disabled={busy||!comments[t.id]?.trim()} onClick={()=>void send(`${path}/${t.id}/decision`,{approve:false,comment:comments[t.id]})}>Decline transfer</button></div>}
        </article>)}
    </section>;
}
