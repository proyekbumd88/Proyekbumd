import {useEffect,useState} from "react";
import type {FormEvent} from "react";
import {supabase} from "../lib/supabase";
type Choice={id:string;label:string};
type Contract={id:string;contract_number:string;parcel_id:string;tenant_id:string;start_date:string;end_date:string;rental_amount:number;billing_frequency:string;deposit_amount:number;contract_status:string;signed_on:string|null};
export default function ContractModule({role}:{role:string}){
 const [rows,setRows]=useState<Contract[]>([]),[parcels,setParcels]=useState<Choice[]>([]),[tenants,setTenants]=useState<Choice[]>([]);
 const [loading,setLoading]=useState(true),[error,setError]=useState(""),[message,setMessage]=useState(""),[formOpen,setFormOpen]=useState(false),[busy,setBusy]=useState(false);
 const [form,setForm]=useState({contract_number:"",parcel_id:"",tenant_id:"",start_date:"",end_date:"",rental_amount:"",billing_frequency:"MONTHLY",deposit_amount:"0",signed_on:""});
 async function load(){if(!supabase)return;setLoading(true);setError("");
 const [a,b,c]=await Promise.all([
 supabase.schema("leasing").from("lease_contracts").select("id,contract_number,parcel_id,tenant_id,start_date,end_date,rental_amount,billing_frequency,deposit_amount,contract_status,signed_on").order("created_at",{ascending:false}),
 supabase.schema("land").from("land_parcels").select("id,parcel_code,parcel_name,legal_status").order("parcel_code"),
 supabase.schema("leasing").from("tenants").select("id,tenant_code,tenant_name").order("tenant_code")
 ]);
 if(a.error)setError(a.error.message);else setRows(a.data??[]);
 if(b.error)setError(v=>v||b.error!.message);else setParcels((b.data??[]).map((x:any)=>({id:x.id,label:x.parcel_code+" — "+x.parcel_name+" ("+x.legal_status+")"})));
 if(c.error)setError(v=>v||c.error!.message);else setTenants((c.data??[]).map((x:any)=>({id:x.id,label:x.tenant_code+" — "+x.tenant_name})));
 setLoading(false)}
 useEffect(()=>{void load()},[]);
 async function submitApproval(id:string){if(!supabase||role!=="SUPER_ADMIN"&&role!=="PERTANAHAN")return;setBusy(true);setError("");setMessage("");
 const {data:userData,error:userError}=await supabase.auth.getUser();
 if(userError||!userData.user){setBusy(false);setError(userError?.message||"Sesi login tidak ditemukan.");return}
 const {data:existing,error:checkError}=await supabase.schema("approvals").from("approval_requests").select("id,approval_status").eq("module_name","LEASE_CONTRACT").eq("record_id",id).eq("approval_status","PENDING").limit(1);
 if(checkError){setBusy(false);setError(checkError.message);return}
 if(existing&&existing.length){setBusy(false);setMessage("Permohonan persetujuan kontrak ini sudah menunggu keputusan.");return}
 const {error}=await supabase.schema("approvals").from("approval_requests").insert({module_name:"LEASE_CONTRACT",record_id:id,requested_by:userData.user.id,approval_status:"PENDING",remarks:"Permohonan pemeriksaan dan persetujuan kontrak sewa."});
 setBusy(false);if(error){setError(error.message);return}setMessage("Kontrak berhasil diajukan untuk persetujuan. Status kontrak tetap DRAFT sampai disetujui pejabat berwenang.");}
 function openForm(){setMessage("");setError("");setForm({contract_number:"",parcel_id:"",tenant_id:"",start_date:"",end_date:"",rental_amount:"",billing_frequency:"MONTHLY",deposit_amount:"0",signed_on:""});setFormOpen(true)}
 async function save(e:FormEvent){e.preventDefault();if(!supabase||role!=="SUPER_ADMIN"&&role!=="PERTANAHAN")return;
 if(form.end_date<form.start_date){setError("Tanggal berakhir tidak boleh sebelum tanggal mulai.");return}
 if(Number(form.rental_amount)<=0||Number(form.deposit_amount)<0){setError("Nilai sewa harus lebih dari nol dan deposit tidak boleh negatif.");return}
 setBusy(true);setError("");setMessage("");
 const payload={contract_number:form.contract_number.trim(),parcel_id:form.parcel_id,tenant_id:form.tenant_id,start_date:form.start_date,end_date:form.end_date,rental_amount:Number(form.rental_amount),billing_frequency:form.billing_frequency,deposit_amount:Number(form.deposit_amount),contract_status:"DRAFT",signed_on:form.signed_on||null};
 const {error}=await supabase.schema("leasing").from("lease_contracts").insert(payload);
 setBusy(false);if(error){setError(error.message);return}setMessage("Draft kontrak berhasil disimpan.");setFormOpen(false);await load()}
 const money=(n:number)=>new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(n);
 const status=(s:string)=>s==="DRAFT"?"Draft":s==="ACTIVE"?"Aktif":s==="EXPIRED"?"Berakhir":s==="TERMINATED"?"Diakhiri":s;
 return <section className="data-module"><div className="data-toolbar"><div><b>Daftar kontrak sewa</b><small>{rows.length} kontrak tercatat</small></div><div><button className="secondary" onClick={()=>void load()}>Muat ulang</button>{(role==="SUPER_ADMIN"||role==="PERTANAHAN")&&<button className="primary compact" onClick={openForm}>＋ Buat kontrak</button>}</div></div>
 {error&&<div className="data-error">{error}</div>}{message&&<div className="data-success">{message}</div>}
 {formOpen&&<form className="data-form" onSubmit={save}><b>Buat draft kontrak sewa</b><div className="form-grid">
 <label>Nomor kontrak *<input required value={form.contract_number} onChange={e=>setForm({...form,contract_number:e.target.value})} placeholder="Contoh: 001/PKS/2026"/></label>
 <label>Bidang tanah *<select required value={form.parcel_id} onChange={e=>setForm({...form,parcel_id:e.target.value})}><option value="">Pilih bidang tanah</option>{parcels.map(x=><option key={x.id} value={x.id}>{x.label}</option>)}</select></label>
 <label>Penyewa *<select required value={form.tenant_id} onChange={e=>setForm({...form,tenant_id:e.target.value})}><option value="">Pilih penyewa</option>{tenants.map(x=><option key={x.id} value={x.id}>{x.label}</option>)}</select></label>
 <label>Tanggal mulai *<input required type="date" value={form.start_date} onChange={e=>setForm({...form,start_date:e.target.value})}/></label>
 <label>Tanggal berakhir *<input required type="date" min={form.start_date||undefined} value={form.end_date} onChange={e=>setForm({...form,end_date:e.target.value})}/></label>
 <label>Nilai sewa per periode (Rp) *<input required min="1" step="1" type="number" value={form.rental_amount} onChange={e=>setForm({...form,rental_amount:e.target.value})}/></label>
 <label>Frekuensi tagihan *<select value={form.billing_frequency} onChange={e=>setForm({...form,billing_frequency:e.target.value})}><option value="MONTHLY">Bulanan</option><option value="QUARTERLY">Triwulanan</option><option value="SEMIANNUAL">Semesteran</option><option value="ANNUAL">Tahunan</option></select></label>
 <label>Uang jaminan (Rp)<input min="0" step="1" type="number" value={form.deposit_amount} onChange={e=>setForm({...form,deposit_amount:e.target.value})}/></label>
 <label>Tanggal tanda tangan<input type="date" value={form.signed_on} onChange={e=>setForm({...form,signed_on:e.target.value})}/></label>
 </div><p className="form-help">Kontrak disimpan sebagai DRAFT. Penyimpanan draft tidak menerbitkan tagihan, mengakui pendapatan, atau membuat jurnal. Aktivasi kontrak memerlukan pemeriksaan dokumen dan persetujuan terpisah.</p><div className="form-actions"><button type="button" className="secondary" onClick={()=>setFormOpen(false)}>Batal</button><button className="primary compact" disabled={busy}>{busy?"Menyimpan...":"Simpan draft"}</button></div></form>}
 {loading?<div className="table-empty">Memuat kontrak...</div>:rows.length===0?<div className="table-empty">Belum ada kontrak. Draft pertama dapat dibuat setelah data tanah dan penyewa tersedia.</div>:<div className="table-scroll"><table className="data-table"><thead><tr><th>Nomor kontrak</th><th>Bidang tanah</th><th>Penyewa</th><th>Masa sewa</th><th>Nilai / periode</th><th>Frekuensi</th><th>Status</th><th>Aksi</th></tr></thead><tbody>{rows.map(r=><tr key={r.id}><td>{r.contract_number}</td><td>{parcels.find(x=>x.id===r.parcel_id)?.label??"—"}</td><td>{tenants.find(x=>x.id===r.tenant_id)?.label??"—"}</td><td>{r.start_date} s.d. {r.end_date}</td><td>{money(Number(r.rental_amount))}</td><td>{r.billing_frequency}</td><td>{status(r.contract_status)}</td><td>{r.contract_status==="DRAFT"&&(role==="SUPER_ADMIN"||role==="PERTANAHAN")?<button className="secondary" disabled={busy} onClick={()=>void submitApproval(r.id)}>Ajukan persetujuan</button>:"—"}</td></tr>)}</tbody></table></div>}</section>
}