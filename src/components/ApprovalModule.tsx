import {useEffect,useState} from "react";
import {supabase} from "../lib/supabase";
type Request={id:string;module_name:string;record_id:string;requested_by:string;assigned_to:string|null;approval_status:string;remarks:string|null;created_at:string};
type Contract={id:string;contract_number:string;contract_status:string;signed_on:string|null};
export default function ApprovalModule({role}:{role:string}){
 const [rows,setRows]=useState<Request[]>([]),[contracts,setContracts]=useState<Record<string,Contract>>({});
 const [loading,setLoading]=useState(true),[error,setError]=useState("");
 async function load(){if(!supabase)return;setLoading(true);setError("");
 const {data,error}=await supabase.schema("approvals").from("approval_requests").select("id,module_name,record_id,requested_by,assigned_to,approval_status,remarks,created_at").order("created_at",{ascending:false});
 if(error){setError(error.message);setLoading(false);return}
 const list=(data??[]) as Request[];setRows(list);
 const ids=[...new Set(list.filter(x=>x.module_name==="LEASE_CONTRACT").map(x=>x.record_id))];
 if(ids.length){const result=await supabase.schema("leasing").from("lease_contracts").select("id,contract_number,contract_status,signed_on").in("id",ids);if(result.error)setError(result.error.message);else setContracts(Object.fromEntries((result.data??[]).map((x:any)=>[x.id,x])))}
 setLoading(false)}
 useEffect(()=>{void load()},[]);
 const pending=rows.filter(x=>x.approval_status==="PENDING");
 return <section className="data-module"><div className="data-toolbar"><div><b>Antrean persetujuan</b><small>{pending.length} permohonan menunggu keputusan</small></div><button className="secondary" onClick={()=>void load()}>Muat ulang</button></div>
 {error&&<div className="data-error">{error}</div>}
 {role!=="SUPER_ADMIN"&&role!=="APPROVER"&&<div className="data-error">Role akun belum memiliki akses ke antrean persetujuan.</div>}
 {loading?<div className="table-empty">Memuat permohonan...</div>:rows.length===0?<div className="table-empty">Belum ada permohonan persetujuan.</div>:<div className="table-scroll"><table className="data-table"><thead><tr><th>Modul</th><th>Nomor / referensi</th><th>Status transaksi</th><th>Status persetujuan</th><th>Pengajuan</th><th>Catatan</th></tr></thead><tbody>{rows.map(r=>{const c=contracts[r.record_id];return <tr key={r.id}><td>{r.module_name==="LEASE_CONTRACT"?"Kontrak Sewa":r.module_name}</td><td>{c?.contract_number??r.record_id.slice(0,8)}</td><td>{c?(c.contract_status==="DRAFT"?"Draft":c.contract_status):"—"}</td><td>{r.approval_status==="PENDING"?"Menunggu":r.approval_status==="APPROVED"?"Disetujui":r.approval_status==="REJECTED"?"Ditolak":r.approval_status}</td><td>{new Date(r.created_at).toLocaleString("id-ID",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Jakarta"})}</td><td>{r.remarks??"—"}</td></tr>})}</tbody></table></div>}
 <p className="form-help">Halaman ini menampilkan antrean dan status permohonan. Tombol keputusan belum diaktifkan sebelum akun pejabat APPROVER terdaftar dan aturan pemisahan pengaju/pemutus diuji. Kontrak tidak dapat aktif hanya karena permohonan dikirim.</p>
 </section>
}