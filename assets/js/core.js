/* Igarin · core.js — State global S, util tanggal/angka, ikon, data Supabase/memori, rumah contoh, perhitungan iuran
   (dipecah dari index.html; isi kode tidak diubah. Urutan muat di index.html PENTING.) */
let DB = { houses:{}, session:{} };
let S = { route:'landing', tab:'beranda', page:null, from:null, period:null, range:'bulan', q:'', fk:'', fstat:'semua', me:'',
          sheet:null, form:null, mform:null, tform:null, slide:0, rulesPopup:false };
let DEMO = null;              // bundle mentah "rumah contoh" — semua perubahan hanya di memori
let realtimeChannel = null;

/* ---------- util tanggal & angka (waktu lokal HP, bukan UTC) ---------- */
const uid = () => Math.random().toString(36).slice(2,10);
const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const today = () => iso(new Date());
const thisPeriod = () => today().slice(0,7);
function pShift(p, n){ const [y,m]=p.split('-').map(Number); return iso(new Date(y, m-1+n, 1)).slice(0,7); }
function dShift(s, n){ const [y,m,d]=s.split('-').map(Number); return iso(new Date(y, m-1, d+n)); }
function daysIn(p){ const [y,m]=p.split('-').map(Number); return new Date(y, m, 0).getDate(); }
const NAMA_BULAN = {
  id:['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'],
  en:['January','February','March','April','May','June','July','August','September','October','November','December'],
  ar:['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'],
  ms:['Januari','Februari','Mac','April','Mei','Jun','Julai','Ogos','September','Oktober','November','Disember'],
  th:['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม']
};
/* singkatan bulan Thai: dipotong 3 huruf jadi tidak terbaca */
const BULAN3_TH = ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
const NAMA_HARI = { id:['Min','Sen','Sel','Rab','Kam','Jum','Sab'], en:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'], ar:['أحد','إثنين','ثلاثاء','أربعاء','خميس','جمعة','سبت'], ms:['Ahd','Isn','Sel','Rab','Kha','Jum','Sab'], th:['อา.','จ.','อ.','พ.','พฤ.','ศ.','ส.'] };
const rtl = () => LANG==='ar' || LANG==='arz';
let BULAN = NAMA_BULAN.id, HARI = NAMA_HARI.id;
/* nama bulan pendek: Latin dipotong 3 huruf, Arab ditulis utuh (dipotong jadi tidak terbaca) */
const bln3 = i => rtl()? BULAN[i] : LANG==='th'? BULAN3_TH[i] : BULAN[i].slice(0,3);
const bln1 = i => (rtl() || LANG==='th')? String(i+1) : BULAN[i].slice(0,1);
const LOC = () => ({id:'id-ID', en:'en-GB', ms:'ms-MY', th:'th-TH-u-ca-gregory-nu-latn', ar:'ar-EG-u-nu-latn', arz:'ar-EG-u-nu-latn'})[LANG] || 'id-ID';
function pLabel(p){ const [y,m]=p.split('-'); return BULAN[+m-1]+' '+y; }
function pShort(p){ const [y,m]=p.split('-'); return bln3(+m-1)+' '+y.slice(2); }
function dLabel(s){ if(!s) return '—'; const [y,m,d]=s.split('-'); return `${+d} ${bln3(+m-1)} ${y}`; }
function dRel(s){ return s===today()? 'Hari ini' : s===dShift(today(),-1)? 'Kemarin' : dLabel(s); }
const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nf = new Intl.NumberFormat('id-ID', {maximumFractionDigits:2});
const nf0 = new Intl.NumberFormat('id-ID', {maximumFractionDigits:0});
const egp = n => nf.format(+n||0) + ' EGP';
const idr = n => 'Rp ' + nf0.format(+n||0);
function bigMoney(n){
  const [a,b] = nf.format(Math.round((+n||0)*100)/100).split(',');
  return `${a}${b?`<span class="dec">,${b}</span>`:''}<span class="cur">EGP</span>`;
}
function initials(n){ return String(n||'?').trim().split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase(); }
function house(){ return DB.houses[DB.session.houseId] || null; }
function toast(msg){
  document.querySelectorAll('.toast').forEach(t=>t.remove());
  const t = document.createElement('div'); t.className='toast'; t.setAttribute('role','status'); t.textContent=msg;
  document.body.appendChild(t); setTimeout(()=>{ t.classList.add('out'); setTimeout(()=>t.remove(), 180); }, 2800);
}

/* ---------- ikon ---------- */
const ICON = {
  home:'<path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
  wallet:'<path d="M4 7a2 2 0 0 1 2-2h11v4"/><path d="M4 7v11a2 2 0 0 0 2 2h14V9H6a2 2 0 0 1-2-2z"/><circle cx="16" cy="14.5" r="1.2"/>',
  pie:'<path d="M12 3a9 9 0 1 0 9 9h-9z"/><path d="M15 3.5A7 7 0 0 1 20.5 9H15z"/>',
  dome:'<path d="M3 21h18M5 21v-7h14v7M5 14a7 7 0 0 1 14 0M12 7V3.5M10 21v-3a2 2 0 0 1 4 0v3"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1.2-3.8 4.2-6 8-6s6.8 2.2 8 6"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  minus:'<path d="M5 12h14"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
  snow:'<path d="M12 2.5v19M3.8 7.25l16.4 9.5M3.8 16.75l16.4-9.5M9.5 4.5 12 6.5l2.5-2M9.5 19.5l2.5-2 2.5 2"/>',
  x:'<path d="M6 6l12 12M18 6 6 18"/>',
  check:'<path d="m4 12.5 5 5L20 6.5"/>',
  left:'<path d="M15 5l-7 7 7 7"/>',
  right:'<path d="M9 5l7 7-7 7"/>',
  arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>',
  up:'<path d="M7 17 17 7M9 7h8v8"/>',
  down:'<path d="M7 7l10 10M17 9v8H9"/>',
  book:'<path d="M4 4h9a3 3 0 0 1 3 3v13H7a3 3 0 0 1-3-3z"/><path d="M16 7h4v13h-4"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  back:'<path d="M9 5H20a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H9l-6-7z"/><path d="m12 9 5 6M17 9l-5 6"/>',
  note:'<path d="M5 4h10l4 4v12H5z"/><path d="M9 12h6M9 16h4"/>',
  list:'<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
  clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  compass:'<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  sliders:'<path d="M4 7h9m4 0h3M4 17h3m4 0h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>',
  gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3m0 13v3M3.8 7.2l2.6 1.5m11.2 6.6 2.6 1.5M3.8 16.8l2.6-1.5m11.2-6.6 2.6-1.5"/>',
  tag:'<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/>',
  doc:'<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h7"/>',
  logout:'<path d="M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10"/>', login:'<path d="M14 4h5v16h-5M10 8l4 4-4 4M4 12h10"/>',
  play:'<path d="M8 5.5v13l11-6.5z"/>',
  qr:'<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><path d="M14 14h3v3h-3zM14 19.5h3M19.5 14v6"/>',
  chat:'<path d="M20 15a3 3 0 0 1-3 3H9l-5 3V6a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3z"/>',
  lock:'<rect x="5" y="10" width="14" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  bag:'<path d="M6 8h12l-1 12a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',
  bolt:'<path d="M13 3 5 14h6l-1 7 8-11h-6z"/>',
  drop:'<path d="M12 3c4 4.6 7 8.3 7 12a7 7 0 1 1-14 0c0-3.7 3-7.4 7-12z"/>',
  flame:'<path d="M12 21c4 0 6.2-2.6 6.2-5.9 0-2.8-1.7-4.4-2.5-6C15 8 14.5 6 14.5 3.6 11.6 5.5 9.6 8.8 9.6 11.7c-1-1-1.6-2.2-1.8-3.2C6.4 9.9 5.8 11.9 5.8 13.8 5.8 17.7 8.6 21 12 21z"/>',
  wifi:'<path d="M4 9c4.8-4.2 11.2-4.2 16 0M6.8 12.6c3-2.5 7.4-2.5 10.4 0M9.8 16.1c1.2-1 3.2-1 4.4 0"/><circle cx="12" cy="19.2" r="1"/>',
  spray:'<path d="M9 9h6v12H9z"/><path d="M10 9V6h4v3M14 4h3M17 2v4M19.5 3.5l1 1"/>',
  key:'<circle cx="7.5" cy="16.5" r="3.5"/><path d="M10.5 13.5 19 5M15 9l2.5 2.5M12.3 11.7l2 2"/>',
  car:'<path d="M5 16V11l2-5h10l2 5v5M3 16h18v3H3z"/><circle cx="7.5" cy="16" r="1.5"/><circle cx="16.5" cy="16" r="1.5"/>',
  pill:'<rect x="3" y="9" width="18" height="6" rx="3" transform="rotate(-45 12 12)"/><path d="m9 9 6 6"/>',
  box:'<path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9"/>',
  target:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
  trash:'<path d="M5 7h14M9.5 7V5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v2M7.5 7l.9 12.2a1 1 0 0 0 1 .8h5.2a1 1 0 0 0 1-.8L16.5 7"/>',
  edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  star:'<path d="M12 2.2l2.9 2.9h4v4l2.9 2.9-2.9 2.9v4h-4L12 21.8l-2.9-2.9h-4v-4L2.2 12l2.9-2.9v-4h4z"/>',
  broom:'<path d="M15 3l-3.5 8.5"/><path d="M7 11.5h8.5l2.5 9.5H4.5z"/><path d="M9.5 15.5 9 21M13 15.5l.5 5.5"/>',
  bed:'<path d="M3 19V6M3 15h18M21 19v-6a3 3 0 0 0-3-3h-8v5"/><circle cx="6.5" cy="11.5" r="1.8"/>',
  camera:'<path d="M4 8h3l2-2.5h6L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  alert:'<path d="M12 3 2.5 20h19z"/><path d="M12 10v4.5M12 17.5v.01"/>',
  gift:'<rect x="3.5" y="8" width="17" height="4" rx="1"/><path d="M5 12v8.5h14V12M12 8v12.5M12 8c-1.5-3.5-5-4-5-1.5S12 8 12 8zm0 0c1.5-3.5 5-4 5-1.5S12 8 12 8z"/>',
  refresh:'<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
  flip:'<path d="M4 10a8 8 0 0 1 14-4l2 2"/><path d="M20 4v4h-4"/><path d="M20 14a8 8 0 0 1-14 4l-2-2"/><path d="M4 20v-4h4"/>',
  download:'<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  globe:'<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.5 3.6 5.3 3.6 8.5s-1.2 6-3.6 8.5c-2.4-2.5-3.6-5.3-3.6-8.5s1.2-6 3.6-8.5z"/>',
  upload:'<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',
  shield:'<path d="M12 3 4.5 6v5.5c0 4.6 3.1 8.3 7.5 9.5 4.4-1.2 7.5-4.9 7.5-9.5V6z"/><path d="m8.8 12 2.2 2.2 4.3-4.4"/>',
  share:'<circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="m8.2 10.8 7.6-4M8.2 13.2l7.6 4"/>',
  trophy:'<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3.2 4M16 6h3a3 3 0 0 1-3.2 4M12 13v4M8.5 20.5h7M10 17h4"/>',
  send:'<path d="M4.5 11.5 20 4l-6 16-3-6.5z"/><path d="m11 13.5 4-4"/>',
  wa:'<path d="M3.6 20.4 5 15.9A8.6 8.6 0 1 1 8.2 19z"/><path d="M9.2 8.4c-.4 2.6 3.1 6.4 6.3 6.5l1-1.3-1.9-1-1 .9c-1-.4-2.1-1.5-2.5-2.5l.9-1-1-1.9z"/>',
  crown:'<path d="M4 17 3 7.5l5 3.5 4-6 4 6 5-3.5-1 9.5z"/><path d="M5 20.5h14"/>',
  medal:'<circle cx="12" cy="15" r="5"/><path d="M9.2 10.8 6 3.5h4l2 4 2-4h4l-3.2 7.3"/><path d="M12 13v4"/>',
  insta:'<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none"/>',
  saran:'<path d="M20 15a3 3 0 0 1-3 3H9l-5 3V6a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3z"/><path d="M8.5 8.5h7M8.5 12.5h4.5"/>',
  coins:'<ellipse cx="10" cy="7" rx="6" ry="2.8"/><path d="M4 7v4c0 1.5 2.7 2.8 6 2.8s6-1.3 6-2.8V7"/><path d="M8.5 16.8c.9 1.2 3.2 2 5.5 2 3.3 0 6-1.3 6-2.8v-4c0-1.1-1.4-2-3.5-2.5"/>'
};
/* ikon berarah (panah, kembali, kirim) dicerminkan saat bahasa Arab */
const IC_ARAH = new Set(['left','right','arrow','back','send']);
const ic = (n, cls='i') => `<svg class="${cls}${IC_ARAH.has(n)?' flip-rtl':''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]||ICON.tag}</svg>`;
const LOGO = `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M14 42c7-2 11-10 16-18 4 7 8 11 12 12s6-1 8-4" stroke="#FFCC33" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

/* ---------- warna kategori: bumi & pasir, bukan neon ---------- */
const KAT_PALETTE = [
  {c:'#2F7D6D', p:'#DDEEE9'}, {c:'#B8741A', p:'#F7EAD2'}, {c:'#3B6EA5', p:'#E1EAF4'}, {c:'#C2562F', p:'#F6E1D8'},
  {c:'#6B7A2E', p:'#ECEFD9'}, {c:'#7A4E8C', p:'#EEE4F2'}, {c:'#1F8A8A', p:'#DCF0EF'}, {c:'#9C6B30', p:'#F2E7D8'}
];
function katColor(k){
  const h = house(), list = h ? h.setting.kategori : KAT_DEFAULT;
  let i = list.indexOf(k);
  if(i < 0){ i = 0; for(const ch of String(k||'')) i = (i*31 + ch.charCodeAt(0)) >>> 0; }
  const c = KAT_PALETTE[i % KAT_PALETTE.length];
  return c;
}
const katVars = k => { const c = katColor(k); return `--c:${c.c};--cp:${c.p}`; };
function katIcon(k){
  const s = String(k||'').toLowerCase();
  if(/dapur|makan|masak|belanja|groceries|pasar/.test(s)) return 'bag';
  if(/listrik|kahraba|token/.test(s)) return 'bolt';
  if(/^air|galon|water/.test(s)) return 'drop';
  if(/gas|tabung/.test(s)) return 'flame';
  if(/internet|wifi|pulsa|data/.test(s)) return 'wifi';
  if(/bersih|sabun|sampah/.test(s)) return 'spray';
  if(/sewa|ijar|kontrak|rent/.test(s)) return 'key';
  if(/transport|ongkos|taksi|uber|bensin/.test(s)) return 'car';
  if(/obat|sehat|dokter/.test(s)) return 'pill';
  if(/perabot|alat|servis|perbaikan/.test(s)) return 'box';
  return 'tag';
}

/* ---------- data: Supabase atau memori (rumah contoh) ---------- */
async function insertRow(table, row){
  if(DEMO){
    const r = {id:uid(), created_at:new Date().toISOString(), ...row};
    (DEMO[table] = DEMO[table]||[])[table==='activity_log'?'unshift':'push'](r);
    return;
  }
  const {error} = await sb.from(table).insert(row); if(error) throw error;
}
async function updateRow(table, id, patch){
  if(DEMO){ const r = table==='houses' ? DEMO.house : (DEMO[table]||[]).find(x=>x.id===id); if(r) Object.assign(r, patch); return; }
  const {error} = await sb.from(table).update(patch).eq('id', id); if(error) throw error;
}
async function deleteRow(table, id){
  if(DEMO){ DEMO[table] = (DEMO[table]||[]).filter(x=>x.id!==id); return; }
  const {error} = await sb.from(table).delete().eq('id', id); if(error) throw error;
}
async function catatLog(nama, aksi, tabel){
  const h = house(); if(!h) return;
  if(!nama || nama==='—') nama = getMe() || '—';   // selalu atas nama pemakai HP ini; waktu dicatat server (created_at)
  try{ await insertRow('activity_log', {house_id:h.id, member_nama:nama||'—', aksi, tabel_terkait:tabel}); }catch(e){}
}
let EDIT_OK = false;     // kolom expenses.diubah_oleh/diubah_at (10_edit_transaksi.sql) sudah ada -> nama pengubah tersimpan
let ALOK_OK = false;      // kolom payments.alokasi (09_iuran_kategori.sql) sudah ada -> bayar per kategori aktif
/* perubahan data hanya boleh atas nama seseorang: kalau HP ini belum memilih nama, minta dulu */
function butuhNama(){
  if(S.route!=='app' || getMe() || (S.sheet && S.sheet.name==='aku')) return false;
  S.sheet = {name:'aku'}; renderLayer(); toast('Pilih dulu namamu, supaya perubahan tercatat atas namamu.');
  return true;
}
/* opt.tanpaNama: boleh jalan walau HP ini belum memilih nama (hanya pengaturan awal: saat itu memang belum ada anggota untuk dipilih) */
async function doAction(fn, opt){
  if(!(opt && opt.tanpaNama) && butuhNama()) return false;
  try{ await fn(); bumpCalc(); await reloadHouse(); return true; }
  catch(e){
    const jaringan = /Failed to fetch|NetworkError|Load failed|fetch failed|Network request failed|offline|koneksi terputus/i.test(e?.message);
    if(jaringan) statusJaringan(true);
    const pesan = jaringan
      ? t('Belum terkonfirmasi. Periksa koneksi.') : (e?.message || 'Gagal menyimpan, coba lagi.');
    if(opt?.onError) opt.onError(pesan); else ferr(pesan);
    return false;
  }
}
/* Periksa catatan server sebelum mengulang transaksi. ID tetap dibuat server,
   termasuk pada rumah lama. Jangan mengirim ulang otomatis saat jaringan putus. */
const cekKasLokal = new Map();
function penandaKas(k, nilai){
  if(nilai===undefined){
    try{ return JSON.parse(sessionStore.getItem(k)) || cekKasLokal.get(k); }catch(_){ return cekKasLokal.get(k); }
  }
  if(nilai) cekKasLokal.set(k,nilai); else cekKasLokal.delete(k);
  try{ if(nilai) sessionStore.setItem(k,JSON.stringify(nilai)); else sessionStore.removeItem(k); }catch(_){}
}
function statusJaringan(gagal){
  const lama = document.getElementById('kas-koneksi');
  if(!gagal || DEMO){ lama?.remove(); return; }
  const el = lama || document.createElement('div');
  el.id='kas-koneksi'; el.setAttribute('role','status');
  el.textContent=t('Koneksi terputus. Data mungkin belum terbaru.');
  if(!lama) document.body.append(el);
}
window.addEventListener('offline',()=>{ if(house()) statusJaringan(true); });
window.addEventListener('online',async()=>{
  if(!house() || DEMO || !document.getElementById('kas-koneksi')) return;
  try{ await reloadHouse(); renderBg(); }catch(_){ statusJaringan(true); }
});
async function transaksiBaru(tabel, row){
  if(DEMO) return insertRow(tabel,row);
  const h = house(), bayar = tabel==='payments', pelaku = getMe();
  const k = 'igarin:cek-kas:'+JSON.stringify([h.id,tabel,bayar?row.member_id:pelaku,bayar?row.periode:null]);
  const cocok = x=>bayar? x.memberId===row.member_id && x.period===row.periode :
    x.tanggal===row.tanggal && x.kategori===row.kategori && x.deskripsi===row.deskripsi && x.dicatatOleh===row.dicatat_oleh && x.nominal===row.nominal;
  const ids = data=>data[tabel].filter(cocok).map(x=>String(x.id)).sort();
  const valid = ()=>house()?.id===row.house_id && getMe()===pelaku && !DEMO;
  const baca = async()=>{
    const {data,error}=await sb.rpc('get_house_bundle');
    if(error || !data?.house || data.house.id!==h.id || !valid()) throw error || new Error(t('Rumah berubah. Muat ulang halaman.'));
    return normalize(data,'');
  };
  const berubah = async()=>{
    await reloadHouse();
    if(S.sheet?.name==='bayar') S.sheet=null;
    renderBg();
    throw new Error(t('Catatan berubah. Periksa transaksi terbaru sebelum menyimpan lagi.'));
  };
  const kirim = async()=>{
    if(!valid()) throw new Error(t('Rumah berubah. Muat ulang halaman.'));
    const sebelumnya=penandaKas(k), tanda=JSON.stringify(row);
    const segar=await baca(), awal=ids(segar);
    if(sebelumnya?.tanda===tanda && awal.some(id=>!sebelumnya.ids.includes(id))){
      penandaKas(k,null);
      if(!bayar) return;
      return berubah();
    }
    if(JSON.stringify(awal)!==JSON.stringify(ids(h))) return berubah();
    if(bayar){
      const anggota=segar.members.find(x=>x.id===row.member_id);
      // Bandingkan dasar perhitungan, tanpa memakai cache tagihan rumah lama.
      const dasar = data=>JSON.stringify([data.tarif.igar,data.tarif.perlengkapan,
        kamarDi(data.tarif.tambahan,row.member_id,row.periode),
        data.members.filter(m=>m.status!=='keluar').map(m=>[m.id,m.profil.ikut]).sort(),
        data.payments.filter(cocok).map(x=>[x.id,x.nominal,x.penuh]).sort()]);
      if(!anggota || anggota.nama!==pelaku || anggota.status==='keluar' || dasar(h)!==dasar(segar)) return berubah();
    }
    penandaKas(k,{tanda,ids:awal});
    try{ await insertRow(tabel,row); }
    catch(err){
      // Respons hilang sesudah commit. Hanya terima satu baris baru yang cocok.
      const baru=(await baca())[tabel].filter(x=>cocok(x) && !awal.includes(String(x.id)));
      if(baru.length!==1 || (bayar && (baru[0].nominal!==row.nominal || baru[0].tanggal!==row.tanggal_bayar ||
        baru[0].dicatatOleh!==row.dicatat_oleh || baru[0].penuh!==(row.status_bayar==='penuh')))) throw err;
    }
    penandaKas(k,null);
  };
  return navigator.locks?.request ? navigator.locks.request(k,kirim) : kirim();
}
function tandaiBayar(aktif){
  bayarSibuk=aktif;
  document.body.classList.toggle('proses-bayar',aktif);
  const tombol=document.querySelector('#layer [data-a="sv-bayar"],#muka-sv');
  if(tombol) tombol.setAttribute('aria-busy',String(aktif));
  const el=document.getElementById('status-bayar');
  if(aktif && !el){
    const status=document.createElement('div');
    status.id='status-bayar'; status.setAttribute('role','status');
    status.textContent=t('Memeriksa dan menyimpan transaksi…');
    document.body.append(status);
  }else if(!aktif) el?.remove();
}
async function aksiBayar(fn){
  if(bayarSibuk) return false;
  tandaiBayar(true);
  let selesai=false;
  try{
    const ok=await doAction(async()=>{ await fn(); selesai=true; });
    if(!ok && selesai){
      if(S.sheet?.name==='bayar'){ S.sheet=null; renderLayer(); }
      toast(t('Tersimpan. Muat ulang untuk melihat saldo terbaru.'));
    }
    return ok;
  }finally{ tandaiBayar(false); totalKatIsi(); }
}
async function ubahKas(fn,pesan){
  if(await aksiBayar(fn)){ renderBg(); getar('sukses'); toast(pesan); }
}
/* gambar ulang karena data berubah di belakang (server selesai / penghuni lain mencatat):
   isian yang sedang diketik & posisi kursor tidak boleh hilang */
function renderBg(){
  const snap = root => [...root.querySelectorAll('input,textarea,select')].map(el=>({el, id:el.id,
    v: el.type==='checkbox' ? el.checked : el.value, fokus: el===document.activeElement, s:el.selectionStart, e:el.selectionEnd}));
  const L = document.getElementById('layer'), A = document.getElementById('app');
  const keyL = layerKey, sL = snap(L), sA = snap(A).filter(x=>x.id);
  const setelan = [...A.querySelectorAll('#setpg input[data-a^="set-"]')]
    .filter(i=>i===document.activeElement || i.readOnly || i.closest('label').querySelector('.set-info.gagal') || i.dataset.dirty)
    .map(i=>({i,fokus:i===document.activeElement}));
  render();
  for(const {i,fokus} of setelan){
    const baru=A.querySelector('#setpg input[data-a="'+i.dataset.a+'"]');
    if(!baru) continue;
    baru.closest('label').replaceWith(i.closest('label'));
    if(fokus) i.focus({preventScroll:true});
  }
  const balik = (x, el) => {
    if(!el || el.type==='file') return;
    if(el.type==='checkbox') el.checked = x.v; else if(el.value !== x.v) el.value = x.v;
    if(x.fokus){ el.focus({preventScroll:true}); try{ el.setSelectionRange(x.s, x.e); }catch(_){} }
  };
  if(keyL && keyL===layerKey){
    const baru = [...L.querySelectorAll('input,textarea,select')];
    sL.forEach((x,i)=> balik(x, x.el.matches('.b-kat') ? baru.find(b=>b.dataset.k===x.el.dataset.k) :
      x.id ? L.querySelector('#'+CSS.escape(x.id)) : (baru.length===sL.length ? baru[i] : null)));
    if(L.querySelector('.b-kat')) totalKatIsi();
  }
  sA.forEach(x=> balik(x, A.querySelector('#'+CSS.escape(x.id))));
}

function normProfil(p){
  p = (p && typeof p==='object') ? p : {};
  return {
    warna: Number.isInteger(p.warna) ? p.warna : null,
    avatar: Number.isInteger(p.avatar) && p.avatar > 0 ? p.avatar : null,
    /* perlengkapan rumah yang ikut ditanggung: 'semua' (full, termasuk item baru) atau daftar id item */
    ikut: Array.isArray(p.ikut) ? p.ikut.map(String) : 'semua',
    tugas: Array.isArray(p.tugas) ? p.tugas.filter(x=>x && x.t).map(x=>({t:String(x.t), f:FREQ[x.f]? x.f : 'mingguan'})) : [],
    pin: typeof p.pin==='string' && p.pin ? p.pin : null   // hash PIN pribadi; kosong = tanpa PIN
  };
}
/* houses.tarif (jsonb): { igar, perlengkapan:[{id,nama,harga}], anggaran }
   igar = iuran sewa, sama untuk semua penghuni; harga perlengkapan = per orang per bulan.
   Data lama (sewa/kebutuhan/kamar) diabaikan sampai tarif baru disimpan. */
function parseTarif(t){
  t = (t && typeof t==='object') ? t : {};
  return {
    raw: t, siap: t.igar!=null,
    igar: +t.igar||0,
    perlengkapan: (Array.isArray(t.perlengkapan)? t.perlengkapan : []).filter(x=>x && x.id!=null)
      .map(x=>({id:String(x.id), nama:String(x.nama||'Item'), harga:+x.harga||0})),
    anggaran: +t.anggaran||0,
    /* tambahan igar kamar per penghuni, BERLAKU PER BULAN: {memberId: [{dari:'YYYY-MM', n}]} (lihat kamarDi).
       Data lama {memberId: nominal} = berlaku semua bulan (dari ''). Di luar pembagian igar.
       (kunci 'kamar' lama dipakai data v7, jangan dipakai) */
    tambahan: rapikanTambahan((t.tambahan && typeof t.tambahan==='object')? t.tambahan : {}),
    /* tugas bergilir: [{id, t, pola:'harian'|'pekan'|'bulan', hari:[0-6], tgl:[1-31]}] — berulang di hari/tanggal pilihan, siapa pun boleh mengerjakan.
       Data v7.40 (gantian orang: f/ikut/geser) diubah: mingguan -> tiap Sabtu, bulanan -> tiap tanggal 1 */
    giliran: (Array.isArray(t.giliran)? t.giliran : []).filter(x=>x && x.t).map(x=>{
      const lama = !x.pola, pola = ['harian','pekan','bulan'].includes(x.pola)? x.pola : x.f==='mingguan'? 'pekan' : x.f==='bulanan'? 'bulan' : 'harian';
      const hari = (Array.isArray(x.hari)? x.hari : lama && pola==='pekan'? [6] : []).map(Number).filter(n=>Number.isInteger(n) && n>=0 && n<=6);
      const tgl = (Array.isArray(x.tgl)? x.tgl : lama && pola==='bulan'? [1] : []).map(Number).filter(n=>Number.isInteger(n) && n>=1 && n<=31);
      return {id:String(x.id||newId()), t:String(x.t), pola, hari:[...new Set(hari)], tgl:[...new Set(tgl)].sort((a,b)=>a-b)};
    })
  };
}
/* pemasukan selain iuran (jual barang bekas, sumbangan, dll.) dari versi lama disimpan di tabel expenses dengan kategori ini.
   Tidak bisa ditambah lagi, tapi catatan lamanya dipisah dari pengeluaran dan DIHITUNG sebagai uang masuk (h.pemasukan). */
const KAT_MASUK = 'Pemasukan';
const normExp = e => ({id:e.id, tanggal:e.tanggal, kategori:e.kategori, deskripsi:e.deskripsi, nominal:+e.nominal, besar:!!e.is_besar, dicatatOleh:e.dicatat_oleh, bukti:e.bukti_foto_url||'', created:e.created_at||'', diubahOleh:e.diubah_oleh||'', diubahAt:e.diubah_at||''});
/* payments.alokasi (jsonb): {kategori: nominal}, jumlahnya = nominal. null = pembayaran lama tanpa rincian */
function normAlok(a){
  if(typeof a==='string'){ try{ a = JSON.parse(a); }catch(e){ a = null; } }
  if(!a || typeof a!=='object' || Array.isArray(a)) return null;
  const o = {}; for(const [k,v] of Object.entries(a)){ const n = r2(+v||0); if(n>0) o[String(k)] = n; }
  return Object.keys(o).length? o : null;
}
function normalize(b, username){
  const hh = b.house;
  return {
    id:hh.id, nama:hh.nama_rumah, kontak:hh.kontak||'', kodeAktivasi:hh.kode_aktivasi, tanggalAktivasi:hh.tanggal_aktivasi,
    auth:{username},
    hasProfil: Object.prototype.hasOwnProperty.call(hh, 'tarif'),   // false = migrasi SQL belum dijalankan
    saldoAwal: +hh.saldo_awal || 0,
    setting:{ popupFreq:hh.popup_freq||'harian', kategori:(Array.isArray(hh.kategori)&&hh.kategori.length)? hh.kategori : KAT_DEFAULT.slice() },
    tarif: parseTarif(hh.tarif),
    members:(b.members||[]).map(m=>({id:m.id, nama:m.nama, kamar:m.no_kamar, status:m.status, tglGabung:m.tanggal_gabung, tglKeluar:m.tanggal_keluar, profil:normProfil(m.profil)})),
    payments:(b.payments||[]).map(p=>({id:p.id, memberId:p.member_id, period:p.periode, nominal:+p.nominal||0, tanggal:p.tanggal_bayar, dicatatOleh:p.dicatat_oleh, created:p.created_at||'', penuh:p.status_bayar==='penuh', alokasi:normAlok(p.alokasi)})),
    expenses:(b.expenses||[]).filter(e=>e.kategori!==KAT_MASUK).map(normExp),
    pemasukan:(b.expenses||[]).filter(e=>e.kategori===KAT_MASUK).map(normExp),
    rules:(b.house_rules||[]).map(r=>({id:r.id, teks:r.deskripsi, urutan:r.urutan, aktif:r.aktif})),
    log:(b.activity_log||[]).map(l=>({id:l.id, nama:l.member_nama, aksi:l.aksi, tabel:l.tabel_terkait, ts:l.created_at})),
    closed:(b.periods||[]).filter(p=>p.status==='tertutup').map(p=>`${p.tahun}-${String(p.bulan).padStart(2,'0')}`)
  };
}
/* get_house_bundle mungkin belum membawa kolom alokasi: ambil terpisah. Gagal = migrasi 09 belum dijalankan */
async function muatAlokasi(h, bundle){
  if((bundle.payments||[]).some(p=>Object.prototype.hasOwnProperty.call(p, 'alokasi'))){ ALOK_OK = true; return; }
  try{
    const rows = await ambilSemua('payments', h.id, 'id,alokasi', 'id'), map = new Map(rows.map(r=>[String(r.id), normAlok(r.alokasi)]));
    h.payments.forEach(x=>{ x.alokasi = map.get(String(x.id)) || null; });
    ALOK_OK = true;
  }catch(e){ ALOK_OK = false; }
}
/* get_house_bundle mungkin belum membawa kolom diubah_oleh: ambil terpisah. Gagal = migrasi 10 belum dijalankan */
async function muatPengubah(h, bundle){
  if((bundle.expenses||[]).some(e=>Object.prototype.hasOwnProperty.call(e, 'diubah_oleh'))){ EDIT_OK = true; return; }
  try{
    const rows = await ambilSemua('expenses', h.id, 'id,diubah_oleh,diubah_at', 'id'), map = new Map(rows.map(r=>[String(r.id), r]));
    h.expenses.forEach(x=>{ const r = map.get(String(x.id)); if(r){ x.diubahOleh = r.diubah_oleh||''; x.diubahAt = r.diubah_at||''; } });
    EDIT_OK = true;
  }catch(e){ EDIT_OK = false; }
}
async function reloadHouse(){
  let h;
  if(DEMO){ h = normalize(DEMO, 'contoh'); ALOK_OK = true; EDIT_OK = true; }
  else {
    const { data:bundle, error } = await sb.rpc('get_house_bundle');
    if(error || !bundle){
      if(house() && error && /fetch|network|load failed|offline|koneksi terputus/i.test(error.message)) statusJaringan(true);
      throw error || new Error('Rumah tidak ditemukan.');
    }
    const { data:{ user } } = await sb.auth.getUser();
    h = normalize(bundle, user ? user.email.split('@')[0] : '');
    await muatAlokasi(h, bundle);
    await muatPengubah(h, bundle);
    subscribeRealtime(h.id);
  }
  await loadExtra(h);
  bumpCalc();
  const hidLama = DB.session.houseId;
  DB.houses = {[h.id]:h}; DB.session.houseId = h.id;
  if(hidLama && hidLama !== h.id) S.me = '';   // ganti rumah -> jangan bawa nama rumah lama
  if(!DEMO) subscribeExtra(h.id);
  statusJaringan(false);
}

/* ---------- obrolan & tugas selesai: tabel terpisah (messages, task_done), dimuat sekali lalu diikuti realtime ----------
   Kalau migrasi supabase-chat-poin.sql belum dijalankan, chatOk/doneOk = false dan fitur menampilkan pemberitahuan. */
const normMsg = r => ({id:r.id, nama:r.member_nama||'—', isi:String(r.isi||''), ts:r.created_at||new Date().toISOString()});
const normDone = r => ({id:r.id, nama:r.member_nama||'—', tugas:String(r.tugas||''), tanggal:String(r.tanggal||'').slice(0,10), oleh:r.dicatat_oleh||''});
const byTs = (a, b) => Date.parse(a.ts) - Date.parse(b.ts);
const normInfaq = r => ({id:r.id, memberId:String(r.member_id), period:String(r.periode||''), nominal:+r.nominal||0, tanggal:String(r.tanggal||'').slice(0,10), oleh:r.dicatat_oleh||'', created:r.created_at||''});
const kosongExtra = () => ({hid:null, chat:[], done:[], infaq:[], chatOk:true, doneOk:true, infaqOk:true});
let EXTRA = kosongExtra(), extraChannel = null;
function newId(){
  try{ if(crypto.randomUUID) return crypto.randomUUID(); }catch(e){}
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c=>{ const r = Math.random()*16|0; return (c==='x'? r : (r&3|8)).toString(16); });
}
async function ambilChat(hid){
  try{
    const {data, error} = await sb.from('messages').select('id,member_nama,isi,created_at').eq('house_id', hid).order('created_at', {ascending:false}).limit(200);
    if(error) throw error;
    EXTRA.chat = (data||[]).map(normMsg).sort(byTs); EXTRA.chatOk = true;
  }catch(e){ EXTRA.chatOk = false; }
}
async function ambilDone(hid){
  try{
    const {data, error} = await sb.from('task_done').select('id,member_nama,tugas,tanggal,dicatat_oleh').eq('house_id', hid)
      .gte('tanggal', dShift(today(), -180)).order('tanggal', {ascending:false}).limit(2000);
    if(error) throw error;
    EXTRA.done = (data||[]).map(normDone); EXTRA.doneOk = true;
  }catch(e){ EXTRA.doneOk = false; }
}
async function ambilInfaq(hid){
  try{ EXTRA.infaq = (await ambilSemua('infaq', hid, 'id,member_id,periode,nominal,tanggal,dicatat_oleh,created_at', 'created_at')).map(normInfaq); EXTRA.infaqOk = true; }
  catch(e){ EXTRA.infaq = []; EXTRA.infaqOk = false; }
}
async function loadExtra(h){
  if(DEMO){
    EXTRA = {...kosongExtra(), hid:h.id, chat:(DEMO.messages||[]).map(normMsg).sort(byTs), done:(DEMO.task_done||[]).map(normDone), infaq:(DEMO.infaq||[]).map(normInfaq)};
    return;
  }
  if(EXTRA.hid===h.id) return;
  EXTRA = {...kosongExtra(), hid:h.id};
  await Promise.all([ambilChat(h.id), ambilDone(h.id), ambilInfaq(h.id)]);
}
let doneT = null, infaqT = null;
function subscribeExtra(hid){
  if(!sb || (extraChannel && extraChannel.__hid===hid) || (!EXTRA.doneOk && !EXTRA.infaqOk)) return;
  if(extraChannel) sb.removeChannel(extraChannel);
  const ch = sb.channel('extra-'+hid);
  if(EXTRA.doneOk) ch.on('postgres_changes', {event:'*', schema:'public', table:'task_done', filter:`house_id=eq.${hid}`}, ()=>{
    clearTimeout(doneT); doneT = setTimeout(async()=>{ const h = house(); if(!h) return; await ambilDone(h.id); bumpCalc(); renderBg(); }, 600);
  });
  if(EXTRA.infaqOk) ch.on('postgres_changes', {event:'*', schema:'public', table:'infaq', filter:`house_id=eq.${hid}`}, ()=>{
    clearTimeout(infaqT); infaqT = setTimeout(async()=>{ const h = house(); if(!h) return; await ambilInfaq(h.id); bumpCalc(); renderBg(); }, 600);
  });
  ch.subscribe(); ch.__hid = hid; extraChannel = ch;
}
/* simpan tarif rumah tanpa menghapus kunci lain di kolom jsonb */
function tarifPatch(h, ubah){
  const {komponen, sewa, kebutuhan, kamar, ...lain} = h.tarif.raw || {};
  const dasar = h.tarif.siap ? {igar:h.tarif.igar} : {};
  return {tarif:{...lain, ...dasar, perlengkapan:h.tarif.perlengkapan, anggaran:h.tarif.anggaran, tambahan:h.tarif.tambahan||{}, ...ubah}};
}
function subscribeRealtime(houseId){
  if(realtimeChannel && realtimeChannel.__hid===houseId) return;
  stopRealtime();
  let t = null;
  const kick = () => { clearTimeout(t); t = setTimeout(async()=>{ try{ await reloadHouse(); renderBg(); }catch(e){} }, 500); };
  const ch = sb.channel('house-'+houseId);
  ['expenses','payments','members','house_rules','iuran_types','periods'].forEach(tbl=>
    ch.on('postgres_changes', {event:'*', schema:'public', table:tbl, filter:`house_id=eq.${houseId}`}, kick));
  ch.on('postgres_changes', {event:'*', schema:'public', table:'houses', filter:`id=eq.${houseId}`}, kick);
  ch.subscribe(); ch.__hid = houseId; realtimeChannel = ch;
}
function stopRealtime(){
  if(realtimeChannel && sb){ sb.removeChannel(realtimeChannel); } realtimeChannel = null;
  if(extraChannel && sb){ sb.removeChannel(extraChannel); } extraChannel = null;
  EXTRA = kosongExtra();
}

/* ---------- rumah contoh: 5 penghuni, igar sama rata + perlengkapan pilihan, belanja 80 hari yang makin hemat ---------- */
/* "coba rumah contoh": rumah kosong di memori, pengunjung mengisi sendiri; tidak ada yang dikirim ke server */
function demoKosong(){
  const b = demoBundle();
  Object.assign(b, {members:[], payments:[], expenses:[], iuran_types:[], house_rules:[], periods:[], task_done:[], messages:[], activity_log:[]});
  Object.assign(b.house, {nama_rumah:'Rumah percobaan', kontak:'', saldo_awal:0, tarif:{}, kategori:KAT_DEFAULT.slice(), tanggal_aktivasi:today()});
  return b;
}
/* rumah contoh terisi: ceritanya rumah buka tanggal 1 bulan lalu, jadi ada DUA bulan data:
   bulan lalu semua lunas & belanja sebulan penuh (sisa kasnya dibawa ke bulan ini),
   bulan ini empat orang lunas, penghuni ketiga baru mencicil */
function demoIsi(){
  const b = demoBundle(), p = thisPeriod(), pl = pShift(p,-1), awal = pl + '-01';
  b.expenses = b.expenses.filter(e=>e.tanggal >= awal);
  b.task_done = b.task_done.filter(x=>x.tanggal >= awal);
  b.members.forEach(m=>{ m.tanggal_gabung = awal; });
  const bulanLalu = b.payments.filter(x=>x.periode===pl);
  const kini = (x, tgl) => { const d = tgl.replace(pl, p); return d > today() ? today() : d; };
  const lunasPenuh = bulanLalu.filter(x=>x.member_id!=='m2')
    .map(x=>({...x, id:'pn'+x.member_id, periode:p, nominal:b.tagihanKini[x.member_id] ?? x.nominal, tanggal_bayar:kini(x, x.tanggal_bayar)}));
  b.payments = bulanLalu.concat(lunasPenuh, b.payments.filter(x=>x.id==='pc2'));
  Object.assign(b.house, {nama_rumah:'Rumah contoh', tanggal_aktivasi:awal, saldo_awal:0});
  /* saldo awal dihitung mundur supaya kas akhir positif (±600–1.800 EGP), sisa bulan lalu yang dibawa
     juga positif (min ±500), dan saldo awal sendiri tidak minus, walau belanjanya acak */
  const jml = a => a.reduce((t,x)=>t + (+x.nominal||0), 0);
  const masukSblm = jml(b.payments.filter(x=>x.tanggal_bayar < p+'-01')), keluarSblm = jml(b.expenses.filter(e=>e.tanggal < p+'-01'));
  let sa = Math.round(600 + Math.random()*1200 - jml(b.payments) - jml(b.infaq||[]) + jml(b.expenses));
  if(sa < 200) sa = Math.round(200 + Math.random()*600);
  const bawa = sa + masukSblm - keluarSblm;
  if(bawa < 500) sa += Math.round(500 + Math.random()*700 - bawa);
  b.house.saldo_awal = sa;
  b.periods = []; delete b.tagihanKini;
  return b;
}
function vDemoPilih(){
  return sheet('Coba rumah contoh', `
    <p class="muted" style="margin:0 2px 14px">Gratis · data tidak disimpan</p>
    <button class="demo-opsi" data-a="demo-mulai" data-v="isi"><span class="do-ic">${ic('home')}</span>
      <span class="sp"><b>Rumah contoh terisi</b><small>Lihat hasil jadinya</small></span>${ic('right')}</button>
    <button class="demo-opsi" data-a="demo-mulai" data-v="kosong"><span class="do-ic kosong">${ic('plus')}</span>
      <span class="sp"><b>Rumah kosong</b><small>Mulai dari nol</small></span>${ic('right')}</button>`);
}
function demoBanner(){
  return `<div class="demo-note">${ic('alert')}<span class="sp">Mode coba · data tidak disimpan</span>
    <button class="btn gold sm" data-a="demo-beli">Beli akses</button></div>`;
}
const DEMO_NAMA_L = ['Dimas','Ilham','Zaka','Faris','Hanif','Rizky','Fikri','Arqam','Luthfi','Naufal','Habib','Rafi','Azzam','Fauzan','Hafidz','Yusuf','Aqil','Syauqi','Irfan','Farhan'];
const DEMO_NAMA_P = ['Aisyah','Nabila','Hana','Salma','Zahra','Fathimah','Khansa','Syifa','Najwa','Alya','Raihana','Nisa','Afifah','Hilya','Qonita','Maryam'];
const DEMO_AREA = ['Hay Asyir',"Hay Sabi'",'Darrasah','Gamaleya','Bawwabah','Madinat Nasr','Tabbah'];
function demoBundle(){
  const hid = 'demo', t = today(), p = thisPeriod();
  /* tiap kali dibuka isinya acak: rumah putra/putri, nama, foto, nominal, area */
  let seed = 1 + Math.floor(Math.random()*2147483645); const rnd = () => (seed = (seed*16807) % 2147483647) / 2147483647;
  const acak = a => { a = a.slice(); for(let i=a.length-1;i>0;i--){ const j = Math.floor(rnd()*(i+1)); [a[i],a[j]] = [a[j],a[i]]; } return a; };
  const antara = (a, b) => a + Math.round(rnd()*(b-a));
  const putri = rnd() < .35;
  const nama5 = acak(putri? DEMO_NAMA_P : DEMO_NAMA_L).slice(0,5);
  const foto5 = acak(AVATAR_DATA.filter(x=>x[1]===(putri?'P':'L')).map(x=>x[0])).slice(0,5);
  const area = DEMO_AREA[Math.floor(rnd()*DEMO_AREA.length)], cicil = antara(5,10)*100;
  const tarif = {igar:TARIF_CONTOH.igar, perlengkapan:TARIF_CONTOH.perlengkapan.map(x=>({...x})), anggaran:9500, tambahan:{m3:300}};
  const N = i => orang[i][0];
  const orang = [
    [nama5[0],['beras','minyak','sabun'],[['Buang sampah setiap pagi','harian'],['Cuci piring setelah makan malam','harian']]],
    [nama5[1],'semua',[['Beli paket WiFi bulanan','bulanan'],['Isi token listrik','bulanan']]],
    [nama5[2],'semua',[['Kontrol & beli stok beras','mingguan'],['Belanja sayur di pasar','mingguan']]],
    [nama5[3],['wifi'],[['Isi ulang galon & tabung gas','mingguan']]],
    [nama5[4],'semua',[['Pel lantai ruang tengah','mingguan'],['Bersihkan kamar mandi','mingguan']]]
  ];
  const members = orang.map(([nama,ikut,tugas],i)=>({id:'m'+i, house_id:hid, nama, no_kamar:null, status:'aktif',
    tanggal_gabung:dShift(t,-240), tanggal_keluar:null, profil:{warna:i, avatar:foto5[i], ikut, tugas:tugas.map(([tt,f])=>({t:tt, f}))}}));
  // rumus sama dengan tagihanOf(): igar + harga perlengkapan yang diikuti
  const punya = (m, id) => m.profil.ikut==='semua' || m.profil.ikut.includes(id);
  const bagiD = (tot, grup, m, per) => per >= SEN_MULAI ? bagiSen(tot, grup.length, grup.indexOf(m)) : r2(tot / grup.length);
  const bill = (m, per) => r2(bagiD(tarif.igar, members, m, per) + (tarif.tambahan[m.id]||0)
    + r2(tarif.perlengkapan.filter(x=>punya(m, x.id)).reduce((a,x)=>a + bagiD(x.harga, members.filter(o=>punya(o, x.id)), m, per), 0)));
  const payments = [];
  const tglBayar = (per, d) => { const s = per+'-'+String(d).padStart(2,'0'); return s > t ? t : s; };
  [-2,-1].forEach(off=>{ const per = pShift(p, off); members.forEach((m,i)=>payments.push({id:`p${off}${i}`, member_id:m.id, periode:per, nominal:bill(m, per), tanggal_bayar:tglBayar(per, 2+i), dicatat_oleh:N(1), status_bayar:'penuh'})); });
  payments.push({id:'pc1', member_id:'m1', periode:p, nominal:bill(members[1], p), tanggal_bayar:tglBayar(p,2), dicatat_oleh:N(1), status_bayar:'penuh'});
  payments.push({id:'pc0', member_id:'m0', periode:p, nominal:bill(members[0], p), tanggal_bayar:tglBayar(p,4), dicatat_oleh:N(0), status_bayar:'penuh'});
  payments.push({id:'pc2', member_id:'m2', periode:p, nominal:cicil, tanggal_bayar:tglBayar(p,5), dicatat_oleh:N(2), status_bayar:'sebagian', alokasi:{igar:cicil}});
  const pola = [
    ['Dapur','Sayur & buah pasar',[90,160]], ['Dapur','Ayam 2 kg',[280,340]], ['Dapur','Beras 10 kg',[240,290]],
    ['Dapur',"Roti 'aish",[15,30]], ['Dapur','Telur 30 butir',[150,180]], ['Dapur','Minyak & bumbu',[70,120]],
    ['Air','Galon air minum',[30,45]], ['Gas','Isi ulang tabung gas',[55,70]], ['Kebersihan','Sabun, pel & sampah',[60,110]],
    ['Lain-lain','Lampu kamar mandi',[35,60]]
  ];
  const expenses = [], sewa = antara(50,70)*100;
  for(let off=0; off<80; off++){
    const d = dShift(t, -off), hemat = off < 40 ? 0.6 + off*0.01 : 1;   // makin dekat hari ini makin hemat
    if(d.slice(8)==='01') expenses.push({kategori:'Sewa', deskripsi:'Sewa flat bulanan', nominal:sewa, is_besar:true, tanggal:d});
    if(d.slice(8)==='03'){ expenses.push({kategori:'Listrik', deskripsi:'Token listrik', nominal:180+Math.round(rnd()*60), is_besar:true, tanggal:d});
                           expenses.push({kategori:'Internet', deskripsi:'Paket WE bulanan', nominal:400, is_besar:true, tanggal:d}); }
    const n = rnd() < .55*hemat+.1 ? (rnd() < .2*hemat ? 2 : 1) : 0;
    for(let k=0;k<n;k++){
      const q = pola[Math.floor(rnd()*pola.length)];
      expenses.push({kategori:q[0], deskripsi:q[1], nominal:Math.round((q[2][0]+rnd()*(q[2][1]-q[2][0]))*(0.7+0.3*hemat)), tanggal:d});
    }
  }
  expenses.forEach((e,i)=>{ Object.assign(e, {id:'e'+i, house_id:hid, is_besar:!!e.is_besar, dicatat_oleh:orang[i%orang.length][0]}); });
  /* tugas selesai 14 hari terakhir: tiap penghuni beda kerajinan, supaya papan poin tidak seri. Hari ini sengaja kosong. */
  const rajin = acak([.95, .55, .8, .35, .7]), task_done = [];
  members.forEach((m,i)=>m.profil.tugas.forEach((tg,k)=>{
    for(let off=1; off<=14; off++){
      const kena = tg.f==='harian' ? rnd() < rajin[i] : (off % 7 === (i+k) % 7 && rnd() < rajin[i] + .2);
      if(kena) task_done.push({id:`d${i}${k}${off}`, house_id:hid, member_nama:m.nama, tugas:tg.t, tanggal:dShift(t,-off), dicatat_oleh:m.nama});
    }
  }));
  const lalu = menit => new Date(Date.now() - menit*60e3).toISOString();
  const messages = [
    [N(1), "Assalamu'alaikum. Token listrik tinggal 12, besok pagi aku isi ya.", 1500],
    [N(2), "Siap. Sekalian titip roti 'aish 10, uangnya dari kas.", 1490],
    [N(0), 'Sampah sudah aku buang tadi. Malam ini giliran cuci piring siapa?', 1470],
    [N(4), 'Aku, habis isya.', 1468],
    [N(3), 'Galon tinggal satu. Sore ini aku isi ulang sama gas sekalian.', 190],
    [N(2), 'Iuran bulan ini baru aku cicil '+cicil+' ya, sisanya awal pekan depan insyaallah.', 120],
    [N(1), "Oke. Jangan lupa besok kajian di "+DEMO_AREA[(DEMO_AREA.indexOf(area)+1)%DEMO_AREA.length]+", berangkat bareng jam 4.", 38]
  ].map(([n, isi, mnt], i)=>({id:'c'+i, house_id:hid, member_nama:n, isi, created_at:lalu(mnt)}));
  return {
    task_done, messages,
    house:{id:hid, nama_rumah:'Rumah Masisir '+area, kontak:'+20 10 1234 5678', kode_aktivasi:'000000000', tanggal_aktivasi:dShift(t,-240),
      popup_freq:'harian', saldo_awal:antara(40,80)*100, kategori:KAT_DEFAULT.slice(), tarif},
    members, payments, expenses, tagihanKini:Object.fromEntries(members.map(m=>[m.id, bill(m, p)])),
    iuran_types:[],
    house_rules:[
      'Iuran bulanan dibayar paling lambat tanggal 5.',
      'Catat setiap belanja rumah di hari yang sama.',
      'Jaga ketenangan setelah pukul 23.00 — ada yang sedang persiapan ujian.',
      'Tamu menginap maksimal 3 malam dan dikabarkan ke penghuni lain.',
      'Piring kotor dicuci sebelum tidur, dapur dirapikan setelah dipakai.'
    ].map((d,i)=>({id:'h'+i, deskripsi:d, urutan:i+1, aktif:true})),
    activity_log:[{id:'l1', member_nama:N(2), aksi:'Catat iuran '+N(2)+' '+cicil+' EGP', tabel_terkait:'payments', created_at:new Date().toISOString()}],
    periods:[]
  };
}

/* ---------- perhitungan (di-cache, dibuang tiap data berubah) ---------- */
let calcCache = new Map(), calcVer = 0;
function bumpCalc(){ calcVer++; calcCache = new Map(); }
function memo(key, fn){ const k = calcVer+'|'+key; if(!calcCache.has(k)) calcCache.set(k, fn()); return calcCache.get(k); }
const aktif = h => memo('aktif', ()=> h.members.filter(m=>m.status==='aktif'||m.status==='cuti'));
/* terbaru di atas: tanggal, lalu waktu dicatat (yang baru dicatat hari ini tidak tenggelam di bawah catatan lama) */
const byNewest = (a, b) => b.tanggal.localeCompare(a.tanggal) || String(b.created||'').localeCompare(String(a.created||''));
/* penghuni yang sudah bergabung pada bulan p (penghuni baru tidak ditagih untuk bulan sebelum ia masuk) */
const aktifDi = (h, p) => memo('aktifDi:'+p, ()=> aktif(h).filter(m=>!m.tglGabung || m.tglGabung.slice(0,7) <= p));
const expIn = (h, pfx) => memo('exp:'+pfx, ()=> h.expenses.filter(e=>e.tanggal.startsWith(pfx)).sort(byNewest));
const expBetween = (h, a, b) => h.expenses.filter(e=>e.tanggal>=a && e.tanggal<=b).sort(byNewest);
const sum = list => r2(list.reduce((a,e)=>a+(+e.nominal||0), 0));
const keluar = (h, pfx) => memo('sum:'+pfx, ()=> sum(expIn(h, pfx)));
function perKat(list){
  const m = {}; list.forEach(e=>{ m[e.kategori] = (m[e.kategori]||0) + (+e.nominal||0); });
  return Object.entries(m).map(([k,v])=>({k,v})).sort((a,b)=>b.v-a.v);
}
const pct = (now, before) => before ? Math.round((now-before)/before*100) : null;
/* belanja harian rutin: belanja besar (sewa, servis, dll.) tidak ikut, supaya tren hemat/boros terlihat jujur */
const dailyTotals = h => memo('daily', ()=>{ const m = {}; h.expenses.forEach(e=>{ if(!e.besar) m[e.tanggal] = (m[e.tanggal]||0) + e.nominal; }); return m; });
function rolling(h, ds, n=7){ const d = dailyTotals(h); let s = 0; for(let i=0;i<n;i++) s += d[dShift(ds,-i)]||0; return s/n; }
/* ---------- iuran per orang ----------
   Semua angka yang diinput adalah TOTAL RUMAH per bulan.
   Igar per orang        = total igar ÷ jumlah anggota aktif
   Perlengkapan per orang = total item ÷ jumlah anggota yang ikut item itu
   Tambahan kamar         = nominal tetap per orang (sekamar sendiri / lebih sepi), di luar pembagian igar
   Iuran orang = igar per orang + tambahan kamar + jumlah perlengkapan yang dia ikut
   Sisa sen (mis. 6.000 ÷ 7 = 857,142…) mulai SEN_MULAI dibagikan: 1 sen tambahan untuk beberapa orang pertama
   (urut tanggal gabung, lalu id), jadi jumlah tagihan semua orang PERSIS sama dengan total rumah.
   Bulan sebelumnya tetap dibulatkan per orang seperti dulu, supaya pembayaran lama tidak tiba-tiba kurang 1 sen. */
const SEN_MULAI = '2027-01';
const urutBagi = (a, b) => String(a.tglGabung||'').localeCompare(String(b.tglGabung||'')) || String(a.id).localeCompare(String(b.id));
/* bagian orang ke-'ke' (0 = pertama) dari total dibagi n orang, dalam sen */
function bagiSen(total, n, ke){ const sen = Math.round((+total||0)*100), dasar = Math.floor(sen / n); return (dasar + (ke < sen - dasar*n ? 1 : 0)) / 100; }
const r2 = n => Math.round((+n||0)*100)/100;
const ikutItems = (h, ikut) => ikut==='semua' ? h.tarif.perlengkapan : h.tarif.perlengkapan.filter(x=>ikut.includes(x.id));
const ikutPunya = (ikut, itemId) => ikut==='semua' || ikut.includes(itemId);
/* selfId: orang yang dihitung (dia selalu dianggap ikut dibagi, walau belum disimpan / baru ditambah) */
function rincianIkut(h, ikut, selfId, p){
  p = p || thisPeriod();
  const lain = aktif(h).filter(m=>m.id!==selfId), nOrang = lain.length + 1;
  /* orang yang dihitung; belum tersimpan (formulir anggota baru) = paling akhir */
  const aku = h.members.find(m=>m.id===selfId) || {id:'\uffff', tglGabung:'\uffff'};
  const bagi = (total, grup) => p >= SEN_MULAI ? bagiSen(total, grup.length + 1, grup.concat(aku).sort(urutBagi).indexOf(aku)) : r2(total / (grup.length + 1));
  const items = ikutItems(h, ikut).map(x=>{ const grup = lain.filter(m=>ikutPunya(m.profil.ikut, x.id));
    return {...x, n:grup.length + 1, per:bagi(x.harga, grup)}; });
  const igar = bagi(h.tarif.igar, lain), perl = r2(items.reduce((a,x)=>a+x.per, 0));
  const kamar = selfId!=null? r2(kamarDi(h.tarif.tambahan, selfId, p)) : 0;
  return { igar, kamar, nOrang, items, perl, total:r2(igar + kamar + perl) };
}
/* ---------- tambahan kamar per bulan ----------
   {memberId: [{dari:'YYYY-MM', n}]} urut 'dari'. Nilai bulan p = entri terakhir yang dari <= p ('' = sejak awal).
   Jadi bisa mulai bulan ini, bulan depan, atau mundur ke bulan lalu (bulan lalu yang belum dibayar jadi tunggakan). */
function rapikanTambahan(t){
  const out = {};
  for(const [k, v] of Object.entries(t||{})){
    let l = Array.isArray(v)? v.filter(x=>x && typeof x==='object').map(x=>({dari:String(x.dari||''), n:Math.max(0, Math.round((+x.n||0)*100)/100)}))
      : [{dari:'', n:Math.max(0, Math.round((+v||0)*100)/100)}];
    l.sort((a,b)=>a.dari.localeCompare(b.dari));
    l = l.filter((x,i)=> i===l.length-1 || x.dari!==l[i+1].dari);                 // bulan sama: yang terakhir
    l = l.filter((x,i)=> i? x.n!==l[i-1].n : x.n>0);                              // buang awal 0 & ulangan
    if(l.length) out[String(k)] = l;
  }
  return out;
}
function kamarDi(tb, id, p){ const l = (tb||{})[String(id)]; let n = 0; if(l) for(const x of l) if(!x.dari || x.dari <= p) n = x.n; return n; }
/* salinan baru: mulai bulan 'dari' nominal n (perubahan sesudah bulan itu yang sudah dijadwalkan ikut diganti) */
function kamarSet(tb, id, dari, n){
  const out = JSON.parse(JSON.stringify(tb||{})), k = String(id);
  out[k] = (out[k]||[]).filter(x=>(x.dari||'') < dari).concat([{dari, n:r2(n)}]);
  return rapikanTambahan(out);
}
const rincian = (h, m, p) => { p = p || thisPeriod(); return memo('rinci:'+m.id+':'+p, ()=> rincianIkut(h, m.profil.ikut, m.id, p)); };
const tagihanOf = (h, m, p) => { p = p || thisPeriod(); return memo('bill:'+m.id+':'+p, ()=> rincian(h, m, p).total); };
/* catatan singkat paket: "Full", "WiFi saja", "Tanpa WiFi", "Igar saja" */
function paketLabelIkut(h, ikut){
  const all = h.tarif.perlengkapan; if(!all.length) return '';
  const items = ikutItems(h, ikut);
  if(items.length===all.length) return 'Full';
  if(!items.length) return 'Igar saja';
  const tidak = all.filter(x=>!items.includes(x));
  return tidak.length < items.length ? 'Tanpa '+tidak.map(x=>x.nama).join(', ') : items.map(x=>x.nama).join(', ')+' saja';
}
const paketLabel = (h, m) => paketLabelIkut(h, m.profil.ikut);
const paidOf = (h, id, p) => memo('paid:'+id+':'+p, ()=> sum(h.payments.filter(x=>x.memberId===id && x.period===p)));
/* Pembagian iuran berubah (tarif diubah, perlengkapan dicentang/lepas, anggota masuk/keluar, tambahan kamar):
   catatan pembayaran TIDAK PERNAH diubah nominalnya, supaya kas = uang yang benar-benar diterima.
   - tagihan naik  -> yang sudah lunas jadi "kurang" sebesar selisihnya (tanda lunas dilepas, nominal tetap)
   - tagihan turun -> kelebihannya tercatat sebagai "lebih bayar" (status tetap lunas, uang tidak dianggap dikembalikan)
   Yang disentuh: bulan ini + bulan depan yang sudah dibayar di muka. Bulan lalu hanya kalau tambahan kamar ditagih mundur. */
async function sesuaikanLunas(kamarLama){   // kamarLama: tarif.tambahan sebelum diubah (dari profil penghuni)
  const h = house(), p = thisPeriod();
  if(!h) return [];
  bumpCalc();
  const ubah = [];
  const naikDi = (id, pp) => kamarLama? r2(kamarDi(h.tarif.tambahan, id, pp) - kamarDi(kamarLama, id, pp)) : 0;
  for(const pp of [...new Set(h.payments.map(x=>x.period))].sort()) for(const m of aktif(h)){
    if(pp < p && !(naikDi(m.id, pp) > 0.005)) continue;
    const penuh = h.payments.filter(x=>x.memberId===m.id && x.period===pp && x.penuh);
    if(!penuh.length) continue;
    const kurang = katRinci(h, m, pp).sisa;
    if(kurang > 0.005) ubah.push({m, period:pp, kurang, recs:penuh});
  }
  for(const u of ubah) for(const x of u.recs) await updateRow('payments', x.id, {status_bayar:'sebagian'});
  if(ubah.length) await catatLog(getMe()||'—', (kamarLama? 'Tambahan kamar ditagih' : 'Tagihan naik')+' (belum dibayar): '
    + ubah.map(u=>`${u.m.nama}${u.period!==p? ' '+pShort(u.period) : ''} kurang ${nf.format(u.kurang)}`).join(', '), 'payments');
  return ubah;
}
async function selesaiUbahIuran(pesan, kamarLama){
  let ubah = [];
  try{ ubah = await sesuaikanLunas(kamarLama); if(ubah.length) await reloadHouse(); }
  catch(e){ toast('Gagal menyesuaikan iuran: '+(e.message||e)); }
  render();
  if(ubah.length) return toast(`${kamarLama? 'Tambahan kamar ditagih' : 'Tagihan naik'}: ${ubah.map(u=>u.m.nama+' kurang '+nf.format(u.kurang)).join(', ')}`);
  toast(pesan);
}
/* sekali ditandai lunas (geser / pelunasan), status bulan itu TETAP lunas walau pembagian perlengkapan
   berubah belakangan (mis. orang lain berhenti ikut WiFi). Data lama tanpa tanda: dibandingkan nominalnya. */
const lunasPenuh = (h, id, p) => memo('penuh:'+id+':'+p, ()=> h.payments.some(x=>x.memberId===id && x.period===p && x.penuh));
function statusOf(h, m, p){
  const paid = paidOf(h, m.id, p), bill = tagihanOf(h, m, p);
  if(paid<=0) return 'belum';
  if(lunasPenuh(h, m.id, p)) return 'lunas';
  /* ada pembayaran berkategori: lunas hanya kalau SEMUA kategori lunas (bayar WiFi tidak melunasi igar) */
  if(h.payments.some(x=>x.memberId===m.id && x.period===p && x.alokasi)) return katRinci(h, m, p).cats.every(c=>c.st==='lunas') ? 'lunas' : 'kurang';
  return (bill && paid < bill - 0.005) ? 'kurang' : 'lunas';
}
/* ---------- iuran per kategori ----------
   Tagihan penghuni = igar (sewa) + bagiannya di tiap perlengkapan (WiFi, air, listrik, …). Pembayaran baru menyimpan
   alokasi per kategori. Pembayaran lama tanpa alokasi TIDAK diubah di database; untuk tampilan dibagi berurutan
   (igar dulu, lalu perlengkapan sesuai urutan tarif). Alokasi ke kategori yang sudah dihapus dihitung "lebih". */
const KAT_IGAR = 'igar', KAT_KAMAR = 'tambahan-kamar';
/* tanggal bayar singkat: "5 Sep"; beberapa kali bayar: "5, 12 & 20 Sep" (bulan beda: "28 Agu & 3 Sep") */
const tglPendek = d => d? dLabel(d).replace(/ \d{4}$/, '') : '';
function tglDaftar(ds){
  ds = [...new Set(ds.filter(Boolean))].sort(); if(!ds.length) return '';
  const lbl = ds.map(tglPendek), satuBulan = ds.every(d=>d.slice(0,7)===ds[0].slice(0,7));
  const x = satuBulan? ds.map(d=>String(+d.slice(8))) : lbl;
  if(satuBulan) x[x.length-1] = lbl[lbl.length-1];
  return x.length>1? x.slice(0,-1).join(', ')+' & '+x[x.length-1] : x[0];
}
const tglBayarOf = (h, id, p) => tglDaftar(h.payments.filter(x=>x.memberId===id && x.period===p).map(x=>x.tanggal));
const KAT_ST_LABEL = {belum:'Belum dibayar', sebagian:'Dibayar sebagian', lunas:'Lunas'};
const KAT_ST_CLS = {belum:'belum', sebagian:'sebagian', lunas:'lunas'};
function katTagihan(h, m, p){
  const c = rincian(h, m, p);
  return [{k:KAT_IGAR, nama:'Igar (sewa)', tagihan:c.igar}, {k:KAT_KAMAR, nama:'Tambahan kamar', tagihan:c.kamar}, ...c.items.map(x=>({k:x.id, nama:x.nama, tagihan:x.per}))].filter(x=>x.tagihan>0);
}
const namaKat = (h, k) => k===KAT_IGAR? 'Igar (sewa)' : k===KAT_KAMAR? 'Tambahan kamar' : ((h.tarif.perlengkapan.find(x=>x.id===k)||{}).nama || 'Kategori lama');
const katRinci = (h, m, p) => memo('kat:'+m.id+':'+p, ()=>{
  const cats = katTagihan(h, m, p).map(c=>({...c, bayar:0, tgl:[]})), idx = new Map(cats.map((c,i)=>[c.k, i]));
  const recs = h.payments.filter(x=>x.memberId===m.id && x.period===p);
  let lepas = 0, lebih = 0; const lepasTgl = [];
  for(const x of recs.slice().sort((a,b)=>(a.tanggal||'').localeCompare(b.tanggal||''))){
    if(!x.alokasi){ lepas += x.nominal; lepasTgl.push([x.nominal, x.tanggal]); continue; }
    let t = 0;
    for(const [k, v] of Object.entries(x.alokasi)){ t += v; if(idx.has(k)){ const c = cats[idx.get(k)]; c.bayar += v; c.tgl.push(x.tanggal); } else lebih += v; }
    lepas += Math.max(0, x.nominal - t);
  }
  /* uang tanpa alokasi (data lama) dibagi berurutan; tanggalnya ikut ke kategori yang kebagian */
  let sisaLepas = lepas;
  /* tambahan kamar paling akhir: uang lama tanpa rincian dibayar sebelum tambahan itu ada */
  for(const c of [...cats.filter(c=>c.k!==KAT_KAMAR), ...cats.filter(c=>c.k===KAT_KAMAR)]){ if(sisaLepas <= 0.005) break; const ruang = r2(c.tagihan - c.bayar); if(ruang > 0){ const a = Math.min(ruang, sisaLepas); c.bayar += a; sisaLepas -= a; c.tgl.push(...lepasTgl.map(z=>z[1])); } }
  lepas = sisaLepas;
  lebih = r2(lebih + lepas);
  cats.forEach(c=>{ c.bayar = r2(c.bayar); c.sisa = Math.max(0, r2(c.tagihan - c.bayar)); c.lebih = Math.max(0, r2(c.bayar - c.tagihan));
    c.st = c.sisa <= 0.005 ? 'lunas' : c.bayar > 0.005 ? 'sebagian' : 'belum'; });
  return {cats, lebih:r2(lebih + cats.reduce((a,c)=>a+c.lebih, 0)), tagihan:r2(cats.reduce((a,c)=>a+c.tagihan, 0)), bayar:r2(cats.reduce((a,c)=>a+c.bayar, 0) + lebih), sisa:r2(cats.reduce((a,c)=>a+c.sisa, 0))};
});
/* satu pembayaran berkategori -> teks singkat "Igar 500 · WiFi 120" */
const alokTeks = (h, a) => a? Object.entries(a).map(([k,v])=>`${namaKat(h,k)} ${nf.format(v)}`).join(' · ') : '';
/* rekap rumah per kategori untuk satu bulan: tagihan, dibayar, sisa, jumlah penghuni per status */
function katRumah(h, p){
  const o = new Map();
  aktifDi(h, p).forEach(m=>katRinci(h, m, p).cats.forEach(c=>{
    const r = o.get(c.k) || {k:c.k, nama:c.nama, tagihan:0, bayar:0, sisa:0, n:{belum:0, sebagian:0, lunas:0}};
    r.tagihan += c.tagihan; r.bayar += Math.min(c.bayar, c.tagihan); r.sisa += c.sisa; r.n[c.st]++; o.set(c.k, r); }));
  return [...o.values()].map(r=>({...r, tagihan:r2(r.tagihan), bayar:r2(r.bayar), sisa:r2(r.sisa), st: r.sisa<=0.005? 'lunas' : r.bayar>0.005? 'sebagian' : 'belum'}));
}
function katRumahCard(h, p){
  const rs = katRumah(h, p); if(!rs.length) return '';
  return `<div class="card list kat-iu">${rs.map(r=>`<div class="ki-row">
      <span class="bd"><b>${esc(r.nama)}</b><small>Masuk ${nf.format(r.bayar)} dari ${nf.format(r.tagihan)}${r.n.sebagian? ` · ${r.n.sebagian} nyicil` : ''}${r.n.belum? ` · ${r.n.belum} belum` : ''}</small>
        <span class="ki-bar" aria-hidden="true"><i style="width:${r.tagihan? Math.min(100, Math.round(r.bayar/r.tagihan*100)) : 0}%"></i></span></span>
      <span class="rt"><span class="st st-${KAT_ST_CLS[r.st]}">${r.st==='lunas'? 'Lunas' : 'Sisa '+nf.format(r.sisa)}</span></span></div>`).join('')}</div>`;
}
/* ---------- tunggakan: sisa iuran bulan-bulan sebelumnya ----------
   Data bulan lalu tidak pernah diubah; yang belum lunas tetap tercatat di bulannya sendiri dan pembayarannya juga
   dicatat ke bulan itu (per kategori). Hanya bulan yang iurannya memang dipakai (ada minimal satu pembayaran di
   rumah itu) yang dihitung, supaya bulan sebelum rumah memakai fitur iuran tidak tiba-tiba jadi hutang. Maks 12 bulan. */
const bln3p = p => bln3(+p.slice(5)-1);
function bulanIuran(h){ return memo('blnIur', ()=> new Set(h.payments.map(x=>x.period))); }
function tunggakanOf(h, m, p){
  p = p || thisPeriod();
  return memo('tung:'+m.id+':'+p, ()=>{
    if(!h.tarif.siap || m.status==='keluar') return {list:[], total:0};
    const dipakai = bulanIuran(h), awal = [h.tanggalAktivasi, m.tglGabung].filter(Boolean).map(d=>d.slice(0,7)).sort().pop() || '';
    const list = [];
    for(let i=1; i<=12; i++){
      const pp = pShift(p, -i); if(awal && pp < awal) break;
      if(!dipakai.has(pp) || statusOf(h, m, pp)==='lunas') continue;
      const kr = katRinci(h, m, pp), sisa = ALOK_OK? kr.sisa : Math.max(0, r2(tagihanOf(h, m, pp) - paidOf(h, m.id, pp)));
      if(sisa > 0.005) list.push({p:pp, sisa, cats:kr.cats.filter(c=>c.sisa>0.005)});
    }
    list.sort((a,b)=>a.p.localeCompare(b.p));   // paling lama dulu
    return {list, total:r2(list.reduce((a,x)=>a+x.sisa, 0))};
  });
}
const tungTeks = t => t.list.map(x=>bln3p(x.p)+' '+nf.format(x.sisa)).join(' · ');
/* kartu ringkas di halaman Iuran: siapa masih punya tunggakan */
function tunggakanCard(h, p){
  const rows = aktif(h).map(m=>({m, t:tunggakanOf(h, m, p)})).filter(r=>r.t.total>0); if(!rows.length) return '';
  const me = getMe();
  return `<div class="sec"><h2>Tunggakan bulan lalu</h2><span class="tiny">${rows.length} orang</span></div>
    <div class="card list tung-card">${rows.map(({m, t})=>`<div class="tung-row">${avatar(m)}
      <span class="bd"><b>${esc(m.nama)}</b><small>${t.list.map(x=>`${pLabel(x.p).split(' ')[0]}: ${x.cats.length? x.cats.map(c=>esc(c.nama.replace(' (sewa)',''))+' '+nf.format(c.sisa)).join(', ') : nf.format(x.sisa)}`).join(' · ')}</small></span>
      <span class="rt"><b>${nf.format(t.total)}</b>${m.nama===me? `<button class="chip tung-bayar" data-a="tung-bayar" data-id="${m.id}" data-v="${t.list[0].p}">Bayar</button>` : ''}</span></div>`).join('')}</div>`;
}
/* rincian & form bayar per kategori di lembar iuran penghuni */
function katSheet(h, m, p, milik){
  const kr = katRinci(h, m, p), bisa = milik && kr.sisa > 0.005;
  /* satu baris per kategori: ketuk bulatan = bayar lunas kategori itu, angka di kanan bisa diubah kalau mau nyicil */
  return `<h3 class="iu-h">Per kategori${bisa? ' <small>· ketuk yang mau dibayar</small>' : ''}</h3>
    <div class="iu-kat">${kr.cats.map(c=>{
      const buka = bisa && c.sisa>0.005;
      return `<div class="ik-row ${c.st==='lunas'?'lunas':''}" ${buka? `data-a="kat-tog" data-v="${esc(c.k)}"` : ''}>
        ${buka? `<button class="ik-cek" aria-label="${esc(c.nama)}" aria-pressed="false">${ic('check')}</button>` : `<span class="ik-cek" aria-hidden="true">${ic('check')}</span>`}
        <span class="bd"><b>${esc(c.nama)}</b><small class="ks-${KAT_ST_CLS[c.st]}">${c.st==='lunas'? 'Lunas' : c.st==='sebagian'? 'Sisa '+nf.format(c.sisa)+' dari '+nf.format(c.tagihan) : 'Belum · '+nf.format(c.tagihan)}</small>${c.tgl.length? `<small class="ik-tgl">${ic('clock')} Dibayar ${tglDaftar(c.tgl)}</small>` : ''}</span>
        ${buka? `<input class="b-kat" type="number" inputmode="decimal" min="0" max="${c.sisa}" step="any" data-k="${esc(c.k)}" data-sisa="${c.sisa}" placeholder="${nf.format(c.sisa)}" aria-label="Bayar ${esc(c.nama)}">`
          : `<b class="ik-amt">${nf.format(c.bayar)}</b>`}</div>`; }).join('')}
      ${kr.lebih>0.005? `<p class="tiny">Lebih bayar ${nf.format(kr.lebih)} EGP (tetap di kas, tidak dipakai untuk kategori lain).</p>` : ''}</div>
    ${bisa? `<div class="iu-form ik-foot">
      <div class="ik-tot"><span aria-live="polite"><small>Dibayar sekarang</small><b id="b-total">0 EGP</b><small id="b-sisa"></small></span>
        <button class="chip" data-a="kat-isi" data-v="">Pilih semua</button></div>
      <div id="err-f" class="err" hidden></div>
      <div class="ik-aksi"><input id="b-tgl" type="date" value="${today()}" max="${today()}" aria-label="Tanggal bayar">
        <button class="btn gold" data-a="sv-bayar" data-id="${m.id}" disabled>${ic('check')} Simpan</button></div></div>` : ''}`;
}
/* form bayar per kategori: satu transaksi, alokasi per kategori, tiap kategori maksimal sisanya */
let bayarSibuk = false;
function totalKatIsi(){
  let total = 0, sisa = 0, salah = false;
  const inputs = [...document.querySelectorAll('.b-kat')];
  if(!inputs.length) return;
  for(const i of inputs){
    const n = r2(i.value), batas = +i.dataset.sisa, row = i.closest('.ik-row');
    const invalid = i.validity.badInput || n<0 || n>batas;
    i.setAttribute('aria-invalid', invalid);
    salah ||= invalid;
    total += n; sisa += Math.max(0,batas-n);
    row.classList.toggle('on', n>0);
    row.querySelector('.ik-cek').setAttribute('aria-pressed', n>0);
  }
  document.getElementById('b-total').textContent = egp(r2(total));
  document.getElementById('b-sisa').textContent = salah? t('Periksa nominal yang ditandai.') :
    !total? '' : r2(sisa)? t('Sisa')+' '+egp(r2(sisa)) : t('Lunas');
  document.querySelector('.ik-foot [data-a="sv-bayar"]').disabled = salah || !total || bayarSibuk;
  document.querySelector('.ik-foot [data-a="kat-isi"]').textContent = t(!salah && !r2(sisa)? 'Kosongkan' : 'Pilih semua');
}
document.addEventListener('input', e=>{ if(e.target.classList && e.target.classList.contains('b-kat')) totalKatIsi(); });
async function simpanBayarKat(h, id, me){
  if(bayarSibuk) return;   // cegah ketukan ganda = transaksi dobel
  const p = S.period||thisPeriod(), m = h.members.find(x=>x.id===id); if(!m) return;
  if(!me) return ferr('Pilih dulu namamu di beranda (ikon bulat kiri atas).');
  if(m.nama!==me) return ferr(t('Hanya ')+m.nama+t(' yang bisa mengubah iurannya sendiri.'));
  const kr = katRinci(h, m, p), alok = {};
  for(const i of document.querySelectorAll('.b-kat')){
    const n = r2(parseFloat(i.value)||0), c = kr.cats.find(x=>x.k===i.dataset.k);
    if(!c || !n) continue;
    if(n < 0) return ferr('Nominal tidak boleh minus.');
    if(n > c.sisa + 0.005) return ferr(c.nama+': lebih dari sisa tagihan ('+egp(c.sisa)+').');
    alok[c.k] = n;
  }
  const n = r2(Object.values(alok).reduce((a,v)=>a+v, 0)), tgl = val('b-tgl')||today();
  if(!(n>0)) return ferr('Isi nominal minimal satu kategori.');
  if(tgl > today()) return ferr('Tanggal tidak boleh di masa depan.');
  const penuh = kr.cats.every(c=>c.sisa - (alok[c.k]||0) <= 0.005);
  {
    const ok = await aksiBayar(async()=>{
      await transaksiBaru('payments', {house_id:h.id, member_id:id, periode:p, nominal:n, tanggal_bayar:tgl, dicatat_oleh:me, status_bayar: penuh? 'penuh' : 'sebagian', alokasi:alok});
      await catatLog(me, `Catat iuran ${m.nama} ${pShort(p)} ${nf.format(n)} EGP (${alokTeks(h, alok)})`, 'payments');
    });
    if(ok){
      bumpCalc(); const hn = house(), mn = hn.members.find(x=>x.id===id)||m, kb = katRinci(hn, mn, p);
      const lunasBaru = kb.cats.filter(c=>alok[c.k] && c.st==='lunas').map(c=>c.nama);
      S.sheet = null; render();
      toast(penuh? m.nama+' lunas '+pLabel(p).split(' ')[0]+' · saldo +'+egp(n) : (lunasBaru.length? lunasBaru.join(', ')+' lunas · ' : 'Tercatat '+egp(n)+' · ')+'sisa '+egp(kb.sisa));
    }
  }
}
/* ---------- bayar di muka: lunasi beberapa bulan sekaligus ----------
   Tiap bulan tetap jadi satu pembayaran di bulannya sendiri (periode = bulan itu, tanggal bayar = hari ini),
   jadi status, tunggakan & laporan per bulan tidak berubah cara hitungnya. Maks MAJU_BULAN ke depan. */
const MAJU_BULAN = 6;
function sisaBulan(h, m, pp){
  if(ALOK_OK){
    const alok = Object.fromEntries(katRinci(h, m, pp).cats.filter(c=>c.sisa>0.005).map(c=>[c.k, c.sisa]));
    return {n:r2(Object.values(alok).reduce((a,v)=>a+v, 0)), alok};
  }
  return {n:Math.max(0, r2(tagihanOf(h, m, pp) - paidOf(h, m.id, pp))), alok:null};
}
const blnTahun = (pp, acuan) => bln3p(pp) + (pp.slice(0,4)!==acuan.slice(0,4)? ' '+pp.slice(2,4) : '');
function mukaSheet(h, m, p){
  const kini = thisPeriod();
  if(p < kini || !h.tarif.siap || !tagihanOf(h, m, p)) return '';
  const list = [];
  for(let pp = kini; pp <= pShift(kini, MAJU_BULAN); pp = pShift(pp, 1)){
    const s = sisaBulan(h, m, pp), lunas = statusOf(h, m, pp)==='lunas' || s.n <= 0.005;
    list.push({p:pp, n:s.n, lunas});
  }
  const semua = list.every(x=>x.lunas);
  return `<h3 class="iu-h">Bayar beberapa bulan sekaligus</h3>
    <p class="tiny muka-info">${semua? `Iuran sampai ${pLabel(list[list.length-1].p)} sudah lunas semua.` : 'Ketuk bulan yang mau dilunasi. Tiap bulan dicatat ke bulannya sendiri.'}</p>
    <div class="muka">${list.map(x=>{ const on = !x.lunas && x.p===p;
      return `<button class="muka-b ${x.lunas?'lunas':''} ${on?'on':''}" ${x.lunas? 'disabled' : `data-a="muka-tog" data-v="${x.p}" data-n="${x.n}" aria-pressed="${on}"`}>
        <b>${blnTahun(x.p, kini)}</b><small>${x.lunas? ic('check')+' Lunas' : nf.format(x.n)}</small></button>`; }).join('')}</div>
    ${semua? '' : `<button class="btn gold block mt-s" id="muka-sv" data-a="sv-muka" data-id="${m.id}">${mukaLabel(list.filter(x=>!x.lunas && x.p===p))}</button>`}`;
}
function mukaLabel(dipilih){
  if(!dipilih.length) return 'Pilih bulannya dulu';
  const tot = r2(dipilih.reduce((a,x)=>a+(+x.n||0), 0));
  return `${ic('check')} Lunasi ${dipilih.length} bulan · ${nf.format(tot)} EGP`;
}
function mukaTotal(){
  const pil = [...document.querySelectorAll('.muka-b.on')].map(b=>({n:+b.dataset.n}));
  const b = document.getElementById('muka-sv'); if(b){ b.innerHTML = mukaLabel(pil); b.classList.toggle('off', !pil.length); }
}
async function simpanMuka(h, id, me){
  if(bayarSibuk) return;
  const m = h.members.find(x=>x.id===id); if(!m) return;
  if(!me) return toast('Pilih dulu namamu di beranda (ikon bulat kiri atas).');
  if(m.nama!==me) return toast(t('Hanya ')+m.nama+t(' yang bisa mengubah iurannya sendiri.'));
  const ps = [...document.querySelectorAll('.muka-b.on')].map(b=>b.dataset.v).sort();
  if(!ps.length) return toast('Pilih minimal satu bulan.');
  const rows = ps.map(pp=>({pp, ...sisaBulan(h, m, pp)})).filter(x=>x.n > 0.005);
  if(!rows.length) return toast('Bulan yang dipilih sudah lunas.');
  const tot = r2(rows.reduce((a,x)=>a+x.n, 0)), kini = thisPeriod(), nama = rows.map(x=>blnTahun(x.pp, kini)).join(', ');
  {
    const masuk=[];
    const ok = await aksiBayar(async()=>{
      for(const x of rows){
        await transaksiBaru('payments', {house_id:h.id, member_id:id, periode:x.pp, nominal:x.n, tanggal_bayar:today(), dicatat_oleh:me, status_bayar:'penuh', ...(x.alok? {alokasi:x.alok} : {})});
        masuk.push(x);
      }
      await catatLog(me, `Bayar iuran ${m.nama} ${rows.map(x=>pShort(x.pp)).join(', ')} ${nf.format(tot)} EGP`, 'payments');
    });
    if(ok){ bumpCalc(); S.sheet = null; render(); getar('sukses'); toast(`${m.nama} lunas ${nama} · saldo +${egp(tot)}`); }
    else if(masuk.length && masuk.length<rows.length){
      const daftar=masuk.map(x=>pShort(x.pp)).join(', ');
      await catatLog(me, 'Bayar iuran '+m.nama+' '+daftar+' · '+egp(r2(masuk.reduce((n,x)=>n+x.n,0))), 'payments');
      try{ await reloadHouse(); }catch(_){ statusJaringan(true); }
      S.sheet=null; render();
      toast(daftar+' · '+t('Tersimpan sebagian. Periksa sisa bulan sebelum membayar lagi.'));
    }
  }
}
const STATUS_LABEL ={lunas:'Sudah bayar', kurang:'Nyicil', belum:'Belum bayar'};
const STATUS_CLS = {lunas:'lunas', kurang:'sebagian', belum:'belum'};
/* Dua cara melihat uang masuk per bulan:
   - KAS (masuk, infaqMasuk, lainMasuk, arusKas): menurut TANGGAL uang diterima. Bayar di muka untuk Januari yang
     diterima 20 Desember = masuk Desember. Dipakai Catatan kas, Laporan, PDF, CSV, saldo berjalan.
   - IURAN (terkumpul, paidOf, infaqOrang): menurut BULAN IURANNYA. Dipakai status lunas/kurang & tab Iuran. */
const tglMasuk = x => x.tanggal || (x.period+'-01');
const masuk = (h, p) => memo('in:'+(p||''), ()=> sum(h.payments.filter(x=>!p || tglMasuk(x).startsWith(p))));
const terkumpul = (h, p) => memo('kumpul:'+p, ()=> sum(h.payments.filter(x=>x.period===p)));
/* infaq sukarela (fitur lama): tidak mengubah status lunas, tapi ikut masuk kas & laporan */
const infaqMasuk = p => sum(EXTRA.infaq.filter(x=>!p || tglMasuk(x).startsWith(p)));
const infaqOrang = (p, id) => sum(EXTRA.infaq.filter(x=>x.period===p && (id==null || x.memberId===String(id))));
/* pemasukan lain (catatan lama berkategori "Pemasukan") */
const lainMasuk = (h, p) => sum((h.pemasukan||[]).filter(e=>!p || e.tanggal.startsWith(p)));
/* semua uang masuk kas pada bulan p (atau semuanya) */
const masukKas = (h, p) => r2(masuk(h, p) + infaqMasuk(p) + lainMasuk(h, p));
const saldo = h => memo('saldo', ()=> r2(h.saldoAwal + masukKas(h) - sum(h.expenses)));
/* sisa kas di awal bulan p = sisa bulan-bulan sebelumnya yang dibawa ke bulan p.
   Selalu: saldoAwalBulan(p) + masukKas(p) − keluar(p) = saldoAwalBulan(bulan depan); bulan ini: … = saldo sekarang */
const saldoAwalBulan = (h, p) => memo('awalBln:'+p, ()=>{ const d = p+'-01';
  return r2(h.saldoAwal + sum(h.payments.filter(x=>tglMasuk(x) < d)) + sum(EXTRA.infaq.filter(x=>tglMasuk(x) < d))
    + sum((h.pemasukan||[]).filter(e=>e.tanggal < d)) - sum(h.expenses.filter(e=>e.tanggal < d))); });
/* uang keluar & iuran masuk jadi satu daftar (untuk Catatan terakhir) */
function arusKas(h, {keluar=true, masuk=true, p=''} = {}){
  const out = [];
  if(keluar) h.expenses.forEach(e=>{ if(!p || e.tanggal.startsWith(p)) out.push({...e, jenis:'keluar'}); });
  if(masuk){
    h.payments.forEach(x=>{ if(!p || tglMasuk(x).startsWith(p)) out.push({id:x.id, tanggal:tglMasuk(x), created:x.created, nominal:x.nominal, penuh:x.penuh, dicatatOleh:x.dicatatOleh, memberId:x.memberId, period:x.period, jenis:'iuran', alokasi:x.alokasi}); });
    EXTRA.infaq.forEach(x=>{ if(p && !tglMasuk(x).startsWith(p)) return; const m = h.members.find(y=>String(y.id)===x.memberId);
      out.push({id:x.id, tanggal:tglMasuk(x), created:x.created, nominal:x.nominal, dicatatOleh:x.oleh, memberId:x.memberId, period:x.period, jenis:'infaq', deskripsi:'Infaq '+(m? m.nama : ''), kategori:'Infaq'}); });
    (h.pemasukan||[]).forEach(e=>{ if(!p || e.tanggal.startsWith(p)) out.push({...e, jenis:'lain'}); });
  }
  return out.sort(byNewest);
}
/* ---------- potongan tampilan bersama ---------- */
function txRow(e, tgl){
  return `<button class="tx${kelasBaru(e)}" data-a="edit" data-id="${e.id}" style="${katVars(e.kategori)}">
    <span class="ti">${ic(katIcon(e.kategori))}</span>
    <span class="bd"><b translate="no">${esc(e.deskripsi)}</b><small>${tgl? dRel(e.tanggal)+' · ' : ''}${esc(e.kategori)} · ${esc(e.dicatatOleh||'—')}${e.diubahOleh? ' · <span class="tx-ubah">diubah '+esc(e.diubahOleh)+'</span>' : ''}</small></span>
    <span class="rt"><b>−${nf.format(e.nominal)}</b><small>${e.besar?'besar':'EGP'}</small></span>
  </button>`;
}
/* baris iuran masuk (hijau, +). Hanya tampilan; ketuk membuka tab Iuran. */
function inRow(h, x, tgl){
  const d = tgl? dRel(x.tanggal)+' · ' : '', m = h.members.find(y=>y.id===x.memberId);
  return `<button class="tx in${kelasBaru(x)}" data-a="kas-iuran" data-id="${esc(x.memberId)}" data-v="${esc(x.period)}">
    <span class="ti">${ic('coins')}</span>
    <span class="bd"><b>${h.payments.filter(y=>y.memberId===x.memberId && y.period===x.period).length>1? 'Cicilan' : 'Iuran'} ${esc(m? m.nama : 'penghuni')}${x.penuh===true && h.payments.filter(y=>y.memberId===x.memberId && y.period===x.period).length>1? ' · lunas' : ''}</b><small>${d}${pShort(x.period)}${x.alokasi? ' · '+esc(Object.keys(x.alokasi).map(k=>namaKat(h,k).replace(' (sewa)','')).join(', ')) : ''} · dicatat ${esc(x.dicatatOleh||'—')}</small></span>
    <span class="rt"><b>+${nf.format(x.nominal)}</b><small>EGP</small></span>
  </button>`;
}
/* baris infaq masuk (hijau, +). Ketuk membuka tab Iuran bulan itu. */
function infRow(h, x, tgl){
  const d = tgl? dRel(x.tanggal)+' · ' : '';
  return `<button class="tx in${kelasBaru(x)}" data-a="kas-iuran" data-id="${esc(x.memberId)}" data-v="${esc(x.period)}">
    <span class="ti">${ic('gift')}</span>
    <span class="bd"><b>${esc(x.deskripsi)}</b><small>${d}${pShort(x.period)} · dicatat ${esc(x.dicatatOleh||'—')}</small></span>
    <span class="rt"><b>+${nf.format(x.nominal)}</b><small>EGP</small></span>
  </button>`;
}
/* pemasukan lain (fitur lama): hijau, +. Ketuk = hapus (hanya pencatatnya) */
function lainRow(h, x, tgl){
  const d = tgl? dRel(x.tanggal)+' · ' : '';
  return `<button class="tx in${kelasBaru(x)}" data-a="lain-hapus" data-id="${esc(x.id)}">
    <span class="ti">${ic('plus')}</span>
    <span class="bd"><b translate="no">${esc(x.deskripsi||'Pemasukan lain')}</b><small>${d}Pemasukan lain · dicatat ${esc(x.dicatatOleh||'—')}</small></span>
    <span class="rt"><b>+${nf.format(x.nominal)}</b><small>EGP</small></span>
  </button>`;
}
/* infaq (fitur lama, diganti tambahan igar kamar di profil penghuni): catatan lama tetap tampil & ikut saldo, tidak bisa ditambah */
function infaqSection(h, m, p, milik){
  const recs = EXTRA.infaq.filter(x=>x.memberId===String(m.id) && x.period===p).sort((a,b)=>(a.tanggal||'').localeCompare(b.tanggal||''));
  const tot = sum(recs);
  if(!recs.length) return '';
  return `<details class="iu-infaq" open><summary><span class="iu-hi">${ic('gift')}</span>
      <span class="sp"><b>Infaq ${egp(tot)}</b><small>Catatan lama, sudah masuk kas</small></span></summary>
    ${recs.map(x=>`<div class="iu-pay kecil"><span class="bd"><b>${dLabel(x.tanggal)}</b><small>dicatat ${esc(x.oleh||'—')}</small></span><b class="iu-amt">${nf.format(x.nominal)}</b>
      ${milik? `<button class="x" data-a="del-infaq" data-id="${x.id}" aria-label="Hapus infaq">${ic('trash')}</button>` : ''}</div>`).join('')}
  </details>`;
}
/* flat = tanpa judul tanggal, tanggal ditulis di baris (hemat tempat di Beranda) */
function txGrouped(list, max, kosong, flat){
  if(!list.length) return `<div class="empty">${kosong||'Belum ada catatan pengeluaran.'}</div>`;
  let out = '', last = '';
  const h = house();
  list.slice(0, max||list.length).forEach(e=>{
    if(!flat && e.tanggal!==last){ out += `<div class="glabel">${dRel(e.tanggal)}</div>`; last = e.tanggal; }
    out += e.jenis==='iuran' ? inRow(h, e, flat) : e.jenis==='infaq' ? infRow(h, e, flat) : e.jenis==='lain' ? lainRow(h, e, flat) : txRow(e, flat);
  });
  return out;
}
function katBar(data){
  const tot = data.reduce((a,b)=>a+b.v,0) || 1;
  return `<div class="kbar" role="img" aria-label="Porsi pengeluaran per kategori">${data.map(d=>
    `<span style="flex:${(d.v/tot).toFixed(4)};background:${katColor(d.k).c}" title="${esc(d.k)}"></span>`).join('')}</div>`;
}
function smooth(pts){
  if(!pts.length) return '';
  if(pts.length===1) return `M${pts[0][0]},${pts[0][1]} L${pts[0][0]+.01},${pts[0][1]}`;
  const ys = pts.map(p=>p[1]), lo = Math.min(...ys), hi = Math.max(...ys);
  const cl = y => Math.min(hi, Math.max(lo, y));   // kurva tidak melampaui titik data (tidak "naik" palsu)
  let d = `M${pts[0][0].toFixed(2)},${pts[0][1].toFixed(2)}`;
  for(let i=0;i<pts.length-1;i++){
    const p0=pts[i-1]||pts[i], p1=pts[i], p2=pts[i+1], p3=pts[i+2]||p2;
    d += ` C${(p1[0]+(p2[0]-p0[0])/6).toFixed(2)},${cl(p1[1]+(p2[1]-p0[1])/6).toFixed(2)} ${(p2[0]-(p3[0]-p1[0])/6).toFixed(2)},${cl(p2[1]-(p3[1]-p1[1])/6).toFixed(2)} ${p2[0].toFixed(2)},${p2[1].toFixed(2)}`;
  }
  return d;
}
/* maju = berapa bulan ke depan boleh dibuka (tab Iuran: bayar di muka) */
function pnav(p, maju){
  return `<div class="pnav">
    <button data-a="per" data-v="-1" aria-label="Bulan sebelumnya">${ic('left')}</button>
    ${p===thisPeriod()? `<b>${pLabel(p)}</b>` : `<button class="per-kini" data-a="per-kini"><b>${pLabel(p)}</b><small>Kembali ke bulan ini</small></button>`}
    <button data-a="per" data-v="1" aria-label="Bulan berikutnya" ${p>=pShift(thisPeriod(), maju||0)?'disabled':''}>${ic('right')}</button>
  </div>`;
}
function tbar(judul, backTo, aksi='tab'){
  return `<header class="tbar">
    <button class="icb" data-a="${aksi}" data-v="${S.from||backTo||'rumah'}" aria-label="Kembali">${ic('left')}</button>
    <h1>${esc(judul)}</h1><span class="ph"></span></header>`;
}
/* avatar sederhana: inisial di atas warna pilihan (tanpa upload foto) */
const AVA_WARNA = [['#0F3B2E','#FFCC33'],['#2F7D6D','#fff'],['#3B6EA5','#fff'],['#C2562F','#fff'],
  ['#7A4E8C','#fff'],['#B8741A','#fff'],['#1F8A8A','#fff'],['#6B7A2E','#fff'],
  ['#A8325E','#fff'],['#5548A8','#fff'],['#3F7A33','#fff'],['#8A3A8A','#fff']];
/* Warna avatar: pakai pilihan sendiri kalau penghuni sudah memilih.
   Kalau belum, pakai URUTAN penghuni di rumah ini — bukan hasil acak dari
   nama — supaya tidak ada dua penghuni yang warnanya kembar. */
function warnaIdx(warna, nama){
  if(Number.isInteger(warna) && warna>=0 && warna<AVA_WARNA.length) return warna;
  const h = house();
  if(h && nama){
    const n = String(nama).trim().toLowerCase();
    const urut = h.members.findIndex(m=>String(m.nama).trim().toLowerCase()===n);
    if(urut >= 0) return urut % AVA_WARNA.length;
  }
  let i = 0; for(const ch of String(nama||'')) i = (i*31 + ch.charCodeAt(0)) >>> 0;
  return i % AVA_WARNA.length;
}
