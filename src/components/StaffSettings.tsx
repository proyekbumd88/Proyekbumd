import {useEffect,useState} from "react";
import {RefreshCw,Users,ShieldCheck,Eye} from "lucide-react";
import {supabase} from "../lib/supabase";

type Profile={user_id:string;full_name:string;employee_number:string|null;is_active:boolean;created_at:string};
type UserRole={user_id:string;role_id:string;assigned_at:string};
type Role={id:string;code:string;name:string};
export default function StaffSettings({role}:{role:string}){
 const [profiles,setProfiles]=useState<Profile[]>([]);
 const [roles,setRoles]=useState<Role[]>([]);
 const [assignments,setAssignments]=useState<UserRole[]>([]);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");
 const allowed=["DIREKSI","SPI","SUPER_ADMIN"].includes(role);
 async function load(){
  if(!supabase||!allowed)return;
  setLoading(true);setError("");
  const [p,r,u]=await Promise.all([
   supabase.schema("identity").from("user_profiles").select("user_id,full_name,employee_number,is_active,created_at").order("full_name"),
   supabase.schema("identity").from("roles").select("id,code,name").order("name"),
   supabase.schema("identity").from("user_roles").select("user_id,role_id,assigned_at")
  ]);
  const failure=p.error||r.error||u.error;
  if(failure)setError(failure.message);
  else{setProfiles(p.data??[]);setRoles(r.data??[]);setAssignments(u.data??[]);}
  setLoading(false);
 }
 useEffect(()=>{void load()},[]);
 const roleNames=(id:string)=>assignments.filter(a=>a.user_id===id).map(a=>roles.find(r=>r.id===a.role_id)?.name??roles.find(r=>r.id===a.role_id)?.code).filter(Boolean).join(", ")||"Belum diberi role";
 if(!allowed)return <section className="module"><h2>Akses tidak tersedia</h2><p>Pengaturan staf hanya dapat dilihat Direksi, SPI, dan Super Admin.</p></section>;
 return <section className="data-module">
  <div className="notice"><ShieldCheck size={18}/><div><b>Pengaturan Staf dan Hak Akses</b><p>Direksi, SPI, dan Super Admin dapat melihat daftar staf, status akun, serta role aplikasi. Perubahan identitas dan penetapan role harus melalui prosedur administrasi akun yang terkontrol.</p></div></div>
  <div className="data-toolbar"><div><b>Daftar staf</b><small>{profiles.length} profil terdaftar</small></div><button className="secondary" onClick={()=>void load()}><RefreshCw size={15}/> Muat ulang</button></div>
  {error&&<div className="data-error">Gagal memuat data staf: {error}</div>}
  {loading?<div className="table-empty">Memuat daftar staf...</div>:profiles.length===0?<div className="table-empty"><Users/><b>Belum ada profil staf</b><span>Profil akan muncul setelah akun dibuat dan dilengkapi.</span></div>:<div className="table-scroll"><table className="data-table"><thead><tr><th>Nama staf</th><th>NIP / Nomor pegawai</th><th>Role aplikasi</th><th>Status</th><th>Bergabung</th></tr></thead><tbody>{profiles.map(p=><tr key={p.user_id}><td><b>{p.full_name}</b></td><td>{p.employee_number||"—"}</td><td>{roleNames(p.user_id)}</td><td><span className={p.is_active?"status-active":"status-inactive"}>{p.is_active?"Aktif":"Nonaktif"}</span></td><td>{new Intl.DateTimeFormat("id-ID",{dateStyle:"medium",timeZone:"Asia/Jakarta"}).format(new Date(p.created_at))}</td></tr>)}</tbody></table></div>}
  <div className="hint"><Eye size={16}/> Mode saat ini adalah pemantauan baca. Pengelolaan undangan akun, penonaktifan akun, dan perubahan role belum disediakan di halaman ini. Jangan mengubah tabel autentikasi secara manual.</div>
 </section>;
}