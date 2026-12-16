import {Archive,CalendarDays,ClipboardList,FileText,Package,Users,Wallet,BriefcaseBusiness,Clock3,ShieldCheck} from "lucide-react";
const items=[
 {title:"Data Pegawai",detail:"Identitas, nomor pegawai, jabatan, status, dan dokumen personalia.",icon:Users},
 {title:"Struktur Organisasi & Jabatan",detail:"Bagan organisasi, unit kerja, atasan, dan uraian jabatan.",icon:BriefcaseBusiness},
 {title:"Absensi & Kehadiran",detail:"Rekap kehadiran, keterlambatan, dan riwayat presensi.",icon:Clock3},
 {title:"Cuti & Izin",detail:"Pengajuan, persetujuan, saldo, dan riwayat cuti.",icon:CalendarDays},
 {title:"Penggajian & Tunjangan",detail:"Komponen gaji, tunjangan, potongan, dan rekap penggajian dengan akses terbatas.",icon:Wallet},
 {title:"Penilaian Kinerja",detail:"Target kerja, evaluasi, dan catatan kinerja pegawai.",icon:ClipboardList},
 {title:"Surat & Administrasi",detail:"Surat masuk/keluar, disposisi, agenda, dan administrasi kantor.",icon:FileText},
 {title:"Arsip & Inventaris",detail:"Arsip perusahaan, aset kantor, pengadaan, dan pemeliharaan fasilitas.",icon:Archive}
];
export default function GeneralHRModule({role}:{role:string}){
 return <section className="data-module">
  <div className="notice"><ShieldCheck size={18}/><div><b>Bagian Umum dan SDM</b><p>Satu bagian terpadu yang mengelola administrasi perusahaan dan seluruh proses kepegawaian. Data personalia dan penggajian wajib dibatasi sesuai kewenangan.</p></div></div>
  <div className="stats">{items.map(item=><article className="stat" key={item.title}><div>{item.title}<item.icon size={18}/></div><p>{item.detail}</p><small>Ruang lingkup modul — belum diaktifkan</small></article>)}</div>
  <div className="hint">Role aktif: {role}. Menu ini menyatukan fungsi Umum dan SDM dalam satu bagian. Fitur transaksi, pengajuan, persetujuan, dan pengelolaan data akan diaktifkan bertahap.</div>
 </section>
}