import {useEffect,useMemo,useState} from "react";
import {BookOpen} from "lucide-react";
import {supabase} from "../lib/supabase";

type Page="Jurnal Umum"|"Daftar Akun"|"Laporan Keuangan";
type Account={id:string;account_code:string;account_name:string;account_type:string;normal_balance:string;is_postable:boolean;is_active:boolean};
type Period={id:string;period_year:number;period_month:number;starts_on:string;ends_on:string;status:string};
type Entry={id:string;journal_number:string;transaction_date:string;description:string;status:string;period_id:string};
type Line={journal_entry_id:string;account_id:string;debit:number|string;credit:number|string};
const money=(n:number)=>new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(n);
const month=(n:number)=>new Intl.DateTimeFormat("id-ID",{month:"long"}).format(new Date(2026,n-1,1));
export default function FinanceModule({page,role}:{page:Page;role:string}){
 const [accounts,setAccounts]=useState<Account[]>([]),[periods,setPeriods]=useState<Period[]>([]),[entries,setEntries]=useState<Entry[]>([]),[lines,setLines]=useState<Line[]>([]);
 const [loading,setLoading]=useState(true),[error,setError]=useState("");
 const canManage=role==="KEUANGAN";
 async function load(){
  if(!supabase)return;setLoading(true);setError("");
  const [a,p,j,l]=await Promise.all([
   supabase.schema("accounting").from("chart_of_accounts").select("id,account_code,account_name,account_type,normal_balance,is_postable,is_active").order("account_code"),
   supabase.schema("accounting").from("accounting_periods").select("id,period_year,period_month,starts_on,ends_on,status").order("period_year",{ascending:false}).order("period_month",{ascending:false}),
   supabase.schema("accounting").from("journal_entries").select("id,journal_number,transaction_date,description,status,period_id").order("transaction_date",{ascending:false}).limit(500),
   supabase.schema("accounting").from("journal_lines").select("journal_entry_id,account_id,debit,credit").limit(5000)
  ]);
  if(a.error)setError(a.error.message);else setAccounts(a.data??[]);
  if(p.error)setError(v=>v||p.error!.message);else setPeriods(p.data??[]);
  if(j.error)setError(v=>v||j.error!.message);else setEntries(j.data??[]);
  if(l.error)setError(v=>v||l.error!.message);else setLines(l.data??[]);
  setLoading(false);
 }
 useEffect(()=>{void load()},[]);
 const postedIds=useMemo(()=>new Set(entries.filter(e=>e.status==="POSTED").map(e=>e.id)),[entries]);
 const balances=useMemo(()=>{const map=new Map<string,{debit:number;credit:number}>();for(const line of lines){if(!postedIds.has(line.journal_entry_id))continue;const v=map.get(line.account_id)??{debit:0,credit:0};v.debit+=Number(line.debit);v.credit+=Number(line.credit);map.set(line.account_id,v)}return map},[lines,postedIds]);
 const totals=useMemo(()=>{let debit=0,credit=0;for(const v of balances.values()){debit+=v.debit;credit+=v.credit}return{debit,credit}},[balances]);
 const posted=entries.filter(e=>e.status==="POSTED");
 return <section className="data-module">
  <div className="notice"><BookOpen size={18}/><div><b>Standar pencatatan: SAK Entitas Privat (SAK EP)</b><p>SAK EP ditetapkan sebagai dasar desain dan pencatatan akuntansi aplikasi. Pajak mengikuti ketentuan perpajakan Indonesia secara terpisah.</p></div></div>
  <div className="data-toolbar"><div><b>{page==="Jurnal Umum"?"Buku jurnal":page==="Daftar Akun"?"Bagan akun (COA)":"Ringkasan laporan akuntansi"}</b><small>{page==="Jurnal Umum"?entries.length+" jurnal ditemukan":page==="Daftar Akun"?accounts.length+" akun terdaftar":posted.length+" jurnal terposting"}</small></div><div><button className="secondary" onClick={()=>void load()}>Muat ulang</button></div></div>
  {error&&<div className="data-error">Gagal memuat data: {error}</div>}
  {loading?<div className="table-empty">Memuat data akuntansi...</div>:<>
   {page==="Daftar Akun"&&<><div className="form-help">Daftar akun dibaca langsung dari accounting.chart_of_accounts. Penambahan atau perubahan akun belum dibuka sampai struktur COA dan kebijakan otorisasi disahkan.</div>{accounts.length===0?<div className="table-empty">Belum ada akun dalam database. Tidak ada COA contoh yang dimasukkan.</div>:<div className="table-scroll"><table className="data-table"><thead><tr><th>Kode</th><th>Nama akun</th><th>Kelompok</th><th>Saldo normal</th><th>Dapat dibukukan</th><th>Status</th></tr></thead><tbody>{accounts.map(a=><tr key={a.id}><td>{a.account_code}</td><td>{a.account_name}</td><td>{a.account_type}</td><td>{a.normal_balance}</td><td>{a.is_postable?"Ya":"Tidak"}</td><td>{a.is_active?"Aktif":"Nonaktif"}</td></tr>)}</tbody></table></div>}</>}
   {page==="Jurnal Umum"&&<>{periods.length>0&&<div className="form-help">Periode tersedia: {periods.map(p=>month(p.period_month)+" "+p.period_year+" ("+p.status+")").join(" · ")}</div>}{entries.length===0?<div className="table-empty">Belum ada jurnal. Jurnal akan tampil setelah alur pencatatan dan persetujuan diaktifkan.</div>:<div className="table-scroll"><table className="data-table"><thead><tr><th>Nomor jurnal</th><th>Tanggal</th><th>Uraian</th><th>Status</th></tr></thead><tbody>{entries.map(e=><tr key={e.id}><td>{e.journal_number}</td><td>{e.transaction_date}</td><td>{e.description}</td><td>{e.status}</td></tr>)}</tbody></table></div>}</>}
   {page==="Laporan Keuangan"&&<><div className="stats"><div className="stat"><div>Total debit terposting</div><strong>{money(totals.debit)}</strong><small>Hanya jurnal berstatus POSTED</small></div><div className="stat"><div>Total kredit terposting</div><strong>{money(totals.credit)}</strong><small>Hanya jurnal berstatus POSTED</small></div><div className="stat"><div>Selisih debit-kredit</div><strong>{money(totals.debit-totals.credit)}</strong><small>{Math.abs(totals.debit-totals.credit)<0.005?"Seimbang":"Perlu pemeriksaan"}</small></div></div>{accounts.length===0?<div className="table-empty">Neraca saldo belum dapat disusun karena daftar akun masih kosong.</div>:<div className="table-scroll"><table className="data-table"><thead><tr><th>Kode akun</th><th>Nama akun</th><th>Kelompok</th><th>Total debit</th><th>Total kredit</th><th>Saldo bersih</th></tr></thead><tbody>{accounts.map(a=>{const b=balances.get(a.id)??{debit:0,credit:0};return <tr key={a.id}><td>{a.account_code}</td><td>{a.account_name}</td><td>{a.account_type}</td><td>{money(b.debit)}</td><td>{money(b.credit)}</td><td>{money(a.normal_balance==="DEBIT"?b.debit-b.credit:b.credit-b.debit)}</td></tr>})}</tbody><tfoot><tr><th colSpan={3}>Jumlah</th><th>{money(totals.debit)}</th><th>{money(totals.credit)}</th><th>{money(totals.debit-totals.credit)}</th></tr></tfoot></table></div>}<p className="form-help">Tampilan ini merupakan neraca saldo awal berbasis jurnal terposting, bukan laporan keuangan final. Laba rugi, posisi keuangan, arus kas, perubahan ekuitas, dan catatan perlu pemetaan akun serta validasi kebijakan akuntansi Perumda sebelum diterbitkan.</p></>}
  </>}
  {!canManage&&<p className="form-help">Mode baca. Hak tulis hanya diberikan kepada role KEUANGAN sesuai kebijakan database saat ini.</p>}
 </section>;
}
