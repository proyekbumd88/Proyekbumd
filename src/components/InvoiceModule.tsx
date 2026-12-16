import {useEffect,useState} from "react";
import type {FormEvent} from "react";
import {supabase} from "../lib/supabase";
type Contract={id:string;contract_number:string;tenant_id:string;start_date:string;end_date:string;rental_amount:number;billing_frequency:string;contract_status:string};
type Tenant={id:string;tenant_code:string;tenant_name:string};
type Invoice={id:string;invoice_number:string;contract_id:string;invoice_date:string;due_date:string;subtotal:number;tax_amount:number;total_amount:number;invoice_status:string};
export default function InvoiceModule({role}:{role:string}){
 const [rows,setRows]=useState<Invoice[]>([]),[contracts,setContracts]=useState<Contract[]>([]),[tenants,setTenants]=useState<Tenant[]>([]);
 const [loading,setLoading]=useState(true),[error,setError]=useState(""),[message,setMessage]=useState(""),[open,setOpen]=useState(false),[busy,setBusy]=useState(false);
 const [form,setForm]=useState({contract_id:"",invoice_number:"",invoice_date:new Date().toISOString().slice(0,10),due_date:"",subtotal:"",tax_amount:"0"});
 async function load(){if(!supabase)return;setLoading(true);setError("");
 const [a,b,c]=await Promise.all([
 supabase.schema("leasing").from("lease_invoices").select("id,invoice_number,contract_id,invoice_date,due_date,subtotal,tax_amount,total_amount,invoice_status").order("created_at",{ascending:false}),
 supabase.schema("leasing").from("lease_contracts").select("id,contract_number,tenant_id,start_date,end_date,rental_amount,billing_frequency,contract_status").eq("contract_status","ACTIVE").order("start_date"),
 supabase.schema("leasing").from("tenants").select("id,tenant_code,tenant_name")
 ]);
 if(a.error)setError(a.error.message);else setRows(a.data??[]);
 if(b.error)setError(v=>v||b.error!.message);else setContracts(b.data??[]);
 if(c.error)setError(v=>v||c.error!.message);else setTenants(c.data??[]);
 setLoading(false)}
 useEffect(()=>{void load()},[]);
 function chooseContract(id:string){const c=contracts.find(x=>x.id===id);setForm(v=>({...v,contract_id:id,subtotal:c?String(c.rental_amount):""}))}
 function newInvoice(){setError("");setMessage("");setForm({contract_id:"",invoice_number:"",invoice_date:new Date().toISOString().slice(0,10),due_date:"",subtotal:"",tax_amount:"0"});setOpen(true)}
 async function save(e:FormEvent){e.preventDefault();if(!supabase||role!=="SUPER_ADMIN")return;
 const contract=contracts.find(x=>x.id===form.contract_id);
 if(!contract){setError("Pilih kontrak yang sudah berstatus ACTIVE.");return}
 if(form.due_date<form.invoice_date){setError("Tanggal jatuh tempo tidak boleh sebelum tanggal tagihan.");return}
 const subtotal=Number(form.subtotal),tax=Number(form.tax_amount);
 if(!form.invoice_number.trim()||subtotal<=0||tax!==0){setError("Nomor tagihan wajib diisi, subtotal harus positif, dan pajak sementara harus 0 sampai aturan pajak disahkan.");return}
 setBusy(true);setError("");
 const {error}=await supabase.schema("leasing").from("lease_invoices").insert({invoice_number:form.invoice_number.trim(),contract_id:contract.id,invoice_date:form.invoice_date,due_date:form.due_date,subtotal,tax_amount:0,total_amount:subtotal,invoice_status:"DRAFT"});
 setBusy(false);if(error){setError(error.message);return}
 setMessage("Draft tagihan berhasil disimpan. Belum diterbitkan dan belum membentuk jurnal.");setOpen(false);await load()}
 const money=(n:number)=>new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(n);
 const contractLabel=(id:string)=>{const c=contracts.find(x=>x.id===id);if(!c)return id.slice(0,8);const t=tenants.find(x=>x.id===c.tenant_id);return c.contract_number+" — "+(t?.tenant_name??"Penyewa")};
 return <section className="data-module"><div className="data-toolbar"><div><b>Daftar tagihan sewa</b><small>{rows.length} tagihan tercatat</small></div><div><button className="secondary" onClick={()=>void load()}>Muat ulang</button>{role==="SUPER_ADMIN"&&<button className="primary compact" onClick={newInvoice}>＋ Buat tagihan</button>}</div></div>
 {error&&<div className="data-error">{error}</div>}{message&&<div className="data-success">{message}</div>}
 {open&&<form className="data-form" onSubmit={save}><b>Buat draft tagihan</b><div className="form-grid">
 <label>Kontrak aktif *<select required value={form.contract_id} onChange={e=>chooseContract(e.target.value)}><option value="">Pilih kontrak aktif</option>{contracts.map(c=><option key={c.id} value={c.id}>{c.contract_number} — {tenants.find(t=>t.id===c.tenant_id)?.tenant_name??"Penyewa"} ({c.billing_frequency})</option>)}</select></label>
 <label>Nomor tagihan *<input required value={form.invoice_number} onChange={e=>setForm({...form,invoice_number:e.target.value})} placeholder="INV/2026/0001"/></label>
 <label>Tanggal tagihan *<input required type="date" value={form.invoice_date} onChange={e=>setForm({...form,invoice_date:e.target.value})}/></label>
 <label>Jatuh tempo *<input required type="date" min={form.invoice_date} value={form.due_date} onChange={e=>setForm({...form,due_date:e.target.value})}/></label>
 <label>Subtotal (Rp) *<input required type="number" min="1" step="1" value={form.subtotal} onChange={e=>setForm({...form,subtotal:e.target.value})}/></label>
 <label>Pajak (Rp)<input type="number" value="0" disabled/></label>
 </div><p className="form-help">Hanya kontrak ACTIVE yang dapat dipilih. Draft tagihan tidak diterbitkan, tidak menambah piutang resmi, dan tidak membuat jurnal. Pajak belum dihitung karena jenis transaksi serta perlakuan pajak Perumda harus diverifikasi terlebih dahulu. Periode penagihan belum disimpan terpisah pada struktur tabel saat ini.</p><div className="form-actions"><button type="button" className="secondary" onClick={()=>setOpen(false)}>Batal</button><button className="primary compact" disabled={busy||contracts.length===0}>{busy?"Menyimpan...":"Simpan draft"}</button></div>{contracts.length===0&&<div className="form-help">Belum ada kontrak aktif. Kontrak uji yang tersedia masih DRAFT, sehingga tidak bisa ditagihkan.</div>}</form>}
 {loading?<div className="table-empty">Memuat tagihan...</div>:rows.length===0?<div className="table-empty">Belum ada tagihan tersimpan.</div>:<div className="table-scroll"><table className="data-table"><thead><tr><th>Nomor tagihan</th><th>Kontrak / penyewa</th><th>Tanggal</th><th>Jatuh tempo</th><th>Subtotal</th><th>Pajak</th><th>Total</th><th>Status</th></tr></thead><tbody>{rows.map(r=><tr key={r.id}><td>{r.invoice_number}</td><td>{contractLabel(r.contract_id)}</td><td>{r.invoice_date}</td><td>{r.due_date}</td><td>{money(Number(r.subtotal))}</td><td>{money(Number(r.tax_amount))}</td><td>{money(Number(r.total_amount))}</td><td>{r.invoice_status}</td></tr>)}</tbody></table></div>}</section>
}