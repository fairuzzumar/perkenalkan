/* Igarin · cadangan.js — Cadangan & pulihkan, getar, keypad
   (dipecah dari index.html; isi kode tidak diubah. Urutan muat di index.html PENTING.) */
/* =====================================================================
   CADANGAN & PULIHKAN
   File .json berisi baris mentah semua tabel rumah (bukan CSV), jadi bisa dikembalikan utuh.
   Salinan otomatis juga disimpan di IndexedDB HP ini: sekali sehari + sebelum pulihkan, 10 terakhir.
   ===================================================================== */
const CADANGAN_VERSI = 1, SNAP_MAKS = 10;
const IDB = (()=>{
  let dbp = null;
  const buka = () => dbp || (dbp = new Promise((ok, no)=>{
    try{
      const r = indexedDB.open('igarin-cadangan', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('snap', {keyPath:'key'}).createIndex('hid', 'hid');
      r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
    }catch(e){ no(e); }
  }).catch(e=>{ dbp = null; throw e; }));
  const jalan = (mode, fn) => buka().then(db=>new Promise((ok, no)=>{
    const t = db.transaction('snap', mode), req = fn(t.objectStore('snap'));
    t.oncomplete = () => ok(req.result); t.onerror = () => no(t.error); t.onabort = () => no(t.error);
  }));
  return { put:v=>jalan('readwrite', s=>s.put(v)), del:k=>jalan('readwrite', s=>s.delete(k)),
           get:k=>jalan('readonly', s=>s.get(k)), list:hid=>jalan('readonly', s=>s.index('hid').getAll(hid)) };
})();
const UNDUH_KEY = h => 'igarin:unduhcad:'+h.id;
function hariSejakUnduh(h){
  let t = null; try{ t = sessionStore.getItem(UNDUH_KEY(h)); }catch(e){}
  return t? Math.max(0, Math.floor((Date.now() - Date.parse(t)) / 864e5)) : null;
}
const tglJam = s => new Date(s).toLocaleString(LOC(), {dateStyle:'medium', timeStyle:'short'});
const TABEL_CADANGAN = ['members','payments','expenses','house_rules','periods','task_done','messages','infaq'];
function ringkasData(d){ const r = {}; TABEL_CADANGAN.forEach(t=>{ r[t] = (d[t]||[]).length; }); return r; }
async function ambilSemua(table, hid, cols, order){
  const out = [];
  for(let from=0; ; from+=1000){
    const {data, error} = await sb.from(table).select(cols).eq('house_id', hid).order(order, {ascending:true}).range(from, from+999);
    if(error) throw new Error(table+': '+error.message);
    out.push(...(data||[])); if(!data || data.length < 1000) break;
  }
  return out;
}
/* selalu diambil segar dari server (bukan dari cache layar) supaya isinya pasti lengkap */
async function buatCadangan(){
  const h = house(); if(!h) throw new Error('Data rumah belum dimuat.');
  let b, task_done = [], messages = [], infaq = [];
  if(DEMO){ b = JSON.parse(JSON.stringify(DEMO)); task_done = b.task_done||[]; messages = b.messages||[]; infaq = b.infaq||[]; }
  else {
    const {data, error} = await sb.rpc('get_house_bundle');
    if(error || !data) throw error || new Error('Data rumah tidak terbaca dari server.');
    b = data;
    if(EXTRA.doneOk) task_done = await ambilSemua('task_done', h.id, 'member_nama,tugas,tanggal,dicatat_oleh,created_at', 'created_at');
    if(EXTRA.chatOk) messages = await ambilSemua('messages', h.id, 'member_nama,isi,created_at', 'created_at');
    if(EXTRA.infaqOk) infaq = await ambilSemua('infaq', h.id, 'member_id,periode,nominal,tanggal,dicatat_oleh,created_at', 'created_at');
  }
  /* alokasi per kategori ikut dicadangkan (bundle server bisa belum membawanya) */
  const alokMap = new Map(h.payments.map(x=>[String(x.id), x.alokasi]));
  const payCad = (b.payments||[]).map(p=>p.alokasi!==undefined || !alokMap.get(String(p.id))? p : {...p, alokasi:alokMap.get(String(p.id))});
  const data = {house:b.house, members:b.members||[], payments:payCad, expenses:b.expenses||[], house_rules:b.house_rules||[],
    periods:b.periods||[], task_done, messages, infaq, activity_log:b.activity_log||[]};
  return {app:'igarin', jenis:'cadangan', versi:CADANGAN_VERSI, appVersion:APP_VERSION, dibuat:new Date().toISOString(),
    rumah:{id:h.id, nama:h.nama, username:h.auth.username}, ringkas:ringkasData(data), data};
}
/* cek file sebelum menyentuh database: bentuk, versi, jumlah baris cocok (file terpotong/diedit ketahuan) */
function cekCadangan(c){
  if(!c || c.app!=='igarin' || c.jenis!=='cadangan' || !c.data || !c.data.house) return 'Ini bukan file cadangan Igarin.';
  if(+c.versi > CADANGAN_VERSI) return 'File dibuat oleh Igarin versi lebih baru. Perbarui aplikasi dulu.';
  const d = c.data;
  for(const t of TABEL_CADANGAN) if(d[t]!=null && !Array.isArray(d[t])) return `Bagian ${t} di file rusak.`;
  const r = ringkasData(d);
  if(c.ringkas && TABEL_CADANGAN.some(t=>c.ringkas[t]!=null && +c.ringkas[t]!==r[t])) return 'Isi file tidak lengkap (jumlah data tidak cocok). File mungkin terpotong atau diubah.';
  const ids = new Set((d.members||[]).map(m=>String(m.id)));
  if((d.members||[]).some(m=>!m || !m.nama)) return 'Ada penghuni tanpa nama di file.';
  if((d.payments||[]).some(p=>!ids.has(String(p.member_id)))) return 'Ada iuran yang penghuninya tidak ada di file.';
  if((d.expenses||[]).some(e=>!e.tanggal || !(+e.nominal>0))) return 'Ada pengeluaran dengan tanggal/nominal tidak valid.';
  return '';
}
function namaFileCadangan(c){
  const slug = String(c.rumah && c.rumah.nama || 'rumah').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,30) || 'rumah';
  return `igarin-cadangan-${slug}-${c.dibuat.slice(0,10)}.json`;
}
function unduhCadangan(c){
  const ok = unduh(namaFileCadangan(c), JSON.stringify(c), 'json');
  if(ok){ try{ sessionStore.setItem(UNDUH_KEY(house()), new Date().toISOString()); }catch(e){} }
  return ok;
}
async function simpanSnap(c, alasan){
  const h = house();
  await IDB.put({key:h.id+'|'+c.dibuat, hid:h.id, dibuat:c.dibuat, alasan, ringkas:c.ringkas, isi:c});
  const semua = (await IDB.list(h.id)).sort((a,b)=>b.dibuat.localeCompare(a.dibuat));
  for(const x of semua.slice(SNAP_MAKS)) await IDB.del(x.key);
  await muatSnap();
}
async function cadanganOtomatis(alasan){
  const h = house(); if(!h || DEMO) return;
  try{
    const list = await IDB.list(h.id), baru = list.map(x=>x.dibuat).sort().pop();
    if(baru && Date.now() - Date.parse(baru) < 20*3600e3) return;
    await simpanSnap(await buatCadangan(), alasan);
  }catch(e){}
}
async function muatSnap(){
  const h = house(); if(!h) return;
  try{ S.snaps = (await IDB.list(h.id)).map(({key, dibuat, alasan, ringkas})=>({key, dibuat, alasan, ringkas})).sort((a,b)=>b.dibuat.localeCompare(a.dibuat)); S.snapErr = false; }
  catch(e){ S.snaps = []; S.snapErr = true; }
  if(S.page==='cadangan') renderBg();
}
const ringkasTeks = r => `${r.members} penghuni · ${r.expenses} pengeluaran · ${r.payments} iuran`;
/* ganti seluruh data rumah dengan isi cadangan. ID penghuni dibuat baru (aman dipulihkan ke akun rumah lain). */
async function pulihkanCadangan(h, c){
  const d = c.data, hh = d.house || {}, idMap = new Map();
  const members = (d.members||[]).map(m=>{ const id = newId(); idMap.set(String(m.id), id);
    const r = {id, house_id:h.id, nama:String(m.nama), no_kamar:m.no_kamar ?? null, status:['aktif','cuti','keluar'].includes(m.status)? m.status : 'aktif',
      tanggal_gabung:m.tanggal_gabung || today(), tanggal_keluar:m.tanggal_keluar || null};
    if(h.hasProfil) r.profil = m.profil && typeof m.profil==='object' ? m.profil : {};
    return r; });
  const payments = (d.payments||[]).filter(p=>idMap.has(String(p.member_id)) && +p.nominal>0).map(p=>({house_id:h.id, member_id:idMap.get(String(p.member_id)),
    periode:String(p.periode), nominal:+p.nominal, status_bayar:p.status_bayar||'penuh', tanggal_bayar:p.tanggal_bayar || p.periode+'-01', dicatat_oleh:p.dicatat_oleh||'—',
    ...(ALOK_OK && normAlok(p.alokasi)? {alokasi:normAlok(p.alokasi)} : {}),
    ...(p.created_at? {created_at:p.created_at} : {})}));
  const expenses = (d.expenses||[]).filter(e=>+e.nominal>0).map(e=>({house_id:h.id, tanggal:e.tanggal, kategori:e.kategori||'Lain-lain', deskripsi:e.deskripsi||e.kategori||'—',
    nominal:+e.nominal, is_besar:!!e.is_besar, dicatat_oleh:e.dicatat_oleh||'—', bukti_foto_url:e.bukti_foto_url||null, ...(e.created_at? {created_at:e.created_at} : {})}));
  const house_rules = (d.house_rules||[]).filter(r=>r.deskripsi).map((r,i)=>({house_id:h.id, deskripsi:r.deskripsi, urutan:+r.urutan||i+1, aktif:r.aktif!==false}));
  const task_done = (d.task_done||[]).map(x=>({house_id:h.id, member_nama:x.member_nama, tugas:x.tugas, tanggal:x.tanggal, dicatat_oleh:x.dicatat_oleh||null}));
  const messages = (d.messages||[]).filter(x=>x.isi).map(x=>({house_id:h.id, member_nama:x.member_nama||'—', isi:String(x.isi).slice(0,1000), created_at:x.created_at}));
  const infaq = (d.infaq||[]).filter(x=>idMap.has(String(x.member_id)) && +x.nominal>0).map(x=>({house_id:h.id, member_id:idMap.get(String(x.member_id)), periode:String(x.periode),
    nominal:+x.nominal, tanggal:x.tanggal || String(x.periode)+'-01', dicatat_oleh:x.dicatat_oleh||'—', ...(x.created_at? {created_at:x.created_at} : {})}));
  const patch = {nama_rumah:hh.nama_rumah||h.nama, kontak:hh.kontak||'', saldo_awal:+hh.saldo_awal||0,
    popup_freq:['harian','setiap','mati'].includes(hh.popup_freq)? hh.popup_freq : 'harian',
    kategori:Array.isArray(hh.kategori) && hh.kategori.length? hh.kategori : KAT_DEFAULT.slice()};
  if(h.hasProfil) patch.tarif = hh.tarif && typeof hh.tarif==='object' ? hh.tarif : {};
  const tutup = (d.periods||[]).filter(p=>p.status==='tertutup');

  if(DEMO){
    const beriId = rows => rows.map(r=>({id:r.id||uid(), created_at:r.created_at||new Date().toISOString(), ...r}));
    Object.assign(DEMO.house, patch);
    Object.assign(DEMO, {members:beriId(members), payments:beriId(payments), expenses:beriId(expenses), house_rules:beriId(house_rules),
      task_done:beriId(task_done), messages:beriId(messages), infaq:beriId(infaq), periods:tutup.map(p=>({bulan:p.bulan, tahun:p.tahun, status:'tertutup'}))});
  } else {
    const hapus = async t => { const {error} = await sb.from(t).delete().eq('house_id', h.id); if(error) throw new Error(t+': '+error.message); };
    const masuk = async (t, rows) => { for(let i=0; i<rows.length; i+=500){ const {error} = await sb.from(t).insert(rows.slice(i, i+500)); if(error) throw new Error(t+': '+error.message); } };
    for(const t of ['payments','expenses','house_rules','members']) await hapus(t);
    if(EXTRA.doneOk) await hapus('task_done');
    if(EXTRA.chatOk) await hapus('messages');
    if(EXTRA.infaqOk) await hapus('infaq');
    await updateRow('houses', h.id, patch);
    await masuk('members', members); await masuk('payments', payments); await masuk('expenses', expenses); await masuk('house_rules', house_rules);
    if(EXTRA.doneOk) await masuk('task_done', task_done);
    if(EXTRA.chatOk) await masuk('messages', messages);
    if(EXTRA.infaqOk) await masuk('infaq', infaq);
    for(const p of h.closed){ const [y,m] = p.split('-').map(Number); await sb.rpc('set_period_status', {p_bulan:m, p_tahun:y, p_status:'terbuka'}); }
    for(const p of tutup) await sb.rpc('set_period_status', {p_bulan:+p.bulan, p_tahun:+p.tahun, p_status:'tertutup'});
  }
  await catatLog(getMe()||'—', `Pulihkan data dari cadangan ${tglJam(c.dibuat)} (${ringkasTeks(c.ringkas||ringkasData(d))})`, 'houses');
  EXTRA.hid = null;   // paksa muat ulang obrolan & tugas selesai
  await reloadHouse();
}
function vCadangan(){
  const h = house(), hs = hariSejakUnduh(h), bisaBagi = !!(navigator.canShare && window.File);
  const snaps = S.snaps;
  return `${tbar('Cadangan & pulihkan', S.from||'rumah')}
    <div class="notice ${hs===null || hs>14 ? 'red' : ''}">${ic('shield')}<span>${hs===null? 'Belum ada file cadangan yang diunduh dari HP ini.' : hs===0? 'File cadangan sudah diunduh hari ini.' : `File cadangan terakhir diunduh ${hs} hari lalu.`}</span></div>

    <div class="card mt lap-note"><p class="tiny">Mau laporan untuk dibaca atau dikirim ke grup? Pakai Laporan bulanan (PDF). File cadangan hanya untuk memulihkan data, bukan untuk dibaca.</p>
      <button class="btn line sm mt-s" data-a="page" data-v="laporan">${ic('doc')} Buka laporan bulanan</button></div>

    <div class="sec"><h2>File cadangan</h2><span class="tiny">untuk memulihkan data</span></div>
    <div class="card">
      <p class="muted">Berisi <b>semua</b> data rumah: penghuni, iuran, pengeluaran, anggaran, tata tertib, tugas selesai, dan obrolan. Simpan ke Google Drive, WhatsApp, atau memori HP.</p>
      <div class="row mt">
        <button class="btn gold sp" data-a="cad-unduh">${ic('download')} Unduh cadangan</button>
        ${bisaBagi? `<button class="btn line" data-a="cad-bagikan" aria-label="Bagikan file cadangan">${ic('share')}</button>` : ''}
      </div>
      <label class="btn line block mt-s">${ic('upload')} Pulihkan dari file<input type="file" id="cad-file" accept=".json,application/json" hidden></label>
    </div>

    <div class="sec"><h2>Salinan otomatis di HP ini</h2><span class="tiny">${snaps? snaps.length+' tersimpan' : ''}</span></div>
    <div class="card">
      <p class="tiny">Dibuat sendiri sekali sehari saat app dibuka, dan sebelum pulihkan. ${SNAP_MAKS} terakhir disimpan. Ikut hilang kalau data browser dihapus — jadi tetap unduh file secara rutin.</p>
      ${!snaps? `<p class="tiny mt-s">Memuat…</p>`
        : S.snapErr? `<div class="notice red mt-s">${ic('alert')}<span>Browser ini tidak mengizinkan penyimpanan offline (mode privasi?). Pakai file cadangan.</span></div>`
        : !snaps.length? `<p class="tiny mt-s"><b>Belum ada salinan.</b></p>`
        : snaps.map(s=>`<div class="cu-row"><span class="ti" style="width:40px;height:40px">${ic('clock')}</span>
            <div class="sp"><b>${tglJam(s.dibuat)}</b><small>${esc(s.alasan||'')} · ${ringkasTeks(s.ringkas)}</small></div>
            <button class="x" data-a="cad-hp-unduh" data-v="${esc(s.key)}" aria-label="Unduh salinan ini">${ic('download')}</button>
            <button class="btn line sm" data-a="cad-hp-pulih" data-v="${esc(s.key)}">Pulihkan</button></div>`).join('')}
      ${DEMO? '' : `<button class="btn soft sm mt" data-a="cad-buat">${ic('refresh')} Buat salinan sekarang</button>`}
    </div>`;
}
function vPulihkan(){
  const c = S.pulih.c, r = c.ringkas || ringkasData(c.data), h = house();
  const beda = c.rumah && c.rumah.nama && c.rumah.nama !== h.nama;
  const baris = [['Penghuni', r.members], ['Iuran tercatat', r.payments], ['Pengeluaran', r.expenses], ['Tata tertib', r.house_rules], ['Tugas selesai', r.task_done], ['Pesan obrolan', r.messages]];
  return sheet('Pulihkan cadangan', `
    <div class="warn-ic" style="background:var(--gold-pale);color:var(--bronze-ink)">${ic('upload')}</div>
    <p class="center" style="font-weight:700">${esc(c.rumah && c.rumah.nama || 'Cadangan Igarin')}</p>
    <p class="tiny center">dibuat ${tglJam(c.dibuat)} · Igarin ${esc(c.appVersion||'?')}${S.pulih.sumber? ' · '+esc(S.pulih.sumber) : ''}</p>
    ${beda? `<div class="notice mt">${ic('alert')}<span>Cadangan ini dari rumah <b>${esc(c.rumah.nama)}</b>, sedangkan yang terbuka <b>${esc(h.nama)}</b>.</span></div>` : ''}
    <div class="bill mt">${baris.map(([k,v])=>`<div class="brow"><span>${k}</span><b>${v}</b></div>`).join('')}</div>
    <div class="notice red mt">${ic('alert')}<span>Semua data <b>${esc(h.nama)}</b> sekarang akan <b>diganti</b> isi cadangan ini. Salinan data sekarang dibuat otomatis dulu.</span></div>
    <p class="muted center mt">Ketik <b style="color:var(--ink);letter-spacing:.08em">PULIHKAN</b> untuk lanjut.</p>
    <input id="pl-word" class="in code-in mt-s" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="PULIHKAN" aria-label="Ketik PULIHKAN">
    <div id="err-f" class="err mt-s" hidden></div>
    <button class="btn danger block mt-s" data-a="pl-go" disabled>${ic('refresh')} Ganti data dengan cadangan</button>`);
}

/* ---------- getar saat ketuk ----------
   Android: navigator.vibrate. iPhone (iOS 18+): Safari tidak punya vibrate, tapi mengetuk
   <input switch> memberi haptic bawaan, jadi kita klik label tersembunyi.
   Getar sederhana yang berdekatan (<90 ms) digabung supaya tidak dobel; pola (sukses/hapus/gagal) selalu jalan
   dan menggantikan getar ketukan yang baru saja terjadi.
   Level (Android, ms; jeda di posisi ganjil). iPhone tidak bisa mengatur kekuatan: pola = beberapa ketukan haptic. */
const GETAR = { ringan:30, sedang:45, kuat:70, sukses:[35, 70, 60], hapus:[55, 80, 55], gagal:[45, 50, 45, 50, 45] };
/* level per tombol (data-a); yang tidak disebut = sedang */
const GETAR_AKSI = {};
[['ringan', 'tab per range fk rj fstat lb lap-jenis deck-ke deck-next sl-dot sl-prev sl-next key f-kat f-date gf-pola gf-hari gf-tgl avp-f avp-geser set-musim set-huruf set-font set-bahasa saran-jenis nq-paket co-nom co-step jj-hari jj-sesi jj-lagi own-tab own-filter own-cl own-geser own-bayar mf-ikut mf-full mf-warna mf-task-del tf-del su-del-agt su-del-item kat-tog kat-isi cicil-isi close close-scrim'],
 ['kuat', 'f-simpan sv-anggaran sv-bayar sv-member sv-pass sv-peraturan sv-sale sv-setup sv-tarif q-anggota q-kat q-rule aktivasi masuk owner-unlock pin-cek aku-simpan aku-lanjut su-next pl-go gf-simpan mf-task-add tf-add bayar-toggle tugas-done giliran-done own-batch lap-kirim cad-unduh cad-bagikan tugas-ics-unduh bawa-demo-ya demo-mulai co-wa saran-kirim'],
 ['hapus', 'f-hapus del-anggaran del-bayar del-infaq del-member del-peraturan kat-hapus agt-keluar keluar gf-hapus own-keluar']
].forEach(([lv, daftar])=> daftar.split(' ').forEach(a=>{ GETAR_AKSI[a] = lv; }));
const GETAR_IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) && !navigator.vibrate;
let getarTerakhir = 0, getarLabel = null;
function getar(pola){
  if(typeof pola==='string') pola = GETAR[pola] || GETAR.sedang;
  else if(Array.isArray(pola)) pola = pola.map((x, i)=> i % 2? x : Math.max(40, x * 5));   // pola angka lama
  else pola = Math.max(40, pola * 5);   // motor HP Android perlu ±30–40 ms supaya terasa dari browser (22 ms terlalu lemah)
  const now = Date.now();
  if(!Array.isArray(pola) && now - getarTerakhir < 90) return;
  getarTerakhir = now;
  try{
    if(navigator.vibrate){ navigator.vibrate(pola); return; }
    if(!GETAR_IOS) return;
    if(!getarLabel){
      getarLabel = document.createElement('label');
      getarLabel.setAttribute('aria-hidden', 'true');
      getarLabel.style.cssText = 'position:fixed;left:-99px;top:0;width:1px;height:1px;opacity:0;pointer-events:none;overflow:hidden';
      getarLabel.innerHTML = '<input type="checkbox" switch tabindex="-1">';
      document.body.appendChild(getarLabel);
    }
    const aktif = document.activeElement;
    if(aktif && aktif.matches && aktif.matches('input, textarea, select')) return;   // jangan curi fokus dari kolom yang sedang diketik
    const kali = Array.isArray(pola)? Math.ceil(pola.length / 2) : 1;
    for(let i=0; i<kali; i++) setTimeout(()=>getarLabel.click(), i * 120);
  }catch(e){}
}
const KETUK = 'button, a[href], [data-a], [role="button"], [role="tab"], [role="checkbox"], summary, select, input:not([type="hidden"]), textarea, label';
document.addEventListener('click', ev=>{
  if(!ev.isTrusted || !matchMedia('(pointer: coarse)').matches) return;
  const el = ev.target.closest && ev.target.closest(KETUK);
  if(!el || el.disabled || el.getAttribute('aria-disabled')==='true' || (getarLabel && getarLabel.contains(el))) return;
  /* kolom isian: jangan getar — trik getar iPhone (klik checkbox tersembunyi) merebut fokus & menutup keyboard */
  if(el.matches('input:not([type=checkbox]):not([type=radio]), textarea, select, label') || (el.closest && el.closest('label.f'))) return;
  getar(GETAR_AKSI[el.dataset && el.dataset.a] || 'sedang');
}, true);

/* ---------- keypad ---------- */
function paintAmt(){
  catatDraf();
  const el = document.getElementById('amt-v'); if(!el) return;
  el.innerHTML = fmtTyping(S.form.amt) + '<i class="caret"></i>';
  el.classList.toggle('zero', !S.form.amt);
  el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
}
function keyIn(k){
  const f = S.form; if(!f || f.sibuk) return;
  if(k==='00'){ keyIn('0'); keyIn('0'); return; }
  /* nominal lama (saat ubah catatan / isi otomatis iuran) langsung diganti saat angka pertama diketik */
  if(f.fresh){ f.fresh = false; f.auto = false; if(k!=='del') f.amt = ''; }
  f.auto = false;
  let a = f.amt;
  if(k==='del') a = a.slice(0,-1);
  else if(k==='.'){ if(!a.includes('.')) a = (a||'0') + '.'; }
  else {
    const [i, d] = a.split('.');
    if(d!==undefined && d.length>=2) return;
    if(d===undefined && i.length>=7) return;
    a = (a==='0'? '' : a) + k;
  }
  f.amt = a; paintAmt();
  getar('ringan');
}

/* centang / batal tugas (tetap maupun bergilir): kotak langsung berubah, data & XP menyusul */
function centangTugas(el, h, me, row, nama, tugas){
  const rect = el.querySelector('.cb').getBoundingClientRect();
  el.classList.toggle('on', !row); el.setAttribute('aria-checked', !row);
  const segarkan = () => setTimeout(()=>renderBg(), 240);
  if(row){
    EXTRA.done = EXTRA.done.filter(x=>x!==row); bumpCalc(); segarkan();
    (async()=>{ try{ await deleteRow('task_done', row.id); await catatLog(me, `Batal tugas selesai: ${row.nama} — ${tugas}`, 'task_done'); }
      catch(e){ EXTRA.done.push(row); bumpCalc(); renderBg(); toast('Gagal membatalkan — coba lagi.'); } })();
    return;
  }
  const rec = {id:newId(), nama, tugas, tanggal:today(), oleh:me};
  EXTRA.done.unshift(rec); bumpCalc(); segarkan();
  xpFloat(rect, `+${POIN.tugas} XP ${nama}`);
  getar('sukses');
  (async()=>{
    try{ await insertRow('task_done', {id:rec.id, house_id:h.id, member_nama:nama, tugas, tanggal:rec.tanggal, dicatat_oleh:me});
         await catatLog(me, `Tugas selesai: ${nama} — ${tugas}`, 'task_done'); }
    catch(e){ EXTRA.done = EXTRA.done.filter(x=>x!==rec); bumpCalc(); renderBg(); toast('Gagal menyimpan tugas — dikembalikan.'); }
  })();
}
