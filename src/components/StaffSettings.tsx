import {useEffect,useState} from "react";
import {RefreshCw,Users,ShieldCheck,Eye,KeyRound,UserCog} from "lucide-react";
import {supabase} from "../lib/supabase";

type Profile={user_id:string;full_name:string;employee_number:string|null;is_active:boolean;created_at:string;role_code:string|null;role_name:string|null};
type Role={code:string;name:string;description:string|null};
export default function StaffSettings({role}:{role:string}){
 const [profiles,setProfiles]=useState<Profile[]>([]);
 const [roles,setRoles]=useState<Role[]>([]);
 const [loading,setLoading]=useState(true);
 const [saving,setSaving]=useState("");
 const [error,setError]=useState("");
 const [success,setSuccess]=useState("");
 const isAdmin=role==="SUPER_ADMIN";
 const allowed=["DIREKSI","SPI","SUPER_ADMIN"].includes(role);
 async function load(){
  if(!supabase||!allowed)return;
  setLoading(true);setError("");setSuccess("");
  const [p,r]=await Promise.all([
   supabase.rpc("bumd_admin_list_staff"),
   supabase.rpc("bumd_admin_list_roles")
  ]);
  if(p.error||r.error)setError((p.error||r.error)?.message??"Gagal memuat data.");
  else{setProfiles((p.data??[]) as Profile[]);setRoles((r.data??[]) as Role[]);}
  setLoading(false);
 }
 useEffect(()=>{void load()},[]);
 async function changeRole(userId:string,code:string){
  if(!supabase||!isAdmin)return;
  setSaving(userId);setError("");setSuccess("");
  const {error}=await supabase.rpc("bumd_admin_set_user_role",{target_user_id:userId,new_role_code:code});
  if(error)setError(error.message);
  else{setSuccess("Role berhasil diperbarui. Pengguna perlu masuk ulang agar token akses diperbarui.");await load();}
  setSaving("");
 }
 if(!allowed)return <section className="module"><h2>Akses tidak tersedia</h2><p>Pengaturan staf hanya dapat dilihat Direksi, SPI, dan Super Admin.</p></section>;
 return <section className="data-module">
  <div className="notice"><ShieldCheck size={18}/><div><b>Manajemen Pengguna & Hak Akses</b><p>Data staf dan role dikelola dari aplikasi. Perubahan hak akses divalidasi di database dan dicatat dalam audit log.</p></div></div>
  <div className="data-toolbar"><div><b>Daftar staf</b><small>{profiles.length} profil terdaftar</small></div><button className="secondary" onClick={()=>void load()} disabled={loading}><RefreshCw size={15}/> Muat ulang</button></div>
  {error&&<div className="data-error">{error}</div>}
  {success&&<div className="hint">{success}</div>}
  {loading?<div className="table-empty">Memuat daftar staf...</div>:profiles.length===0?<div className="table-empty"><Users/><b>Belum ada profil staf</b><span>Profil muncul setelah akun pengguna dibuat dan dilengkapi.</span></div>:<div className="table-scroll"><table className="data-table"><thead><tr><th>Nama staf</th><th>NIP / Nomor pegawai</th><th>Role aplikasi</th><th>Status</th><th>Bergabung</th></tr></thead><tbody>{profiles.map(p=><tr key={p.user_id}><td><b>{p.full_name}</b></td><td>{p.employee_number||"—"}</td><td>{isAdmin?<select value={p.role_code??""} disabled={saving===p.user_id||!p.is_active} onChange={e=>void changeRole(p.user_id,e.target.value)} aria-label={`Role untuk ${p.full_name}`}><option value="" disabled>Belum ada role</option>{roles.map(r=><option key={r.code} value={r.code}>{r.name}</option>)}</select>:<span>{p.role_name??"Belum diberi role"}</span>}</td><td><span className={p.is_active?"status-active":"status-inactive"}>{p.is_active?"Aktif":"Nonaktif"}</span></td><td>{new Intl.DateTimeFormat("id-ID",{dateStyle:"medium",timeZone:"Asia/Jakarta"}).format(new Date(p.created_at))}</td></tr>)}</tbody></table></div>}
  <div className="data-toolbar"><div><b>Role aplikasi</b><small>{roles.length} role terdaftar</small></div></div>
  <div className="stats">{roles.map(r=><div className="stat" key={r.code}><div><KeyRound size={16}/>{r.name}</div><strong>{r.code}</strong><small>{r.description||"Hak akses sesuai kebijakan aplikasi."}</small></div>)}</div>
  <div className="hint"><Eye size={16}/> {isAdmin?"Perubahan role hanya dapat dilakukan Super Admin. Perubahan berlaku setelah pengguna memperbarui sesi dengan login ulang.":"Mode baca. Hanya Super Admin yang dapat mengubah role."} Pengundangan akun, penonaktifan, dan reset akses akan diaktifkan setelah alur Supabase Auth administratif selesai diuji.</div>
 </section>;
}
