import {useEffect, useState} from "react";
import {apiRequest} from "../api";

type Holiday = {id:string; startDate:string; endDate:string; status:string; requestedHours:number};
type Cancellation = {id:string; requestId:string; reason:string; status:string; employeeName:string; startDate:string; endDate:string; requestedHours:number; decisionComment:string|null};
export default function CancellationPanel({accountant=false, holidays=[], onChanged}: {accountant?:boolean; holidays?:Holiday[]; onChanged:()=>Promise<void>}) {
    const path = `/api/${accountant ? "accountant" : "employee"}/cancellations`;
    const [items,setItems] = useState<Cancellation[]>([]);
    const [selected,setSelected] = useState("");
    const [reason,setReason] = useState("");
    const [error,setError] = useState("");
    const [busy,setBusy] = useState(false);
    const [comments,setComments] = useState<Record<string,string>>({});
    async function load() {
        const response = await apiRequest(path);
        if (!response.ok) throw new Error("Could not load cancellation requests.");
        setItems(await response.json());
    }
    useEffect(() => {void load().catch(e=>setError(String(e.message)));}, [path]);
    async function send(url:string, body:object) {
        setBusy(true);setError("");
        try {
            const response=await apiRequest(url,{method:"POST",body:JSON.stringify(body)});
            if (!response.ok) {const data=await response.json().catch(()=>({}));throw new Error(data.message || "Request failed.");}
            setSelected("");setReason("");await load();await onChanged();
        } catch(e) {setError(e instanceof Error ? e.message : "Request failed.");} finally {setBusy(false);}
    }
    const today=new Date().toISOString().slice(0,10);
    const eligible=holidays.filter(h=>h.status==="Approved" && h.startDate>today && !items.some(c=>c.requestId===h.id && c.status==="Pending"));
    return <section className="accountant-panel">
        <div className="accountant-panel-heading"><h3>Holiday cancellation requests</h3></div>
        {error && <p role="alert" className="admin-error">{error}</p>}
        {!accountant && <form className="employee-request-form" onSubmit={e=>{e.preventDefault();void send(path,{requestId:selected,reason});}}>
            <label className="form-group" style={{display:"block",marginBottom:12}}>Approved holiday <select required value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Choose holiday</option>{eligible.map(h=><option key={h.id} value={h.id}>{h.startDate} – {h.endDate} ({h.requestedHours} h)</option>)}</select></label>
            <label className="form-group" style={{display:"block",marginBottom:12}}>Cancellation reason <input required maxLength={1000} value={reason} onChange={e=>setReason(e.target.value)}/></label>
            <button className="employee-submit-button" type="submit" disabled={busy || !selected || !reason.trim()}>Request cancellation</button>
        </form>}
        {items.length===0 && <p>No cancellation requests.</p>}
        {items.map(c=><article key={c.id} style={{padding:12,borderBottom:"1px solid #ddd"}}>
            <strong>{accountant ? c.employeeName+": " : ""}{c.startDate} – {c.endDate}</strong> · {c.requestedHours} h · {c.status}
            <p>{c.reason}</p>{c.decisionComment && <p>Decision comment: {c.decisionComment}</p>}
            {accountant && c.status==="Pending" && <div className="employee-request-form"><label className="form-group" style={{display:"block",marginBottom:12}}>Decision comment <input maxLength={1000} value={comments[c.id]||""} onChange={e=>setComments(old=>({...old,[c.id]:e.target.value}))}/></label>
                <button className="action-button approve-button" disabled={busy} onClick={()=>void send(`${path}/${c.id}/decision`,{approve:true,comment:comments[c.id]||null})}>Approve cancellation</button>
                <button className="action-button decline-button" disabled={busy || !comments[c.id]?.trim()} onClick={()=>void send(`${path}/${c.id}/decision`,{approve:false,comment:comments[c.id]})}>Decline cancellation</button></div>}
        </article>)}
    </section>;
}
