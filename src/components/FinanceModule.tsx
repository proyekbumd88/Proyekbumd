import {useEffect,useMemo,useState} from "react";
import type {FormEvent} from "react";
import {BookOpen,Plus,Trash2,RefreshCw,Send,CheckCircle2,Upload} from "lucide-react";
import {supabase} from "../lib/supabase";

type Page="Jurnal Umum"|"Daftar Akun"|"Laporan Keuangan";
type Account={id:string;account_code:string;account_name:string;account_type:string;normal_balance:string;is_postable:boolean;is_active:boolean};
type Period={id:string;period_year:number;period_month:number;starts_on:string;ends_on:string;status:string};
type Entry={id:string;journal_number:string;transaction_date:string;description:string;status:string;period_id:string};
type Line={account_id:string;description:string;debit:string;credit:string};
const money=(n:number)=>new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(n);
const month=(n:number)=>new Intl.DateTimeFormat("id-ID",{month:"long"}).format(new Date(2026,n-1,1));
const blankLine=():Line=>({account_id:"",description:"",debit:"",credit:""});
export default function FinanceModule({page,role}:{page:Page;role:string}){
 const [accounts,setAccounts]=useState<Account[]>([]),[periods,setPeriods]=useState<Period[]>([]),[entries,setEntries]=useState<Entry[]>([]),[lines,setLines]=useState<{journal_entry_id:string;account_id:string;debit:number|string;credit:number|string}[]>([]);
 const [loading,setLoading]=useState(true),[error,setError]=useState(""),[notice,setNotice]=useState("");
 const [showForm,setShowForm]=useState(false),[saving,setSaving]=useState(false); 
 const [showAccountForm,setShowAccountForm]=useState(false),[accountCode,setAccountCode]=useState(""),[accountName,setAccountName]=useState(""),[accountType,setAccountType]=useState("ASSET"),[normalBalance,setNormalBalance]=useState("DEBIT"),[isPostable,setIsPostable]=useState(true); 
 const [showPeriodForm,setShowPeriodForm]=useState(false),[periodYear,setPeriodYear]=useState(String(new Date().getFullYear())),[periodMonth,setPeriodMonth]=useState(String(new Date().getMonth()+1));
 const [transactionDate,setTransactionDate]=useState(new Date().toISOString().slice(0,10));
 const [periodId,setPeriodId]=useState(""),[description,setDescription]=useState(""),[draftLines,setDraftLines]=useState<Line[]>([blankLine(),blankLine()]);
 const canManage=role==="KEUANGAN";
 const canManageMasters=canManage||role==="SUPER_ADMIN";
 const canApprove=role==="DIREKSI"||role==="SUPER_ADMIN";
 async function runWorkflow(action:"submit"|"approve"|"post",entryId:string){
  if(!supabase)return;setSaving(true);setError("");setNotice("");
  const rpc=action==="submit"?"bumd_submit_journal":action==="approve"?"bumd_approve_journal":"bumd_post_journal";
  const args=action==="approve"?{p_journal_id:entryId,p_notes:"Disetujui melalui modul akuntansi"}:{p_journal_id:entryId};
  const {error}=await supabase.rpc(rpc,args);
  if(error)setError(error.message);else{setNotice(action==="submit"?"Jurnal berhasil diajukan untuk persetujuan.":action==="approve"?"Jurnal disetujui.":"Jurnal berhasil diposting ke buku besar.");await load();}
  setSaving(false);
 }
 async function load(){
  if(!supabase)return;setLoading(true);setError("");
  const [a,p,j,l]=await Promise.all([
   supabase.schema("accounting").from("chart_of_accounts").select("id,account_code,account_name,account_type,normal_balance,is_postable,is_active").order("account_code"),
   supabase.schema("accounting").from("accounting_periods").select("id,period_year,period_month,starts_on,ends_on,status").order("period_year",{ascending:false}).order("period_month",{ascending:false}),
   supabase.schema("accounting").from("journal_entries").select("id,journal_number,transaction_date,description,status,period_id").order("transaction_date",{ascending:false}).limit(500),
   supabase.schema("accounting").from("journal_lines").select("journal_entry_id,account_id,debit,credit").limit(5000)
  ]);
  if(a.error)setError(a.error.message);else setAccounts(a.data??[]);
  if(p.error)setError(v=>v||p.error!.message);else {setPeriods(p.data??[]);if(!periodId){const open=(p.data??[]).find(x=>x.status==="OPEN");if(open)setPeriodId(open.id);}}
  if(j.error)setError(v=>v||j.error!.message);else setEntries(j.data??[]);
  if(l.error)setError(v=>v||l.error!.message);else setLines(l.data??[]);
  setLoading(false);
 }
 useEffect(()=>{void load()},[]);
 const postedIds=useMemo(()=>new Set(entries.filter(e=>e.status==="POSTED").map(e=>e.id)),[entries]);
 const balances=useMemo(()=>{const map=new Map<string,{debit:number;credit:number}>();for(const line of lines){if(!postedIds.has(line.journal_entry_id))continue;const v=map.get(line.account_id)??{debit:0,credit:0};v.debit+=Number(line.debit);v.credit+=Number(line.credit);map.set(line.account_id,v)}return map},[lines,postedIds]);
 const totals=useMemo(()=>{let debit=0,credit=0;for(const v of balances.values()){debit+=v.debit;credit+=v.credit}return{debit,credit}},[balances]);
 const posted=entries.filter(e=>e.status==="POSTED");
 const draftDebit=draftLines.reduce((s,l)=>s+(Number(l.debit)||0),0),draftCredit=draftLines.reduce((s,l)=>s+(Number(l.credit)||0),0);
 function updateLine(i:number,key:keyof Line,value:string){setDraftLines(old=>old.map((l,n)=>n===i?{...l,[key]:value}:l));}
 async function saveAccount(e:FormEvent){e.preventDefault();if(!supabase||!canManageMasters)return;setSaving(true);setError("");setNotice("");const{error}=await supabase.schema("accounting").from("chart_of_accounts").insert({account_code:accountCode.trim(),account_name:accountName.trim(),account_type:accountType,normal_balance:normalBalance,is_postable:isPostable,is_active:true});if(error)setError(error.message);else{setNotice("Akun berhasil ditambahkan.");setShowAccountForm(false);setAccountCode("");setAccountName("");await load();}setSaving(false);}
 async function savePeriod(e:FormEvent){e.preventDefault();if(!supabase||!canManageMasters)return;setSaving(true);setError("");setNotice("");const y=Number(periodYear),m=Number(periodMonth);const start=new Date(y,m-1,1),end=new Date(y,m,0);const{error}=await supabase.schema("accounting").from("accounting_periods").insert({period_year:y,period_month:m,starts_on:start.toISOString().slice(0,10),ends_on:end.toISOString().slice(0,10),status:"OPEN"});if(error)setError(error.message);else{setNotice("Periode akuntansi berhasil dibuat.");setShowPeriodForm(false);await load();}setSaving(false);}
 async function saveDraft(e:FormEvent){
  e.preventDefault();if(!supabase||!canManage)return;
  setSaving(true);setError("");setNotice("");
  const payload=draftLines.map(l=>({account_id:l.account_id,description:l.description,debit:Number(l.debit)||0,credit:Number(l.credit)||0}));
  const {data,error}=await supabase.rpc("bumd_create_draft_journal",{p_transaction_date:transactionDate,p_period_id:periodId,p_description:description,p_lines:payload});
  if(error)setError(error.message);
  else{setNotice("Jurnal draft berhasil disimpan. Nomor jurnal: "+String(data));setShowForm(false);setDescription("");setDraftLines([blankLine(),blankLine()]);await load();}
  setSaving(false);
 }
 return <section className="data-module">
  <div className="notice"><BookOpen size={18}/><div><b>Standar pencatatan akuntansi</b><p>Dasar pelaporan dan kebijakan akuntansi harus mengikuti standar yang ditetapkan Perumda dan ketentuan regulator. Jurnal yang dibuat di sini masih berstatus DRAFT sampai alur persetujuan dan posting selesai.</p></div></div>
  <div className="data-toolbar"><div><b>{page==="Jurnal Umum"?"Buku jurnal":page==="Daftar Akun"?"Bagan akun (COA)":"Ringkasan laporan akuntansi"}</b><small>{page==="Jurnal Umum"?entries.length+" jurnal ditemukan":page==="Daftar Akun"?accounts.length+" akun terdaftar":posted.length+" jurnal terposting"}</small></div><div className="toolbar-actions">{page==="Jurnal Umum"&&canManage&&<button onClick={()=>setShowForm(v=>!v)} disabled={loading||accounts.length===0||periods.every(p=>p.status!=="OPEN")}><Plus size={15}/> Buat jurnal</button>}<button className="secondary" onClick={()=>void load()} disabled={loading}><RefreshCw size={15}/> Muat ulang</button></div></div>
  {page==="Daftar Akun"&&canManageMasters&&<div className="toolbar-actions"><button onClick={()=>setShowAccountForm(v=>!v)}><Plus size={15}/> Tambah akun</button></div>}
  {showAccountForm&&page==="Daftar Akun"&&canManageMasters&&<form className="form-card" onSubmit={saveAccount}><h3>Tambah akun buku besar</h3><div className="form-grid"><label>Kode akun<input required maxLength={20} value={accountCode} onChange={e=>setAccountCode(e.target.value)} placeholder="Contoh: 1-1000"/></label><label>Nama akun<input required minLength={2} value={accountName} onChange={e=>setAccountName(e.target.value)} placeholder="Nama akun"/></label><label>Kelompok akun<select value={accountType} onChange={e=>setAccountType(e.target.value)}><option value="ASSET">Aset</option><option value="LIABILITY">Liabilitas</option><option value="EQUITY">Ekuitas</option><option value="REVENUE">Pendapatan</option><option value="EXPENSE">Beban</option></select></label><label>Saldo normal<select value={normalBalance} onChange={e=>setNormalBalance(e.target.value)}><option value="DEBIT">Debit</option><option value="CREDIT">Kredit</option></select></label><label><span>Akun dapat diposting</span><input type="checkbox" checked={isPostable} onChange={e=>setIsPostable(e.target.checked)}/></label></div><div className="toolbar-actions"><button type="button" className="secondary" onClick={()=>setShowAccountForm(false)}>Batal</button><button type="submit" disabled={saving}>Simpan akun</button></div></form>}
  {page==="Jurnal Umum"&&canManageMasters&&<div className="toolbar-actions"><button className="secondary" onClick={()=>setShowPeriodForm(v=>!v)}><Plus size={15}/> Buat periode akuntansi</button></div>}
  {showPeriodForm&&page==="Jurnal Umum"&&canManageMasters&&<form className="form-card" onSubmit={savePeriod}><h3>Buat periode akuntansi</h3><div className="form-grid"><label>Tahun<input type="number" min="2000" max="2200" required value={periodYear} onChange={e=>setPeriodYear(e.target.value)}/></label><label>Bulan<select value={periodMonth} onChange={e=>setPeriodMonth(e.target.value)}>{Array.from({length:12},(_,i)=><option key={i+1} value={i+1}>{month(i+1)}</option>)}</select></label></div><div className="toolbar-actions"><button type="button" className="secondary" onClick={()=>setShowPeriodForm(false)}>Batal</button><button type="submit" disabled={saving}>Buat periode</button></div><p className="form-help">Periode dibuat berdasarkan bulan kalender. Pastikan kebijakan tahun buku Perumda memang menggunakan periode kalender.</p></form>}
  {error&&<div className="data-error">Gagal: {error}</div>}{notice&&<div className="hint">{notice}</div>}
  {showForm&&page==="Jurnal Umum"&&canManage&&<form className="form-card" onSubmit={saveDraft}>
   <h3>Jurnal umum baru</h3><div className="form-grid">
    <label>Tanggal transaksi<input type="date" required value={transactionDate} onChange={e=>setTransactionDate(e.target.value)}/></label>
    <label>Periode akuntansi<select required value={periodId} onChange={e=>setPeriodId(e.target.value)}><option value="">Pilih periode terbuka</option>{periods.filter(p=>p.status==="OPEN").map(p=><option key={p.id} value={p.id}>{month(p.period_month)} {p.period_year} ({p.starts_on} – {p.ends_on})</option>)}</select></label>
    <label className="full">Uraian jurnal<input required minLength={5} value={description} onChange={e=>setDescription(e.target.value)} placeholder="Contoh: Pencatatan transaksi berdasarkan dokumen sumber"/></label>
   </div>
   <div className="table-scroll"><table className="data-table"><thead><tr><th>Akun</th><th>Uraian baris</th><th>Debit (Rp)</th><th>Kredit (Rp)</th><th></th></tr></thead><tbody>{draftLines.map((l,i)=><tr key={i}><td><select required value={l.account_id} onChange={e=>updateLine(i,"account_id",e.target.value)}><option value="">Pilih akun</option>{accounts.filter(a=>a.is_active&&a.is_postable).map(a=><option key={a.id} value={a.id}>{a.account_code} — {a.account_name}</option>)}</select></td><td><input value={l.description} onChange={e=>updateLine(i,"description",e.target.value)} placeholder="Opsional"/></td><td><input type="number" min="0" step="0.01" value={l.debit} onChange={e=>updateLine(i,"debit",e.target.value)} placeholder="0"/></td><td><input type="number" min="0" step="0.01" value={l.credit} onChange={e=>updateLine(i,"credit",e.target.value)} placeholder="0"/></td><td><button type="button" className="secondary" onClick={()=>setDraftLines(old=>old.filter((_,n)=>n!==i))} disabled={draftLines.length<=2} aria-label="Hapus baris"><Trash2 size={14}/></button></td></tr>)}</tbody></table></div>
   <div className="form-help">Total debit: <b>{money(draftDebit)}</b> · Total kredit: <b>{money(draftCredit)}</b> · {Math.abs(draftDebit-draftCredit)<0.005&&draftDebit>0?"Seimbang":"Belum seimbang"}</div>
   <div className="toolbar-actions"><button type="button" className="secondary" onClick={()=>setDraftLines(old=>[...old,blankLine()])}><Plus size={14}/> Tambah baris</button><button type="button" className="secondary" onClick={()=>setShowForm(false)}>Batal</button><button type="submit" disabled={saving||!periodId||draftLines.length<2||draftDebit<=0||Math.abs(draftDebit-draftCredit)>=0.005}>{saving?"Menyimpan...":"Simpan sebagai draft"}</button></div>
  </form>}
  {loading?<div className="table-empty">Memuat data akuntansi...</div>:<>
   {page==="Daftar Akun"&&<>{accounts.length===0?<div className="table-empty">Bagan akun masih kosong. Impor COA resmi Perumda sebelum transaksi dimulai.</div>:<div className="table-scroll"><table className="data-table"><thead><tr><th>Kode</th><th>Nama akun</th><th>Kelompok</th><th>Saldo normal</th><th>Dapat dibukukan</th><th>Status</th></tr></thead><tbody>{accounts.map(a=><tr key={a.id}><td>{a.account_code}</td><td>{a.account_name}</td><td>{a.account_type}</td><td>{a.normal_balance}</td><td>{a.is_postable?"Ya":"Tidak"}</td><td>{a.is_active?"Aktif":"Nonaktif"}</td></tr>)}</tbody></table></div>}</>}
   {page==="Jurnal Umum"&&<>{periods.length>0&&<div className="form-help">Periode tersedia: {periods.map(p=>month(p.period_month)+" "+p.period_year+" ("+p.status+")").join(" · ")}</div>}{entries.length===0?<div className="table-empty">Belum ada jurnal. Buat jurnal setelah COA dan periode akuntansi tersedia.</div>:<div className="table-scroll"><table className="data-table"><thead><tr><th>Nomor jurnal</th><th>Tanggal</th><th>Uraian</th><th>Status</th><th>Tindakan</th></tr></thead><tbody>{entries.map(e=><tr key={e.id}><td>{e.journal_number}</td><td>{e.transaction_date}</td><td>{e.description}</td><td>{e.status}</td><td><div className="toolbar-actions">{e.status==="DRAFT"&&canManage&&<button disabled={saving} onClick={()=>void runWorkflow("submit",e.id)}><Send size={14}/> Ajukan</button>}{e.status==="SUBMITTED"&&canApprove&&<button disabled={saving} onClick={()=>void runWorkflow("approve",e.id)}><CheckCircle2 size={14}/> Setujui</button>}{e.status==="APPROVED"&&canManage&&<button disabled={saving} onClick={()=>void runWorkflow("post",e.id)}><Upload size={14}/> Posting</button>}</div></td></tr>)}</tbody></table></div>}</>}
   {page==="Laporan Keuangan"&&<><div className="stats"><div className="stat"><div>Total debit terposting</div><strong>{money(totals.debit)}</strong><small>Hanya jurnal berstatus POSTED</small></div><div className="stat"><div>Total kredit terposting</div><strong>{money(totals.credit)}</strong><small>Hanya jurnal berstatus POSTED</small></div><div className="stat"><div>Selisih debit-kredit</div><strong>{money(totals.debit-totals.credit)}</strong><small>{Math.abs(totals.debit-totals.credit)<0.005?"Seimbang":"Perlu pemeriksaan"}</small></div></div>{accounts.length===0?<div className="table-empty">Neraca saldo belum dapat disusun karena daftar akun masih kosong.</div>:<div className="table-scroll"><table className="data-table"><thead><tr><th>Kode akun</th><th>Nama akun</th><th>Kelompok</th><th>Total debit</th><th>Total kredit</th><th>Saldo bersih</th></tr></thead><tbody>{accounts.map(a=>{const b=balances.get(a.id)??{debit:0,credit:0};return <tr key={a.id}><td>{a.account_code}</td><td>{a.account_name}</td><td>{a.account_type}</td><td>{money(b.debit)}</td><td>{money(b.credit)}</td><td>{money(a.normal_balance==="DEBIT"?b.debit-b.credit:b.credit-b.debit)}</td></tr>})}</tbody><tfoot><tr><th colSpan={3}>Jumlah</th><th>{money(totals.debit)}</th><th>{money(totals.credit)}</th><th>{money(totals.debit-totals.credit)}</th></tr></tfoot></table></div>}<p className="form-help">Ini adalah ringkasan saldo dari jurnal terposting, bukan laporan keuangan final. Laporan laba rugi, posisi keuangan, arus kas, perubahan ekuitas, dan catatan membutuhkan pemetaan akun serta validasi kebijakan akuntansi Perumda.</p></>}
  </>}
  {!canManage&&<p className="form-help">{canManageMasters?"Akses pengelolaan master data aktif. Pembuatan, pengajuan, dan posting jurnal tetap menjadi kewenangan role KEUANGAN sesuai pemisahan tugas.":"Mode baca. Pengelolaan master akuntansi dan pembuatan jurnal memerlukan role KEUANGAN atau SUPER_ADMIN."}</p> }
 </section>;
}
