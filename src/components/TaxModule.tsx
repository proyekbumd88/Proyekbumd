import {useEffect,useMemo,useState} from "react";
import {Calculator,RefreshCw,ShieldCheck} from "lucide-react";
import {supabase} from "../lib/supabase";

type TaxRule={id:string;tax_code:string;tax_name:string;tax_category:string;rate:number|string|null;calculation_method:string;collection_method:string;legal_basis:string;effective_from:string;effective_to:string|null;is_active:boolean;notes:string|null};
type TaxRecord={id:string;tax_code:string;transaction_date:string;tax_period:string;counterparty_name:string|null;tax_base:number|string;applied_rate:number|string|null;tax_amount:number|string;collection_method:string;tax_status:string;tax_document_number:string|null};
const money=(n:number)=>new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(n);
const date=(v:string)=>new Intl.DateTimeFormat("id-ID",{dateStyle:"medium",timeZone:"Asia/Jakarta"}).format(new Date(v+"T00:00:00"));
const pct=(v:number|string|null)=>v===null?"Belum ditentukan":new Intl.NumberFormat("id-ID",{maximumFractionDigits:4}).format(Number(v))+"%";

export default function TaxModule({role}:{role:string}){
 const [rules,setRules]=useState<TaxRule[]>([]);
 const [records,setRecords]=useState<TaxRecord[]>([]);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");
 const [selectedRule,setSelectedRule]=useState("");
 const [taxDate,setTaxDate]=useState(new Date().toISOString().slice(0,10));
 const [counterparty,setCounterparty]=useState("");
 const [taxBase,setTaxBase]=useState("");
 const [taxNotes,setTaxNotes]=useState("");
 const [saving,setSaving]=useState(false);
 const [notice,setNotice]=useState("");
 const canManage=["KEUANGAN"].includes(role);
 const activeRules=useMemo(()=>rules.filter(r=>r.is_active),[rules]);
 const chosenRule=activeRules.find(r=>r.id===selectedRule)??activeRules[0];
 const calculatedTax=chosenRule?.calculation_method==="PERCENT_OF_GROSS"&&chosenRule.rate!==null&&taxBase!==""?Math.round(Number(taxBase)*Number(chosenRule.rate)/100):null;
 async function saveTaxRecord(){
  if(!supabase||!canManage||!chosenRule)return;
  const base=Number(taxBase);
  if(!Number.isFinite(base)||base<=0||!taxDate||calculatedTax===null){setError("Isi tanggal dan DPP lebih dari nol. Metode aturan belum didukung untuk kalkulasi otomatis.");return;}
  setSaving(true);setError("");setNotice("");
  const {error}=await supabase.schema("tax").from("tax_records").insert({tax_code:chosenRule.tax_code,source_module:"MANUAL",transaction_date:taxDate,tax_period:taxDate.slice(0,7),counterparty_name:counterparty.trim()||null,tax_base:base,applied_rate:chosenRule.rate,tax_amount:calculatedTax,collection_method:chosenRule.collection_method,tax_status:"DRAFT",notes:taxNotes.trim()||"Kalkulasi awal; wajib diverifikasi sebelum penyetoran/pelaporan."});
  if(error)setError(error.message);else{setNotice("Kalkulasi pajak tersimpan sebagai DRAFT; belum dianggap disetor atau dilaporkan.");setTaxBase("");setCounterparty("");setTaxNotes("");await load();}
  setSaving(false);
 }
 async function load(){
  if(!supabase)return;
  setLoading(true);setError("");
  const [r,t]=await Promise.all([
   supabase.schema("tax").from("tax_rules").select("id,tax_code,tax_name,tax_category,rate,calculation_method,collection_method,legal_basis,effective_from,effective_to,is_active,notes").order("effective_from",{ascending:false}),
   supabase.schema("tax").from("tax_records").select("id,tax_code,transaction_date,tax_period,counterparty_name,tax_base,applied_rate,tax_amount,collection_method,tax_status,tax_document_number").order("transaction_date",{ascending:false}).limit(500)
  ]);
  if(r.error)setError(r.error.message);else setRules(r.data??[]);
  if(t.error)setError(v=>v||t.error!.message);else setRecords(t.data??[]);
  setLoading(false);
 }
 useEffect(()=>{void load()},[]);
 const total=records.filter(r=>r.tax_status!=="VOID").reduce((s,r)=>s+Number(r.tax_amount),0);
 const draft=records.filter(r=>["DRAFT","REVIEW"].includes(r.tax_status)).length;
 return <section className="data-module">
  <div className="notice"><Calculator size={18}/><div><b>Modul Pajak — terhubung dengan kebijakan akuntansi SAK EP</b><p>Aturan pajak disimpan terpisah dari standar akuntansi. Tarif dan dasar pengenaan memakai masa berlaku serta dasar hukum; transaksi belum otomatis dianggap lunas atau dilaporkan.</p></div></div>
  <div className="data-toolbar"><div><b>Ringkasan pajak</b><small>{records.length} catatan pajak · {rules.length} aturan terdaftar</small></div><button className="secondary" onClick={()=>void load()}><RefreshCw size={15}/> Muat ulang</button></div>
  {error&&<div className="data-error">Gagal memuat data pajak: {error}</div>}
  {loading?<div className="table-empty">Memuat data pajak...</div>:<>
   <div className="stats">
    <div className="stat"><div>Estimasi/catatan pajak</div><strong>{money(total)}</strong><small>Akumulasi catatan selain VOID; bukan bukti pembayaran</small></div>
    <div className="stat"><div>Perlu ditinjau</div><strong>{draft}</strong><small>Status DRAFT atau REVIEW</small></div>
    <div className="stat"><div>Aturan aktif</div><strong>{rules.filter(r=>r.is_active).length}</strong><small>Aturan dengan status aktif</small></div>
   </div>
   <section className="panel">
    <h2>Aturan pajak dan masa berlaku</h2>
    <p>Aturan awal yang tersedia untuk dikonfirmasi bagian keuangan.</p>
    {rules.length===0?<div className="table-empty">Belum ada aturan pajak.</div>:<div className="table-scroll"><table className="data-table"><thead><tr><th>Kode</th><th>Jenis pajak</th><th>Tarif</th><th>Metode</th><th>Berlaku sejak</th><th>Dasar hukum</th><th>Status</th></tr></thead><tbody>{rules.map(r=><tr key={r.id}><td>{r.tax_code}</td><td>{r.tax_name}</td><td>{pct(r.rate)}</td><td>{r.collection_method}</td><td>{date(r.effective_from)}</td><td>{r.legal_basis}</td><td>{r.is_active?"Aktif":"Nonaktif"}</td></tr>)}</tbody></table></div>}
   </section>
   <section className="panel">
    <section className="panel">
    <h2>Kalkulator dan pencatatan pajak</h2>
    <p>Pilih aturan aktif, masukkan DPP, lalu simpan hasil kalkulasi sebagai catatan DRAFT.</p>
    {activeRules.length===0?<div className="table-empty">Belum ada aturan pajak aktif.</div>:<div className="form-grid">
     <label>Aturan pajak<select value={selectedRule||chosenRule?.id||""} onChange={e=>setSelectedRule(e.target.value)}>{activeRules.map(r=><option key={r.id} value={r.id}>{r.tax_code} — {r.tax_name}</option>)}</select></label>
     <label>Tanggal transaksi<input type="date" value={taxDate} onChange={e=>setTaxDate(e.target.value)}/></label>
     <label>Pihak terkait<input value={counterparty} onChange={e=>setCounterparty(e.target.value)} placeholder="Nama penyewa/vendor"/></label>
     <label>DPP (Rp)<input type="number" min="1" step="1" value={taxBase} onChange={e=>setTaxBase(e.target.value)} placeholder="Masukkan DPP"/></label>
     <label>Catatan<input value={taxNotes} onChange={e=>setTaxNotes(e.target.value)} placeholder="Referensi kontrak/transaksi"/></label>
     <div className="stat"><div>Estimasi pajak</div><strong>{calculatedTax===null?"—":money(calculatedTax)}</strong><small>{chosenRule?chosenRule.tax_name+" · "+pct(chosenRule.rate):"Pilih aturan"}</small></div>
     <div><button className="primary" disabled={saving||calculatedTax===null} onClick={()=>void saveTaxRecord()}>{saving?"Menyimpan...":"Simpan sebagai DRAFT"}</button></div>
    </div>}
    {notice&&<div className="notice">{notice}</div>}
   </section>
   <h2>Catatan pajak transaksi</h2>
    <p>Catatan transaksi yang ditautkan ke sumber transaksi dan jurnal.</p>
    {records.length===0?<div className="table-empty">Belum ada catatan pajak. Belum ada transaksi pajak yang dibuat atau diimpor.</div>:<div className="table-scroll"><table className="data-table"><thead><tr><th>Tanggal</th><th>Periode</th><th>Kode pajak</th><th>Pihak terkait</th><th>DPP</th><th>Tarif</th><th>Nilai pajak</th><th>Status</th><th>No. dokumen</th></tr></thead><tbody>{records.map(r=><tr key={r.id}><td>{date(r.transaction_date)}</td><td>{r.tax_period}</td><td>{r.tax_code}</td><td>{r.counterparty_name??"—"}</td><td>{money(Number(r.tax_base))}</td><td>{pct(r.applied_rate)}</td><td>{money(Number(r.tax_amount))}</td><td>{r.tax_status}</td><td>{r.tax_document_number??"—"}</td></tr>)}</tbody></table></div>}
   </section>
  </>}
  <div className="hint"><ShieldCheck size={16}/> {canManage?"Hak kelola data pajak mengikuti role Keuangan dan kebijakan database. Pencatatan transaksi otomatis, kalkulasi lintas jenis pajak, pelaporan, dan ekspor belum diaktifkan.":"Mode baca. Perubahan data pajak dibatasi untuk bagian Keuangan."} Tarif PPh Final sewa tanah/bangunan 10% tersedia sebagai referensi awal berdasarkan PP 34/2017 dan informasi DJP; penerapannya tetap harus memeriksa karakter transaksi, pihak pemotong, dan ketentuan terkini.</div>
 </section>;
}
