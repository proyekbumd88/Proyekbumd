import {useEffect,useMemo,useState} from "react";
import {supabase} from "../lib/supabase";
type Batch={id:string;source_file:string;report_date:string;audit_status:string;source_period:string;notes:string|null;created_at:string};
type Line={id:string;statement_type:string;line_code:string;line_name:string;amount:number;source_sheet:string;source_row:number|null};
const money=(n:number)=>new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(n);
export default function ImportReconciliationModule({role}:{role:string}){
 const [batches,setBatches]=useState<Batch[]>([]),[lines,setLines]=useState<Line[]>([]),[selected,setSelected]=useState(""),[filter,setFilter]=useState("BALANCE_SHEET"),[loading,setLoading]=useState(true),[error,setError]=useState("");
 const canView=["SUPER_ADMIN","KEUANGAN","DIREKSI","SPI"].includes(role);
 async function load(){if(!supabase)return;setLoading(true);setError("");const {data,error}=await supabase.schema("accounting").from("import_batches").select("*").order("created_at",{ascending:false});if(error)setError(error.message);else{setBatches(data??[]);if(!selected&&data?.length)setSelected(data[0].id);}setLoading(false);}
 async function loadLines(id:string){if(!supabase||!id)return;const {data,error}=await supabase.schema("accounting").from("imported_statement_lines").select("*").eq("batch_id",id).order("source_row");if(error)setError(error.message);else setLines(data??[]);}
 useEffect(()=>{if(canView)void load();else setLoading(false)},[canView]);
 useEffect(()=>{if(selected)void loadLines(selected)},[selected]);
 const current=batches.find(b=>b.id===selected);
 const visible=useMemo(()=>lines.filter(x=>x.statement_type===filter),[lines,filter]);
 const totalAssets=lines.find(x=>x.statement_type==="BALANCE_SHEET"&&x.line_code==="BS24")?.amount??0;
 const liabilitiesEquity=lines.find(x=>x.statement_type==="BALANCE_SHEET"&&x.line_code==="BS53")?.amount??0;
 const netProfit=lines.find(x=>x.statement_type==="INCOME_STATEMENT"&&x.line_code==="PL53")?.amount??0;
 if(!canView)return <section className="module"><div className="notice">Akses modul impor tidak tersedia untuk role ini.</div></section>;
 return <section className="module">
  <div className="stats"><div className="stat"><div>Total aset</div><strong>{money(totalAssets)}</strong><small>Angka ringkasan impor</small></div><div className="stat"><div>Kewajiban + ekuitas</div><strong>{money(liabilitiesEquity)}</strong><small>Angka ringkasan impor</small></div><div className="stat"><div>Laba tahun berjalan</div><strong>{money(netProfit)}</strong><small>Angka ringkasan impor</small></div></div>
  <section className="panel"><h2>Batch impor laporan</h2>{loading?<p>Memuat data impor...</p>:error?<div className="error">{error}</div>:batches.length===0?<div className="empty">Belum ada data impor.</div>:<><label>Pilih sumber laporan<select value={selected} onChange={e=>setSelected(e.target.value)}>{batches.map(b=><option key={b.id} value={b.id}>{b.source_file} · {b.report_date} · {b.audit_status}</option>)}</select></label>{current&&<div className="hint"><b>Status: {current.audit_status}</b><p>Periode sumber: {current.source_period}</p>{current.notes}</div>}</>}</section>
  <section className="panel"><h2>Rincian data hasil impor</h2><div className="toolbar-actions"><button className={filter==="BALANCE_SHEET"?"primary":""} onClick={()=>setFilter("BALANCE_SHEET")}>Neraca</button><button className={filter==="INCOME_STATEMENT"?"primary":""} onClick={()=>setFilter("INCOME_STATEMENT")}>Laba Rugi</button><button className={filter==="CASH_FLOW"?"primary":""} onClick={()=>setFilter("CASH_FLOW")}>Arus Kas</button></div><div className="table-wrap"><table><thead><tr><th>Kode</th><th>Uraian</th><th>Nilai</th><th>Sumber</th><th>Baris</th></tr></thead><tbody>{visible.map(x=><tr key={x.id}><td>{x.line_code}</td><td>{x.line_name}</td><td>{money(Number(x.amount))}</td><td>{x.source_sheet}</td><td>{x.source_row??"—"}</td></tr>)}</tbody></table></div>{visible.length===0&&<div className="empty">Tidak ada rincian untuk kategori ini.</div>}</section>
  <div className="notice">Data ini adalah hasil impor laporan UNAUDITED. Belum dipetakan ke COA aktif, belum direkonsiliasi terhadap buku pembantu, dan tidak membentuk jurnal atau saldo buku besar.</div>
 </section>;
}