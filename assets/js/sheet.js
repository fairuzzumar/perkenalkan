/* Igarin · sheet.js — Lembar (sheet): catat, struk, profil penghuni, tarif, tata tertib, lapisan
   (dipecah dari index.html; isi kode tidak diubah. Urutan muat di index.html PENTING.) */
/* =====================================================================
   SHEET: catat, struk, profil penghuni, tarif, tata tertib
   ===================================================================== */
function sheet(title, body, head){
  return `<div class="scrim" data-a="close-scrim"><div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <div class="grab"></div>
    <div class="sh-hd ${head?'tight':''}">${head || `<h2>${esc(title)}</h2>`}<button class="x" data-a="close" aria-label="Tutup">${ic('x')}</button></div>
    ${body}</div></div>`;
}
function fmtTyping(a){
  if(!a) return '0';
  const [i, d] = a.split('.');
  return nf0.format(+i||0) + (a.includes('.')? ','+d : '');
}
/* tombol kuning (Catat, ikon −) = khusus PENGELUARAN. Uang masuk (iuran + tambahan kamar) dicatat per orang di tab Iuran. */
/* Draf hanya di perangkat ini. Pisahkan rumah, profil, catatan baru dan edit.
   Foto, PIN dan data penghuni lain tidak disalin ke draf. */
const drafSesi = new Map();
const kategoriTerakhir = new Map();
function kunciCatat(h,id){
  const me = getMe(), m = h.members.find(x=>x.nama===me);
  return 'igarin:draf-kas:'+JSON.stringify([h.id,m?.id||me,id||null]);
}
function isiCatat(f){
  return {amt:f.amt, kat:f.kat, note:f.note, date:f.date, katBaru:f.katBaru||''};
}
function buangDraf(f){
  drafSesi.delete(f.kunci);
  if(!DEMO) try{ sessionStore.removeItem(f.kunci); }catch(e){}
}
function catatDraf(){
  const f = S.form;
  if(!f?.kunci || f.sibuk || S.sheet?.name!=='catat') return;
  const isi = isiCatat(f);
  f.draf = JSON.stringify(isi)!==f.awal;
  if(!f.draf) buangDraf(f);
  else {
    if(f.id) isi.acuan = f.acuan;
    isi.waktu=Date.now();
    drafSesi.set(f.kunci,isi);
    if(!DEMO) try{ sessionStore.setItem(f.kunci,JSON.stringify(isi)); }catch(e){}
  }
  const tombol = document.querySelector('#layer [data-a="f-buang"]');
  if(tombol) tombol.hidden = !f.draf;
}
function openCatat(id){
  const h = house(), e = id? h.expenses.find(x=>x.id===id) : null;
  if(id && !e) return;
  S.form = e ? { id:e.id, amt:String(e.nominal), kat:e.kategori, note:e.deskripsi===e.kategori?'':e.deskripsi, date:e.tanggal, besar:e.besar, bukti:e.bukti, fresh:true }
             : { id:null, amt:'', kat:katUrut(h).find(k=>k===kategoriTerakhir.get(kunciCatat(h,null))) || katUrut(h)[0] || 'Lain-lain', note:'', date:today(), besar:false, bukti:'' };
  const f = S.form;
  f.awal = JSON.stringify(isiCatat(f)); f.kunci = kunciCatat(h,id);
  f.acuan = f.awal; f.tanpaNama = !getMe();
  let d = drafSesi.get(f.kunci);
  if(!DEMO) try{ d = d || JSON.parse(sessionStore.getItem(f.kunci)); }catch(e){}
  if(d && typeof d.amt==='string' && /^\d{0,7}(\.\d{0,2})?$/.test(d.amt) &&
      typeof d.kat==='string' && typeof d.note==='string' && /^\d{4}-\d{2}-\d{2}$/.test(d.date)){
    Object.assign(f,isiCatat(d),{fresh:false,draf:true,pulih:true,tambahKat:!!d.katBaru});
    if(f.id && d.acuan) f.acuan = d.acuan;
    if(Number.isFinite(d.waktu)) f.waktu=d.waktu;
  }
  S.sheet = {name:'catat'};
  renderLayer();
}
/* ambil isian yang belum tersimpan di state sebelum lembar digambar ulang */
function syncCatat(){
  const f = S.form; if(!f || !document.getElementById('f-date')) return;
  if(document.getElementById('f-note')) f.note = val('f-note');
  if(document.getElementById('f-besar')) f.besar = chk('f-besar');
  const d = val('f-date'); if(d) f.date = d;
}
function statusCatat(sibuk){
  const sh = document.querySelector('#layer .catat-tools')?.closest('.sheet');
  if(!sh) return;
  sh.setAttribute('aria-busy', String(sibuk));
  sh.querySelectorAll('input,button').forEach(i=>{ i.disabled = sibuk; });
  sh.querySelector('[data-a="f-simpan"]').textContent = t(sibuk?'Menyimpan…':'Coba lagi');
}
/* kategori yang paling sering dipakai 90 hari terakhir tampil paling depan */
const katUrut = h => memo('katUrut', ()=>{
  const batas = dShift(today(), -90), n = {};
  h.expenses.forEach(e=>{ if(e.tanggal>=batas) n[e.kategori] = (n[e.kategori]||0) + 1; });
  return h.setting.kategori.slice().sort((a,b)=>(n[b]||0)-(n[a]||0));
});
/* siapa saja boleh membetulkan salah input; pencatat asli & pengubah terakhir selalu terlihat */
function jejakUbah(e){
  if(!e) return '';
  const kapan = e.diubahAt? ' · '+new Date(e.diubahAt).toLocaleString(LOC(),{dateStyle:'medium',timeStyle:'short'}) : '';
  return `<div class="ubah-jejak">${ic('note')}<span>Dicatat <b translate="no">${esc(e.dicatatOleh||'—')}</b>${e.diubahOleh? ` · diubah <b translate="no">${esc(e.diubahOleh)}</b>${kapan}` : ''}<small>Perubahanmu tersimpan atas namamu dan masuk Riwayat input.</small></span></div>`;
}
const bisaHapus = e => !e.dicatatOleh || e.dicatatOleh==='—' || !getMe() || e.dicatatOleh===getMe();
const amtBox = sub => `<div class="amt"><div class="pat ink"></div>
      <div class="v ${S.form.amt?'':'zero'}" id="amt-v" aria-live="polite">${fmtTyping(S.form.amt)}<i class="caret"></i></div>
      <small>${sub}</small>
    </div>`;
const keypad = () => `<div class="keys pad4" role="group" aria-label="Papan angka">
      ${['1','2','3','4','5','6','7','8','9','.','0','00'].map(k=>`<button data-a="key" data-v="${k}" aria-label="${k==='.'?'Koma':k}">${k==='.'? ',' : k}</button>`).join('')}
      <button class="bk" data-a="key" data-v="del" aria-label="Hapus">${ic('back')}</button>
      <button class="ok" data-a="f-simpan">${ic('check')}<span>Simpan</span></button>
    </div>`;
function vCatat(){
  const h = house(), f = S.form, t = today(), y = dShift(t,-1), lama = f.id? h.expenses.find(x=>x.id===f.id) : null;
  const kats = [...new Set([...katUrut(h), f.kat])];
  const picker = `<div class="kpick${f.semuaKat?' semua':''}" role="radiogroup" aria-label="Kategori">
      ${kats.map(k=>`<button class="kp ${k===f.kat?'on':''}" style="${katVars(k)}" data-a="f-kat" data-v="${esc(k)}" role="radio" aria-checked="${k===f.kat}">
        <span class="o">${ic(katIcon(k))}</span><span>${esc(k)}</span></button>`).join('')}
      <button class="kp add" data-a="f-tambah-kat" aria-expanded="${!!f.tambahKat}"><span class="o">${ic('plus')}</span><span>Kategori</span></button>
    </div>`;
  return sheet(f.id? 'Ubah pengeluaran' : 'Catat pengeluaran', `
    ${f.id? jejakUbah(lama) : ''}
    ${f.pulih? `<p class="catat-pulih" role="status"><span>Draf dipulihkan. Cek tanggal dan nominal.</span>${f.waktu? ' · '+new Date(f.waktu).toLocaleString(LOC(),{dateStyle:'short',timeStyle:'short'}) : ''}</p>` : ''}
    ${amtBox(f.id? 'EGP · ketik nominal baru' : 'EGP · ketik nominal')}
    <div class="catat-tools">
      <button class="link" data-a="f-semua" aria-expanded="${!!f.semuaKat}">${ic('tag')} ${f.semuaKat?'Ringkas':'Semua kategori'}</button>
      <button class="link" data-a="f-buang" ${f.draf?'':'hidden'}>Buang draf</button>
    </div>
    ${picker}
    ${f.tambahKat? `<div class="f-kategori">
      <div class="plus-in"><input id="f-kat-baru" class="in" placeholder="Kategori baru, mis. Transport" aria-label="Tambah kategori pengeluaran" autocomplete="off" enterkeyhint="done" value="${esc(f.katBaru||'')}">
        <button class="btn" data-a="q-kat" aria-label="Tambah">${ic('plus')}</button></div>
      <button class="link" data-a="page-from-sheet" data-v="kategori">Kategori & perlengkapan ${ic('right')}</button></div>` : ''}
    <label class="field mt-s" style="box-shadow:none;background:var(--soft)">${ic('note')}<input id="f-note" placeholder="Untuk apa? (opsional)" value="${esc(f.note)}" autocomplete="off" enterkeyhint="done"></label>
    <div class="dates">
      <button class="chip ${f.date===t?'on':''}" data-a="f-date" data-v="${t}">Hari ini</button>
      <button class="chip ${f.date===y?'on':''}" data-a="f-date" data-v="${y}">Kemarin</button>
      <input type="date" id="f-date" value="${f.date}" max="${t}" aria-label="Tanggal lain">
    </div>
    <div id="err-f" class="err mt-s" hidden></div>
    ${keypad()}
    ${f.id && lama && bisaHapus(lama)? `<div class="catat-foot"><span class="sp"></span><button class="btn red sm" data-a="f-hapus">${ic('trash')} Hapus</button></div>` : ''}`);
}
function vStruk(){
  const r = S.lastSaved, h = house(), s = r2(saldo(h));
  const kv = (k, v) => `<div class="kv"><span>${k}</span><b>${v}</b></div>`;
  return sheet('Tersimpan', `
    <div class="rcpt"><div class="pat ink"></div>
      <div class="ok">${ic('check')}</div>
      <b style="font-size:1.05rem">Pengeluaran tercatat</b>
      <div class="big" style="font-size:2.3rem;margin-top:6px">−${bigMoney(r.nominal)}</div>
      <div class="perf"></div>
      ${kv('Untuk', esc(r.deskripsi)) + kv('Kategori', `<span class="chip" style="${katVars(r.kategori)};border:0;background:none;padding:0;min-height:0"><i></i>${esc(r.kategori)}</span>`)}
      ${kv('Tanggal', dRel(r.tanggal))}
      ${kv('Dicatat oleh', esc(r.dicatatOleh))}
      ${kv('Sisa saldo kas sekarang', `<span style="color:${s<0?'var(--red)':'var(--green)'}">${egp(s)}</span>`)}
    </div>
    <div class="row mt">
      <button class="btn line sp" data-a="close">Selesai</button>
      <button class="btn gold sp" data-a="catat">${ic('plus')} Catat lagi</button>
    </div>`);
}
/* ---------- profil penghuni: foto, perlengkapan yang diikuti, tugas ---------- */
/* profil orang lain hanya bisa dilihat: tiap penghuni mengubah profil & status bayarnya sendiri */
function openMember(id){
  const m = id? house().members.find(x=>x.id===id) : null;
  if(m && m.nama !== getMe()){ S.sheet = {name:'lihat', id}; return renderLayer(); }
  S.mform = m ? {id:m.id, nama:m.nama, ikut:m.profil.ikut==='semua'?'semua':m.profil.ikut.slice(), status:m.status||'aktif', gabung:m.tglGabung||today(), keluar:m.tglKeluar||'',
                 warna:m.profil.warna, avatar:m.profil.avatar, pin:m.profil.pin, pinBaru:'', tugas:m.profil.tugas.map(x=>({...x})), newTask:'', newF:'harian',
                 kamar:String(kamarDi(house().tarif.tambahan, m.id, thisPeriod())||''), kamarDari:thisPeriod()}
              : {id:null, nama:'', ikut:'semua', status:'aktif', gabung:today(), keluar:'', warna:null, avatar:null, pin:null, pinBaru:'', tugas:[], newTask:'', newF:'harian'};
  S.sheet = {name:'member', id};
  renderLayer();
}
function vLihat(){
  const h = house(), m = h.members.find(x=>x.id===S.sheet.id); if(!m) return '';
  const c = h.hasProfil && h.tarif.siap ? rincian(h, m, S.period||thisPeriod()) : null, tg = m.profil.tugas;
  return sheet('Profil '+m.nama, `
    <div class="lihat-hd">${avatar(m,'xl')}<b translate="no">${esc(m.nama)}</b><small>${{aktif:'Aktif', cuti:'Cuti / pulang', keluar:'Sudah keluar'}[m.status]||'Aktif'}</small></div>
    <div class="notice mt">${ic('lock')}<span>Profil & tugas hanya bisa diubah pemiliknya. Iuran dicatat oleh pemiliknya sendiri, nama pencatat tersimpan.</span></div>
    ${c? `<div class="sec" style="margin:18px 2px 10px"><h2>Iuran bulanan</h2>${paketLabel(h,m)? `<span class="tag gold">${esc(paketLabel(h,m))}</span>` : ''}</div>
    <div class="bill" style="margin:0"><div class="brow"><span>Igar</span><b>${nf.format(c.igar)}</b></div>
      ${c.kamar? `<div class="brow"><span>Tambahan kamar</span><b>${nf.format(c.kamar)}</b></div>` : ''}
      ${c.items.map(x=>`<div class="brow"><span translate="no">${esc(x.nama)}</span><b>${nf.format(x.per)}</b></div>`).join('')}
      <div class="brow per"><span>Total per bulan</span><b>${egp(c.total)}</b></div></div>` : ''}
    <div class="sec" style="margin:18px 2px 10px"><h2>Tugas rumah</h2><span class="tiny">${tg.length} tugas</span></div>
    <div class="card list">${tg.map(x=>`<div class="tx"><span class="bd"><b translate="no">${esc(x.t)}</b><small>${FREQ[x.f]}</small></span></div>`).join('') || '<div class="empty">Belum ada tugas.</div>'}</div>
    ${h.hasProfil && m.profil.pin? `<div class="pin-box mt"><b>PIN pribadi</b><small>${esc(m.nama)} memakai PIN. Kalau dia lupa, reset di sini.</small>
      <button class="btn line sm mt-s" data-a="lihat-pin-reset" data-id="${m.id}">Reset PIN</button></div>` : ''}
    ${getMe()? '' : `<button class="btn gold block mt" data-a="ganti-aku">Pilih namamu dulu</button>`}`);
}
function pinSection(f){
  const milikku = getMe() === f.nama;
  if(milikku) return `<div class="pin-box"><b>PIN pribadi</b>
    <small>${f.pin? 'PIN aktif. Isi di bawah untuk mengganti.' : 'Belum ada PIN. Dengan PIN, orang lain tidak bisa memakai namamu di HP-nya.'}</small>
    <input id="m-pin" class="in pin-in mt-s" type="password" inputmode="numeric" maxlength="4" autocomplete="new-password" placeholder="${f.pin?'PIN baru (4 angka)':'Buat PIN (4 angka)'}" value="${esc(f.pinBaru||'')}">
    ${f.pin? `<button class="link mt-s" data-a="mf-pin-hapus">Hapus PIN</button>` : ''}</div>`;
  return `<div class="pin-box"><b>PIN pribadi</b>
    <small>${f.pin? esc(f.nama)+' memakai PIN. Kalau dia lupa, reset di sini.' : 'Belum ada PIN. Hanya '+esc(f.nama)+' yang bisa membuatnya, dari HP-nya sendiri.'}</small>
    ${f.pin? `<button class="btn line sm mt-s" data-a="mf-pin-reset">Reset PIN</button>` : ''}</div>`;
}
function syncMForm(){
  const f = S.mform; if(!f || !document.getElementById('m-nama')) return;
  f.nama = val('m-nama'); f.status = val('m-status') || 'aktif'; f.gabung = f.gabung || today(); f.keluar = f.status==='keluar'? (f.keluar || today()) : '';   // tanggal diisi otomatis dari status
  if(document.getElementById('m-pin')) f.pinBaru = val('m-pin');
  if(document.getElementById('m-kamar')) f.kamar = val('m-kamar');
  if(document.getElementById('m-kamar-sejak')) f.kamarDari = val('m-kamar-sejak');
  document.querySelectorAll('[data-task]').forEach(el=>{ const x = f.tugas[+el.dataset.task]; if(x) x.t = el.value; });
  document.querySelectorAll('[data-taskf]').forEach(el=>{ const x = f.tugas[+el.dataset.taskf]; if(x) x.f = el.value; });
  if(document.getElementById('m-task-new')){ f.newTask = document.getElementById('m-task-new').value; f.newF = val('m-task-f') || 'harian'; }
}
const freqOpts = sel => Object.entries(FREQ).map(([v,l])=>`<option value="${v}" ${sel===v?'selected':''}>${l.replace('Setiap ','')}</option>`).join('');
/* ---------- tambahan kamar: "mulai ditagih kapan?" ----------
   Baru ditanya setelah nominalnya diubah. 3 pilihan: bulan ini (bawaan), bulan depan, sejak bulan lalu (tagih mundur).
   Bulan lalu yang bisa dipilih: sejak orang itu masuk / rumah aktif, maks 12 bulan. */
function kamarBulanLalu(h, id){
  const kini = thisPeriod(), m = h.members.find(x=>x.id===id) || {};
  const awal = [h.tanggalAktivasi, m.tglGabung].filter(Boolean).map(d=>d.slice(0,7)).sort().pop() || pShift(kini, -12);
  const ps = []; for(let i=1; i<=12; i++){ const pp = pShift(kini, -i); if(pp < awal) break; ps.push(pp); }
  return ps;   // terbaru dulu
}
function kamarBox(f){
  const h = house(), kini = thisPeriod(), depan = pShift(kini, 1), dari = f.kamarDari || kini;
  const lama = kamarDi(h.tarif.tambahan, f.id, kini), baru = Math.max(0, parseFloat(f.kamar)||0);
  const jadwal = ((h.tarif.tambahan||{})[String(f.id)]||[]).filter(x=>x.dari > kini);
  const jadwalTeks = jadwal.length? `<p class="tiny kamar-info"><b>Terjadwal:</b> ${jadwal.map(x=>`mulai ${pLabel(x.dari)} ${x.n? 'jadi '+nf.format(x.n)+' EGP' : 'dihapus'}`).join(', ')}.</p>` : '';
  if(Math.abs(baru - lama) < 0.005 && dari===kini) return jadwalTeks;   // belum diubah: tidak perlu ditanya
  const lalu = kamarBulanLalu(h, f.id), mode = dari < kini? 'lalu' : dari > kini? 'depan' : 'kini';
  /* pilihan berbentuk radio: lingkaran + judul + keterangan singkat, jadi jelas bisa dipilih */
  const opsi = (v, judul, sub) => `<button type="button" class="kk-opsi ${mode===v?'on':''}" role="radio" aria-checked="${mode===v}" data-a="kd-pilih" data-v="${v}">
      <i class="kk-dot" aria-hidden="true"></i><span><b>${judul}</b><small>${sub}</small></span></button>`;
  /* akibatnya dalam angka: iuran orang ini per bulan (igar + perlengkapan + tambahan) */
  const dasar = r2(rincianIkut(h, f.ikut, f.id, kini).total - lama), jadi = n => nf.format(r2(dasar + n))+' EGP';
  const baris = (k, v, cat) => `<div class="kk-row"><span>${k}</span><b>${v}</b>${cat? `<small>${cat}</small>` : ''}</div>`;
  const hasil = mode==='depan'? baris(pLabel(kini), jadi(lama), 'tetap') + baris(pLabel(depan)+' dst', jadi(baru))
    : mode==='lalu'? baris(pLabel(dari)+(dari < pShift(kini,-1)? ' – '+pLabel(pShift(kini,-1)) : ''), (baru-lama >= 0? '+' : '')+nf.format(r2(baru-lama))+' EGP/bulan', 'yang sudah lunas jadi tunggakan') + baris(pLabel(kini)+' dst', jadi(baru))
    : (Math.abs(baru-lama) > 0.005? baris(pLabel(kini)+' dst', `<s>${nf.format(r2(dasar+lama))}</s> ${jadi(baru)}`, baru > lama? 'kalau sudah lunas, selisihnya jadi sisa' : '') : baris(pLabel(kini)+' dst', jadi(baru)));
  return `<div class="kamar-kapan" role="radiogroup" aria-label="Mulai ditagih kapan?"><span class="kk-q">Mulai ditagih kapan?</span>
      <div class="kk-opsis">${opsi('kini', 'Bulan ini', pLabel(kini))}${opsi('depan', 'Bulan depan', pLabel(depan))}${lalu.length? opsi('lalu', 'Sejak bulan lalu', 'tagih mundur') : ''}</div>
      ${mode==='lalu' && lalu.length > 1? `<label class="kk-sejak"><span>Sejak</span><select id="m-kamar-sejak" class="in">${lalu.map(pp=>`<option value="${pp}" ${pp===dari?'selected':''}>${pLabel(pp)}</option>`).join('')}</select></label>` : ''}
      <div class="kk-hasil" aria-live="polite">${hasil}</div></div>${jadwalTeks}`;
}
const kamarBoxUlang = () => { const el = document.getElementById('m-kamar-box'); if(el && S.mform) el.innerHTML = kamarBox(S.mform); };
function vMember(){
  const h = house(), f = S.mform;
  return sheet(f.id? 'Profil '+f.nama : 'Tambah penghuni', `
    ${h.hasProfil? `<div class="photo-pick">${avatarRaw(f.warna, f.nama||'?', 'xl', f.avatar)}
      <div class="sp"><span class="tiny">${f.avatar? 'Avatar dipilih. Geser untuk ganti.' : 'Geser untuk memilih'}</span></div></div>${vAvatarPick(f)}`
      : noticeMigrasi()+'<div class="mt"></div>'}
    <section class="mp-sec"><label class="f"><span>Nama</span><input id="m-nama" class="in" value="${esc(f.nama)}" autocomplete="off"></label>
    <label class="f"><span>Status</span><select id="m-status" class="in">
      ${[['aktif','Masih tinggal'],...(f.status==='cuti'? [['cuti','Cuti / pulang']] : []),['keluar','Sudah keluar']].map(([v,l])=>`<option value="${v}" ${f.status===v?'selected':''}>${l}</option>`).join('')}</select></label></section>
    ${h.hasProfil? `
    <section class="mp-sec"><div class="sec mp-hd"><h2>Iuran bulanan</h2>${h.tarif.perlengkapan.length? `<span class="tag gold">${esc(paketLabelIkut(h, f.ikut))}</span>` : ''}</div>
    ${!h.tarif.siap? S.page==='atur'? `<p class="tiny">Pembagian iuran akan muncul setelah profil disimpan.</p>` : `<div class="notice"><span class="sp">Igar & perlengkapan belum diatur.</span><button class="btn gold sm" data-a="sheet" data-v="tarif">Atur</button></div>`
    : (()=>{ const c = rincianIkut(h, f.ikut, f.id), full = f.ikut==='semua';
      const per = id => { const x = c.items.find(y=>y.id===id); return x; };
      return `<div class="bill" style="margin:0">
        <div class="brow"><span>Igar · ${nf.format(h.tarif.igar)} ÷ ${c.nOrang} orang</span><b>${nf.format(c.igar)}</b></div>
        ${f.id? `<label class="brow kamar-in"><span class="sp">Tambahan igar kamar<small class="ikut-sub">Isi kalau sekamar sendiri / kamarnya lebih sedikit orang. Ditagih tiap bulan.</small></span>
          <input id="m-kamar" class="in tk-in" type="number" inputmode="decimal" min="0" value="${esc(f.kamar||'')}" placeholder="0" aria-label="Tambahan igar kamar per bulan (EGP)"></label>
        <div id="m-kamar-box">${kamarBox(f)}</div>` : ''}
        ${h.tarif.perlengkapan.length? `
        <div class="ikut-hd"><span>Perlengkapan rumah yang ikut</span>
          <button class="chip ${full?'on':''}" data-a="mf-full">${full? ic('check')+' ' : ''}Full (semua)</button></div>
        ${h.tarif.perlengkapan.map(x=>{ const on = full || f.ikut.includes(x.id), r = per(x.id);
          return `<button class="ikut ${on?'on':''}" data-a="mf-ikut" data-v="${esc(x.id)}" role="checkbox" aria-checked="${on}">
            <i>${on? ic('check') : ''}</i><span class="sp">${esc(x.nama)}<small class="ikut-sub">${on? `${nf.format(x.harga)} ÷ ${r.n} orang` : 'tidak ikut'}</small></span><b>${on? nf.format(r.per) : '—'}</b></button>`; }).join('')}`
        : `<p class="tiny" style="padding:6px 0">Belum ada item perlengkapan.</p>`}
        <div class="brow per"><span>Iuran ${esc(f.nama||'orang ini')} per bulan</span><b id="m-total">${egp(r2(c.total - c.kamar + (f.id? Math.max(0, parseFloat(f.kamar)||0) : 0)))}</b></div></div>`; })()}</section>
    <section class="mp-sec"><div class="sec mp-hd"><h2>Tugas rumah</h2><span class="tiny">${f.tugas.length} tugas</span></div>
    ${f.tugas.map((x,i)=>`<div class="taskrow"><input class="in" data-task="${i}" value="${esc(x.t)}" aria-label="Tugas ${i+1}">
      <select class="in" data-taskf="${i}" aria-label="Jadwal">${freqOpts(x.f)}</select>
      <button class="x" data-a="mf-task-del" data-v="${i}" aria-label="Hapus tugas">${ic('x')}</button></div>`).join('')}
    <div class="taskrow"><input class="in" id="m-task-new" placeholder="Mis. Buang sampah setiap pagi" value="${esc(f.newTask)}" autocomplete="off" enterkeyhint="done">
      <select class="in" id="m-task-f" aria-label="Jadwal">${freqOpts(f.newF)}</select>
      <button class="x gold" data-a="mf-task-add" aria-label="Tambah tugas">${ic('plus')}</button></div></section>` : ''}
    ${h.hasProfil && f.id? pinSection(f) : ''}
    <div id="err-f" class="err" hidden></div>
    <button class="btn gold block" data-a="sv-member">${ic('check')} Simpan profil</button>
    ${f.id? `<button class="btn red block mt-s" data-a="del-member">${ic('trash')} Hapus dari daftar</button>` : ''}`);
}

/* ---------- igar (sama semua) & daftar perlengkapan rumah (harga per orang) ---------- */
/* "Atur rumah" = halaman penuh: sewa, tagihan lain, kamar lebih & hasil per orang di satu tempat (menggantikan sheet tarif lama) */
function aturBangun(){
  const h = house(), p = thisPeriod();
  return { igar: h.tarif.siap ? h.tarif.igar : '', items: h.tarif.perlengkapan.map(x=>({...x})),
    kamar: Object.fromEntries(aktif(h).map(m=>{ const n = kamarDi(h.tarif.tambahan, m.id, p); return [String(m.id), n? String(n) : '']; })), dari: p };
}
function openTarif(){
  const h = house();
  if(!h.hasProfil) return toast('Jalankan supabase-migration.sql dulu untuk memakai pengaturan iuran.');
  S.aform = {...aturBangun(), asal:S.page, periode:S.period};
  S.from = S.page? S.from : S.tab; S.page = 'atur'; S.sheet = null; S.period = null;
  render(); window.scrollTo(0, 0);
}
function syncAtur(){
  const f = S.aform; if(!f || !document.getElementById('a-igar')) return;
  f.igar = val('a-igar');
  document.querySelectorAll('#atur [data-ak]').forEach(i=>{ f.kamar[i.dataset.ak] = i.value; });
  document.querySelectorAll('#atur [data-ar]').forEach(row=>{ const x = f.items[+row.dataset.ar]; if(!x) return;
    x.nama = row.querySelector('[data-f=nama]').value; x.harga = row.querySelector('[data-f=harga]').value; });
  const d = document.getElementById('a-dari');
  if(d && d.value!==f.dari){
    // Ikuti jadwal tersimpan untuk kolom yang belum diedit.
    const tb = house().tarif.tambahan;
    document.querySelectorAll('#atur [data-ak]').forEach(i=>{
      const id = i.dataset.ak;
      if(+i.value===kamarDi(tb, id, f.dari)) f.kamar[id] = i.value = kamarDi(tb, id, d.value)||'';
    });
    f.dari = d.value;
  }
}
function tarifBerubah(h, igar, items){
  const lama = h.tarif.perlengkapan;
  return igar!==h.tarif.igar || items.length!==lama.length || items.some((x,i)=>
    x.id!==lama[i].id || x.nama.trim()!==lama[i].nama || +x.harga!==lama[i].harga);
}
function aturBerubah(){
  const f = S.aform, h = house();
  return (f.igar==='')===h.tarif.siap || tarifBerubah(h,+f.igar,f.items) ||
    aktif(h).some(m=>+(f.kamar[m.id]||0)!==kamarDi(h.tarif.tambahan,m.id,f.dari));
}
function bolehKeluarAtur(){
  syncAtur();
  return !S.aform.sibuk && (!aturBerubah() || confirm(t('Tinggalkan perubahan iuran tanpa menyimpan?')));
}
function kembaliAtur(){
  if(!bolehKeluarAtur()) return;
  tutupAtur(S.aform); render();
}
function tutupAtur(f){
  S.aform = null; S.page = f.asal || null; S.period = f.periode || null;
  if(!S.page){ S.tab = S.from || 'rumah'; S.from = null; }
}
/* Gunakan pembagian dan pembulatan yang sama dengan tagihan asli, tanpa mengubah data rumah. */
function aturPrev(){
  const f = S.aform, h = house(), ms = aktif(h), n = ms.length;
  if(!n) return `<p class="tiny">Belum ada penghuni. Tambah penghuni dulu untuk melihat pembagiannya.</p>`;
  const tarif = {...h.tarif, igar:Math.max(0,+f.igar||0), perlengkapan:f.items.map(x=>({...x,harga:Math.max(0,+x.harga||0)}))};
  const contoh = {...h, tarif};
  const rows = ms.map(m=>{
    const {igar:sewa, perl} = rincianIkut(contoh, m.profil.ikut, m.id, f.dari);
    const kamar = r2(Math.max(0, +f.kamar[m.id]||0));
    const total = r2(sewa + perl + kamar);
    return {m, sewa, perl, kamar, total, beda:r2(total-tagihanOf(h,m,f.dari))};
  });
  const tot = r2(rows.reduce((a,r)=>a + r.total, 0));
  return `<div class="at-tot"><span>Total rumah per bulan</span><b>${nf.format(tot)} <em>EGP</em></b><small>${n} penghuni · ${pLabel(f.dari)}</small></div>
    <div class="at-ppl">${rows.map(r=>`<div class="at-p">${avatar(r.m, 'sm')}
      <span class="at-pn"><b translate="no">${esc(r.m.nama)}</b><small>sewa ${nf.format(r.sewa)}${r.perl? ' · tagihan '+nf.format(r.perl) : ''}${r.kamar? ' · kamar '+nf.format(r.kamar) : ''}</small></span>
      <b class="at-pt">${h.tarif.siap && r.beda? `<small><s>${nf.format(r2(r.total-r.beda))}</s> →</small>`:''}${nf.format(r.total)}${h.tarif.siap && r.beda? `<small>${r.beda>0?'+':''}${egp(r.beda)}</small>` : ''}</b></div>`).join('')}</div>`;
}
function vAtur(){
  const h = house(), f = S.aform || (S.aform = aturBangun()), ms = aktif(h), kini = thisPeriod(), depan = pShift(kini, 1);
  const kepala = (no, judul, ket) => `<header class="at-hd"><i>${no}</i><div><h2>${judul}</h2><p>${ket}</p></div></header>`;
  return `${tbar('Atur rumah', 'rumah', 'atur-back')}<div id="atur">
    ${h.tarif.siap? `<div class="at-warn"><b>Sewa dan tagihan berlaku untuk semua bulan.</b><span>Perubahan bisa membuat iuran yang sudah lunas jadi kurang. Nominal pembayaran tetap sama.</span></div>` : `<p class="at-lead"><span class="tag tag-awal">Setup awal</span> Isi <b>total satu rumah per bulan</b>. Igarin yang membaginya.</p>`}
    <section class="at-sec">${kepala(1, 'Sewa rumah', 'Yang dibayar ke pemilik. Sudah termasuk listrik atau air? Jangan ditambah lagi di bawah.')}
      <label class="at-money"><input id="a-igar" class="in big-in" type="number" inputmode="decimal" min="0" value="${esc(f.igar)}" placeholder="mis. 6000" aria-label="Sewa ke pemilik per bulan (EGP)"><em>EGP / bulan</em></label>
    </section>
    <section class="at-sec">${kepala(2, 'Tagihan lain', 'Isi total bulanan di luar sewa. Kosongkan jika tidak ada.')}
      ${f.items.length? '' : `<button class="link at-contoh" data-a="at-contoh">Pakai contoh</button>`}
      ${tagihanChips('at-chip', f.items)}
      ${f.items.length? `<div class="at-th"><span>Nama tagihan</span><span>Total/bulan</span></div>` : ''}
      ${f.items.map((x,i)=>`<div class="at-row" data-ar="${i}">
        <input class="in" data-f="nama" value="${esc(x.nama)}" placeholder="Nama, mis. WiFi" aria-label="Nama tagihan">
        <input class="in harga" data-f="harga" type="number" inputmode="decimal" min="0" value="${esc(x.harga)}" placeholder="Per bulan" aria-label="Total harga satu rumah">
        <button class="x" data-a="at-del" data-v="${i}" aria-label="Hapus tagihan">${ic('x')}</button></div>`).join('')}
      <button class="btn line sm at-add" data-a="at-add">${ic('plus')} Tambah tagihan</button>
    </section>
    <section class="at-sec">${kepala(3, 'Bayar lebih karena kamarnya?', 'Isi tambahan per bulan di bawah namanya. Tetap dihitung 1 orang untuk sewa.')}
      ${ms.length? ms.map(m=>`<div class="at-kam">${avatar(m, 'sm')}
        <b translate="no">${esc(m.nama)}</b>
        <input class="in tk-in" data-ak="${esc(String(m.id))}" type="number" inputmode="decimal" min="0" value="${esc(f.kamar[String(m.id)]||'')}" placeholder="0" aria-label="Tambahan kamar ${esc(m.nama)} per bulan (EGP)"></div>`).join('')
        : `<p class="tiny">Belum ada penghuni.</p>`}
      <label class="f at-dari"><span>Tambahan kamar berlaku mulai</span>
        <select id="a-dari" class="in"><option value="${kini}" ${f.dari!==depan?'selected':''}>Bulan ini (${pLabel(kini)})</option><option value="${depan}" ${f.dari===depan?'selected':''}>Bulan depan (${pLabel(depan)})</option></select></label>
      <button class="btn line sm at-add" data-a="atur-agt">${ic('plus')} Tambah penghuni</button>
    </section>
    <section class="at-hasil"><h2>Pratinjau iuran per orang</h2><div id="atur-prev">${aturPrev()}</div></section>
    <div id="err-f" class="err mt-s" role="alert" hidden></div>
    <button class="btn gold block mt" data-a="sv-atur" ${f.sibuk?'disabled':''}>${f.sibuk?'Menyimpan…':ic('check')+' Simpan'}</button></div>`;
}
function syncTForm(){
  const f = S.tform; if(!f || !document.getElementById('t-igar')) return;
  f.igar = val('t-igar');
  document.querySelectorAll('[data-kr]').forEach(row=>{ const x = f.items[+row.dataset.kr]; if(!x) return;
    x.nama = row.querySelector('[data-f=nama]').value; x.harga = row.querySelector('[data-f=harga]').value; });
}
/* pratinjau: total rumah & perkiraan per orang kalau semua anggota ikut semua item */
function infoTotal(igarRaw, items, n){
  const igar = parseFloat(igarRaw)||0, perl = items.reduce((a,x)=>a+(parseFloat(x.harga)||0), 0), tot = r2(igar+perl);
  return `Total rumah per bulan: <b>${egp(tot)}</b>` + (n ? ` · dibagi ${n} anggota ≈ <b>${egp(r2(tot/n))}</b> per orang (kalau semua ikut semua)` : '');
}
function tfInfo(){ const f = S.tform; return infoTotal(f.igar, f.items, aktif(house()).length); }
/* ---------- pengaturan awal: wajib diisi saat rumah belum punya anggota / igar ---------- */
/* hanya rumah yang benar-benar baru (belum ada igar & belum ada anggota sama sekali); rumah lama & contoh tidak dapat popup */
function drafSetup(h){
  const data=bacaAwal(h), d=data?.draf;
  if(data?.fase!=='setup' || !d || !Array.isArray(d.anggota) || !Array.isArray(d.kamar) || !Array.isArray(d.items)) return null;
  if(h.payments.length || h.expenses.length || h.pemasukan.length) return null;
  const nama=d.anggota.map(n=>n.trim().toLowerCase());
  if(h.members.some(m=>m.status!=='aktif' || !nama.includes(m.nama.toLowerCase()))) return null;
  if((h.tarif.siap || h.members.length) && !d.dikirim) return null;
  return d;
}
function simpanDrafSetup(f){
  const h=house();
  if(!f?.panduan || !h || h.id!==f.rumahId || bacaAwal(h)?.fase!=='setup') return;
  // PIN selalu diminta ulang setelah muat ulang.
  const {anggota,kamar,igar,items,dikirim,sudahLog}=f;
  simpanAwal(h,{fase:'setup',draf:{anggota,kamar,igar,items,dikirim,sudahLog}});
}
const needsSetup = h => !!h && !DEMO && h.hasProfil && ((!h.tarif.siap && !h.members.length) || !!drafSetup(h));
function openSetup(){
  const h = house();
  const panduan = needsSetup(h) && bacaAwal(h)?.fase==='setup';
  S.setup = { rumahId:h.id, panduan, pengantar:panduan, igar: h.tarif.siap ? h.tarif.igar : '', items: h.tarif.perlengkapan.map(x=>({...x})),
    anggota: aktif(h).length ? aktif(h).map(m=>m.nama) : ['', ''], kamar:[], step:0, anim:null };
  const d=panduan && drafSetup(h);
  if(d) Object.assign(S.setup,{anggota:d.anggota,kamar:d.kamar,igar:d.igar,items:d.items,dikirim:d.dikirim,
    sudahLog:d.sudahLog,pengantar:false,pulih:true,ulangi:true});
  if(S.setup.anggota.length < 2) S.setup.anggota.push('');
  S.setup.pin = S.setup.anggota.map(()=>'');
  S.sheet = {name:'setup'}; S.rulesPopup = false;
}
function syncSetup(){
  const f = S.setup; if(!f || !document.querySelector('#layer .sheet.setup')) return;
  if(document.getElementById('su-igar')) f.igar = val('su-igar');
  document.querySelectorAll('#layer [data-sa]').forEach(el=>{ f.anggota[+el.dataset.sa] = el.value; });
  document.querySelectorAll('#layer [data-sp]').forEach(el=>{ f.pin[+el.dataset.sp] = el.value; });
  document.querySelectorAll('#layer [data-sk]').forEach(el=>{ (f.kamar = f.kamar||[])[+el.dataset.sk] = el.value; });
  document.querySelectorAll('#layer [data-si]').forEach(row=>{ const x = f.items[+row.dataset.si]; if(!x) return;
    x.nama = row.querySelector('[data-f=nama]').value; x.harga = row.querySelector('[data-f=harga]').value; });
  simpanDrafSetup(f);
}
function suRincian(f){
  const orang = f.anggota.map((nama,i)=>({nama:nama.trim(), kamar:r2(f.kamar[i])})).filter(x=>x.nama);
  const items = f.items.filter(x=>x.nama.trim() || x.harga!=='');
  const biaya = items.reduce((sum,x)=>sum+(+x.harga||0), +f.igar||0);
  const ekstra = r2(orang.reduce((sum,x)=>sum+x.kamar, 0));
  return {orang, items, biaya, ekstra, total:r2(biaya+ekstra)};
}
function suInfo(){
  const d = suRincian(S.setup);
  return `<span>Total rumah per bulan</span> <b>${egp(d.total)}</b>`;
}
function suRingkasan(f){
  const {orang, items, biaya, ekstra, total} = suRincian(f);
  const baris = (label,n)=>`<div class="brow"><span>${esc(label)}</span><b>${nf.format(n)}</b></div>`;
  // Sebelum ID penghuni tersedia, penerima sisa sen belum diketahui.
  const bagian = thisPeriod() >= SEN_MULAI? r2(biaya/orang.length) :
    r2(items.reduce((sum,x)=>sum+r2(x.harga/orang.length), r2(f.igar/orang.length)));
  return `<div class="bill su-bill">
    ${baris('Sewa rumah', f.igar)}
    ${items.map(x=>baris(x.nama, x.harga)).join('')}
    ${ekstra? baris('Tambahan kamar', ekstra) : ''}
    <div class="brow per"><span>Total rumah per bulan</span><b>${egp(total)}</b></div>
    </div>
    <div class="sec"><h2>Perkiraan per orang</h2><button class="link" data-a="su-edit" data-v="1">Ubah penghuni</button></div>
    <div class="bill su-bill">${orang.map(o=>`<div class="brow"><span><span translate="no">${esc(o.nama)}</span>${o.kamar? `<small class="ikut-sub"><span>Tambahan kamar</span> +${egp(o.kamar)}</small>` : ''}</span><b>${egp(r2(bagian+o.kamar))}</b></div>`).join('')}</div>
    <p class="tiny">Semua penghuni ikut semua tagihan. Masing-masing bisa mengubah pilihannya di profil.</p>`;
}
function suKembali(ke){
  const f = S.setup;
  if(f?.panduan && !f.sibuk && !f.step && !f.pengantar){
    syncSetup(); f.pengantar = true; renderLayer(); suFokus(); return;
  }
  if(!f || f.sibuk || !f.step) return;
  syncSetup(); f.step = ke ?? f.step-1; f.anim = 'mundur'; renderLayer(); suFokus();
}
function salahIsian(input, pesan){
  ferr(pesan);
  if(input){
    const panel = input.closest('details'); if(panel) panel.open = true;
    const error = input.closest('.setup,#atur')?.querySelector('#err-f');
    if(error && input.closest('#atur')) input.closest('.at-sec').append(error);
    input.setAttribute('aria-invalid', 'true');
    input.setAttribute('aria-describedby', 'err-f');
    input.focus({preventScroll:true}); input.scrollIntoView({block:'center'});
    input.addEventListener('input', ()=>{
      input.removeAttribute('aria-invalid'); input.removeAttribute('aria-describedby');
      if(error) error.hidden = true;
    }, {once:true});
  }
}
function cekTagihan(root){
  const nama = new Set();
  for(const row of document.querySelectorAll(root)){
    const label = row.querySelector('[data-f=nama]'), harga = row.querySelector('[data-f=harga]');
    const key = label.value.trim().toLowerCase();
    if(!key && !harga.value && !harga.validity.badInput) continue;
    if(!key){ salahIsian(label, 'Setiap tagihan perlu nama.'); return false; }
    if(nama.has(key)){ salahIsian(label, 'Nama tagihan tidak boleh sama.'); return false; }
    if(!harga.value || !(+harga.value>=0)){ salahIsian(harga, 'Isi total harga satu rumah untuk setiap tagihan.'); return false; }
    nama.add(key);
  }
  return true;
}
/* pengaturan awal = wizard: satu pertanyaan per layar, tiap layar dicek dulu sebelum lanjut */
const SU_N = 5;
function suLanjut(f){
  if(f.step===1 && !f.anggota.slice(1).some(x=>x.trim()) && !f.pin.slice(1).some(Boolean)) return 'Lewati';
  return f.step===3? 'Cek iuran' : 'Lanjut';
}
function suIgarInfo(){
  const f = S.setup, igar = parseFloat(f.igar), n = f.anggota.filter(x=>x.trim()).length;
  if(f.panduan && igar>0 && n) return `<b>${egp(igar)} ÷ ${n} ≈ ${egp(r2(igar/n))}</b> <span>per orang</span>`;
  if(!(igar>0)) return 'Isi 0 kalau rumahmu tidak bayar sewa.';
  return n ? `Sekitar <b>${egp(r2(igar/n))}</b> per orang (${n} anggota).` : '';
}
function suFokus(){
  const sh = document.querySelector('#layer .sheet'); if(sh) sh.scrollTop = 0;
  if(S.setup.pengantar){ sh?.querySelector('[data-a="su-mulai"]')?.focus({preventScroll:true}); return; }
  if((S.setup.step||0) < 3){ const i = document.querySelector('#layer .su-body input'); if(i) i.focus({preventScroll:true}); }
}
function suPengantar(){
  const langkah = [
    ['user','Satu akun untuk satu rumah','Setiap penghuni memilih namanya dan masuk dengan PIN pribadi.'],
    ['coins','Iuran dibagi otomatis','Isi total sewa dan tagihan rumah. Cek bagian tiap orang sebelum menyimpan.'],
    ['broom','Kelola rumah bersama','Setelah setup, buka Beranda untuk mencatat kas dan membagi tugas.']
  ];
  return `<div class="scrim wajib su-panduan"><div class="sheet setup" role="dialog" aria-modal="true" aria-labelledby="su-salam">
    <div class="su-body su-welcome">
      <span class="su-mark" aria-hidden="true">${ic('home')}</span>
      <h2 id="su-salam" class="su-q">Selamat datang di Igarin</h2>
      <p class="su-sub" translate="no">${esc(house().nama)}</p>
      <ul>${langkah.map(([ikon,judul,isi])=>`<li><i>${ic(ikon)}</i><div><b>${judul}</b><p>${isi}</p></div></li>`).join('')}</ul>
    </div>
    <div class="su-foot"><button class="btn gold" data-a="su-mulai">Mulai atur rumah ${ic('arrow')}</button></div>
  </div></div>`;
}
function suPanel(f, s){
  if(s===4) return {q:'Cek pembagian iuran', sub:'Pastikan nominal per bulan sudah sesuai sebelum disimpan.', html:suRingkasan(f)};
  const baris = i => `<div class="su-row"><input class="in" data-sa="${i}" value="${esc(f.anggota[i])}" placeholder="Nama anggota ${i+1}" aria-label="Nama anggota ${i+1}" autocomplete="off" enterkeyhint="next">
      <input class="in su-pin" data-sp="${i}" value="${esc((f.pin||[])[i]||'')}" type="password" inputmode="numeric" maxlength="4" autocomplete="new-password" placeholder="PIN" aria-label="PIN anggota ${i+1}">
      <button class="x" data-a="su-del-agt" data-v="${i}" aria-label="Hapus baris">${ic('x')}</button></div>`;
  if(s===0) return {q:'Siapa namamu?', sub:'Mulai dari kamu dulu. Bikin PIN 4 angka supaya cuma kamu yang bisa masuk pakai namamu.',
    html:`<label class="su-lbl" for="su-n0">Namamu</label>
      <input id="su-n0" class="in" data-sa="0" value="${esc(f.anggota[0])}" placeholder="Namamu" autocomplete="off" enterkeyhint="next">
      <label class="su-lbl" for="su-p0" style="margin-top:16px">PIN 4 angka</label>
      <input id="su-p0" class="in su-pin0" data-sp="0" value="${esc((f.pin||[])[0]||'')}" type="password" inputmode="numeric" maxlength="4" autocomplete="new-password" placeholder="••••" enterkeyhint="next">
      <p class="pin-hint">🔢 PIN wajib <b>4 angka</b> (0–9), tidak boleh huruf.</p>`};
  if(s===1) return {q:'Siapa teman serumahmu?', sub:'Isi nama dan PIN 4 angka tiap orang, lalu kabari PIN ke masing-masing. Boleh dilewati, nanti bisa ditambah di Pengaturan.',
    html: f.anggota.map((n,i)=> i? baris(i) : '').join('') + `<p class="pin-hint">🔢 PIN wajib <b>4 angka</b> (0–9), tidak boleh huruf.</p>
      <button class="btn line sm" data-a="su-add-agt" style="margin-top:10px">${ic('plus')} Tambah anggota</button>`};
  if(s===2) return {q:'Berapa sewa rumah per bulan?', sub:'Yang dibayar ke pemilik (igar). Sudah termasuk listrik atau air? Tidak usah ditambah lagi nanti. Belum pasti? Isi perkiraan.',
    html:`<label class="at-money"><input id="su-igar" class="in big-in" type="number" inputmode="decimal" min="0" value="${esc(f.igar)}" placeholder="mis. 6000" aria-label="Igar satu rumah per bulan"><em>EGP / bulan</em></label>
      <p class="tiny" id="su-igar-info" style="margin:10px 2px 0">${suIgarInfo()}</p>
      ${f.anggota.some(x=>x.trim())? `<details class="su-kamar" ${(f.kamar||[]).some(v=>parseFloat(v)>0)? 'open' : ''}><summary>Ada yang bayar lebih karena kamarnya? <small>(opsional)</small></summary>
        <p class="tiny">Tambahan igar kamar per bulan, mis. sekamar sendiri. Di luar pembagian igar. Bisa diubah nanti di profil orangnya.</p>
        ${f.anggota.map((n,i)=> n.trim()? `<div class="tk-row"><span class="sp">${esc(n.trim())}</span><input class="in tk-in" data-sk="${i}" type="number" inputmode="decimal" min="0" value="${esc((f.kamar||[])[i]||'')}" placeholder="0" aria-label="Tambahan kamar ${esc(n.trim())}"></div>` : '').join('')}</details>` : ''}`};
  return {q:'Ada tagihan atau perlengkapan bulanan?', sub:'Ketuk yang dibayar di luar sewa, lalu isi total satu rumah per bulan. Belum pasti, mis. listrik? Isi perkiraan. Boleh dikosongkan.',
    html:`<details class="su-bagi"><summary>Kalau ada yang tidak ikut?</summary>
        <p>Misalnya, WiFi 600 EGP dipakai 3 dari 5 orang. Masing-masing pengguna membayar 200 EGP. Dua lainnya tidak ikut membayar WiFi.</p>
        <p>Saat setup, semua ikut. Setelah disimpan, yang tidak ikut bisa membuka Iuran, mengetuk namanya, lalu melepas centang WiFi dan menyimpan profil.</p></details>
      ${f.items.length? '' : `<button class="link" data-a="su-contoh" style="margin:-8px 0 10px">Pakai contoh</button>`}
      ${tagihanChips('su-chip', f.items)}
      ${f.items.map((x,i)=>`<div class="kroom" data-si="${i}"><div class="kroom-top">
        <input class="in" data-f="nama" value="${esc(x.nama)}" placeholder="Nama, mis. WiFi" aria-label="Nama perlengkapan">
        <input class="in harga" data-f="harga" type="number" inputmode="decimal" min="0" value="${esc(x.harga)}" placeholder="Per bulan" aria-label="Total harga satu rumah">
        <button class="x" data-a="su-del-item" data-v="${i}" aria-label="Hapus perlengkapan">${ic('x')}</button></div></div>`).join('')}
      <button class="btn line sm" data-a="su-add-item">${ic('plus')} Tambah perlengkapan</button>
      <p class="tiny" id="su-info" style="margin:14px 2px 0">${suInfo()}</p>`};
}
/* sengaja tanpa tombol tutup: lembar ini baru hilang setelah disimpan */
function vSetup(){
  const f = S.setup;
  if(!f.sibuk && !f.pengantar) simpanDrafSetup(f);
  if(f.pengantar) return suPengantar();
  const s = f.step||0, last = s===SU_N-1, p = suPanel(f, s);
  if(f.panduan){
    p.sub = [
      'Pilih nama yang mudah dikenali teman serumah. PIN ini dipakai setiap kali kamu memilih namamu.',
      'Semua memakai akun rumah yang sama. Beri tiap orang PIN 4 angka secara pribadi. Kamu juga bisa menambah mereka nanti.',
      'Masukkan total sewa satu rumah, bukan bagianmu saja.',
      'Tambahkan hanya biaya di luar sewa. Kalau air sudah termasuk sewa, jangan masukkan lagi. Boleh dikosongkan.',
      'Cek nama, tagihan, dan tambahan kamar. Gunakan Kembali untuk memperbaiki isian sebelum disimpan.'
    ][s];
    if(f.pulih && s===0) p.sub='Pengaturan dipulihkan. Masukkan ulang PIN yang sama untuk setiap nama. PIN tidak disimpan di perangkat.';
  }
  const anim = f.anim; f.anim = null;
  const prog = `<div class="su-prog" role="progressbar" aria-valuemin="1" aria-valuemax="${SU_N}" aria-valuenow="${s+1}">${Array.from({length:SU_N},(_,i)=>`<i class="${i<s? 'on' : i===s? 'now' : ''}"></i>`).join('')}</div>`;
  return `<div class="scrim wajib${f.panduan?' su-panduan':''}"><div class="sheet setup" role="dialog" aria-modal="true" aria-label="Pengaturan awal rumah">
    <div class="su-top">${prog}<span class="su-cnt">${s+1}/${SU_N}</span></div>
    <div class="su-body${anim? ' '+anim : ''}">
      <h2 class="su-q">${p.q}</h2>
      <p class="su-sub">${p.sub}</p>
      ${f.panduan && s===2? `<div class="su-contoh-igar"><span>Contoh untuk 5 orang</span><b>6.000 EGP ÷ 5 = 1.200 EGP</b></div>` : ''}
      ${p.html}
    </div>
    <div class="su-foot">
      <div id="err-f" class="err" role="alert" hidden></div>
      ${s || f.panduan? `<button class="btn line" data-a="su-back" ${f.sibuk?'disabled':''}>${ic('left')} Kembali</button>` : ''}
      <button class="btn gold" data-go data-a="${last? 'sv-setup' : 'su-next'}" ${f.sibuk?'disabled':''}>${f.sibuk? 'Menyimpan…' : last? (f.ulangi?'Coba lagi':ic('check')+' Simpan') : `<span>${suLanjut(f)}</span>${ic('arrow')}`}</button>
    </div>
  </div></div>`;
}
/* tombol cepat tagihan umum rumah Masisir: ketuk = tambah baris, tinggal isi angkanya */
const TAGIHAN_UMUM = ['Listrik', 'Air', 'Gas', 'WiFi', 'Beras', 'Sabun & kebersihan'];
function tagihanChips(aksi, items){
  const ada = new Set(items.map(x=>String(x.nama||'').trim().toLowerCase()));
  const sisa = TAGIHAN_UMUM.filter(n=>!ada.has(n.toLowerCase()));
  return sisa.length ? `<div class="tg-chips" style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px">${sisa.map(n=>`<button class="btn line sm" data-a="${aksi}" data-v="${esc(n)}">${ic('plus')} ${esc(n)}</button>`).join('')}</div>` : '';
}
function vTarif(){
  const f = S.tform;
  return sheet('Iuran & perlengkapan', `
    <p class="muted" style="margin-bottom:14px">Isi <b>total untuk satu rumah per bulan</b>. Igarin yang membaginya ke tiap orang, jadi kamu tidak perlu menghitung sendiri.</p>
    <label class="f"><span>Sewa rumah per bulan (EGP)</span><input id="t-igar" class="in big-in" type="number" inputmode="decimal" min="0" value="${esc(f.igar)}" placeholder="mis. 6000"></label>
    <p class="tiny" style="margin:-4px 2px 4px"><b>Isi sesuai yang kamu bayar ke pemilik.</b> Kalau sewanya sudah termasuk listrik atau air, jangan ditambah lagi di bawah. Belum tahu berapa orang? Tidak apa-apa, dibagi rata otomatis ke anggota yang ada. Isi 0 kalau tidak bayar sewa.</p>
    <div class="sec" style="margin:14px 2px 6px"><h2>Tagihan lain &amp; perlengkapan</h2>${f.items.length? '' : `<button class="link" data-a="tf-contoh">Pakai contoh</button>`}</div>
    <p class="tiny" style="margin:0 2px 8px">Yang rutin tiap bulan saja. Ketuk untuk menambah, lalu isi total satu rumah. Boleh dikosongkan.</p>
    ${tagihanChips('tf-chip', f.items)}
    ${f.items.map((x,i)=>`<div class="kroom" data-kr="${i}">
      <div class="kroom-top">
        <input class="in" data-f="nama" value="${esc(x.nama)}" placeholder="Nama item, mis. WiFi" aria-label="Nama item">
        <input class="in harga" data-f="harga" type="number" inputmode="decimal" min="0" value="${esc(x.harga)}" placeholder="Per bulan" aria-label="Total harga satu rumah">
        <button class="x" data-a="tf-del" data-v="${i}" aria-label="Hapus item">${ic('x')}</button>
      </div>
    </div>`).join('')}
    <button class="btn line sm" data-a="tf-add">${ic('plus')} Tambah item</button>
    <p class="tiny mt" id="tf-info">${tfInfo()}</p>
    <div id="err-f" class="err mt-s" hidden></div>
    <button class="btn gold block mt" data-a="sv-tarif">${ic('check')} Simpan</button>`);
}

/* ---------- tata tertib: modal geser satu per satu ---------- */
function vRules(){
  const h = house(), rs = h.rules.filter(r=>r.aktif).sort((a,b)=>a.urutan-b.urutan), n = rs.length;
  const i = Math.min(S.slide, Math.max(0, n-1));
  return `<div class="scrim center" data-a="close-scrim"><div class="modal" role="dialog" aria-modal="true" aria-label="Tata tertib rumah">
    <div class="pat ink"></div>
    <div class="modal-hd"><div class="sp"><span class="eyebrow">Tata tertib</span><b style="display:block;font-size:1.05rem">${esc(h.nama)}</b></div>
      <button class="x" data-a="close" aria-label="Tutup">${ic('x')}</button></div>
    ${n? `<div class="rslides" id="rslides" aria-live="polite">${rs.map((r,k)=>`<section class="rslide ${k===i?'on':''}" aria-roledescription="slide" aria-label="Aturan ${k+1} dari ${n}">
        <div class="rs-num">${ic('star')}<b>${k+1}</b></div><p translate="no">${esc(r.teks)}</p></section>`).join('')}</div>
      <div class="dots">${rs.map((_,k)=>`<button class="${k===i?'on':''}" data-a="sl-dot" data-v="${k}" aria-label="Aturan ${k+1}"></button>`).join('')}</div>
      <div class="row"><button class="btn soft" data-a="sl-prev" id="sl-prev" aria-label="Sebelumnya" ${i?'':'disabled'}>${ic('left')}</button>
        <button class="btn gold sp" data-a="sl-next" id="sl-next">${i>=n-1? ic('check')+' Mengerti' : 'Berikutnya '+ic('right')}</button></div>`
    : `<div class="empty">Belum ada tata tertib.<br><button class="btn gold sm mt-s" data-a="page-from-sheet" data-v="peraturan">${ic('plus')} Tulis aturan</button></div>`}
  </div></div>`;
}
function updateSlide(i){
  const box = document.getElementById('rslides'); if(!box) return;
  const n = box.children.length; i = Math.max(0, Math.min(n-1, i)); S.slide = i;
  [...box.children].forEach((s,k)=>s.classList.toggle('on', k===i));
  document.querySelectorAll('.dots button').forEach((d,k)=>d.classList.toggle('on', k===i));
  const prev = document.getElementById('sl-prev'), next = document.getElementById('sl-next');
  if(prev) prev.disabled = i===0;
  if(next) next.innerHTML = i>=n-1 ? ic('check')+' Mengerti' : 'Berikutnya '+ic('right');
}
function slideTo(i){
  const box = document.getElementById('rslides'); if(!box) return;
  box.scrollTo({left:i*box.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
  updateSlide(i);
}
/* ---------- lapisan sheet ---------- */
let layerKey = '';
function renderLayer(){ renderLayerInti(); cekTur(); LACAK.layar(); }
function renderLayerInti(){
  const L = document.getElementById('layer'), h = house();
  /* akun baru direset pemilik: lembar "Buat password baru" menutup semua lembar lain sampai selesai */
  if(S.wajibGanti && !DEMO && !(S.sheet && S.sheet.name==='wajib-ganti')){ S.sheet = {name:'wajib-ganti'}; S.rulesPopup = false; S.levelUp = null; }
  const key = S.rulesPopup ? 'rules' : S.sheet ? S.sheet.name+'|'+(S.sheet.id||'')+'|'+(S.sheet.name==='checkout'? '' : (S.step||'')) : S.levelUp ? 'levelup|'+S.levelUp.L.i : '';
  const same = key && key===layerKey, oldSheet = L.querySelector('.sheet'), keepTop = same && oldSheet ? oldSheet.scrollTop : 0;
  layerKey = key;
  document.body.classList.toggle('lock', !!key);
  /* tutup: mainkan animasi keluar singkat (200ms) sebelum dibuang */
  if(!key){
    if(!L.innerHTML || L.classList.contains('closing')) return;
    L.classList.remove('noanim'); L.classList.add('closing');
    setTimeout(()=>{ if(!layerKey){ L.innerHTML = ''; } L.classList.remove('closing'); }, 200);
    return;
  }
  L.classList.remove('closing');
  L.classList.toggle('noanim', !!same);
  if(S.rulesPopup && h){
    L.innerHTML = vRules();
    const box = document.getElementById('rslides');
    if(box && S.slide) box.scrollLeft = S.slide * box.clientWidth;
    return;
  }
  if(!S.sheet && S.levelUp){
    L.innerHTML = vLevelUp();
    if(!same){ konfeti(); getar('sukses'); }
    return;
  }
  const {name, id} = S.sheet;
  let html = '';
  if(name==='catat') html = vCatat();
  else if(name==='struk') html = vStruk();
  else if(name==='member') html = vMember();
  else if(name==='tarif') html = vTarif();
  else if(name==='pulihkan' && S.pulih) html = vPulihkan();
  else if(name==='bayar'){
    const m = h.members.find(x=>x.id===id), p = S.period||thisPeriod(), bill = tagihanOf(h,m,p), paid = paidOf(h,id,p), sisa = sisaBulan(h,m,p).n;
    const recs = h.payments.filter(x=>x.memberId===id && x.period===p).sort((a,b)=>(a.tanggal||'').localeCompare(b.tanggal||'') || (a.created||'').localeCompare(b.created||''));
    const milik = getMe()===m.nama, pct = bill? Math.max(0, Math.round((1-sisa/bill)*100)) : 0;
    const saran = [...new Set([Math.round(sisa/2), Math.round(sisa/3)].filter(n=>n>0 && n<sisa))];
    const lunas = !sisa, c = rincian(h, m, p), bln = pLabel(p).split(' ')[0];
    const tg = tunggakanOf(h, m, thisPeriod()), lama = p<thisPeriod(), depan = p>thisPeriod();
    const tungBox = lama || depan? `<div class="tung-box lama">${ic('clock')}<span class="sp">${lama? `Ini tunggakan <b>${pLabel(p)}</b>.` : `Bayar di muka untuk <b>${pLabel(p)}</b>.`} Pembayaran dicatat ke bulan itu.</span>
        <button class="chip" data-a="tung-kini" data-id="${m.id}">Ke ${bln3p(thisPeriod())}</button></div>`
      : tg.total? `<div class="tung-box">${ic('alert')}<span class="sp">Masih ada tunggakan <b>${tungTeks(tg)}</b> EGP</span>
        ${milik? `<button class="chip" data-a="tung-bayar" data-id="${m.id}" data-v="${tg.list[0].p}">Bayar dulu</button>` : ''}</div>` : '';
    html = sheet(milik? 'Iuran '+bln : 'Iuran '+m.nama+' · '+bln, `
      ${tungBox}
      <div class="iu-hero ${lunas?'lunas':paid>0?'cicil':''}">
        <span class="iu-st">${lunas? ic('check')+' Lunas' : paid>0? 'Nyicil' : 'Belum bayar'}</span>
        <div class="iu-big">${nf.format(lunas? paid : sisa)}<small>EGP${lunas? '' : ' lagi'}</small></div>
        <small class="iu-sub">${lunas? `${pLabel(p)} · dibayar ${recs.length} kali` : `Sudah masuk ${nf.format(paid)} dari ${nf.format(bill)}`}</small>
        ${lunas? '' : `<span class="iu-bar" aria-hidden="true"><i style="width:${pct}%"></i></span>`}
      </div>
      ${ALOK_OK? katSheet(h, m, p, milik) : `<p class="tiny">Bayar per kategori belum aktif. Pembayaran dicatat sebagai satu nominal.</p>`}
      ${ALOK_OK? '' : `<details class="iu-rinci"><summary><span>Rincian tagihan</span><b>${nf.format(bill)} EGP</b>${ic('right')}</summary>
        <div class="iu-rows"><div><span>Igar</span><b>${nf.format(c.igar)}</b></div>
          ${c.kamar? `<div><span>Tambahan kamar</span><b>${nf.format(c.kamar)}</b></div>` : ''}
          ${c.items.map(x=>`<div><span>${esc(x.nama)} <small>÷ ${x.n} orang</small></span><b>${nf.format(x.per)}</b></div>`).join('')}
          ${paketLabel(h,m)? `<p class="iu-paket">${esc(paketLabel(h,m))}</p>` : ''}</div></details>`}
      ${sisa && !milik? `<p class="tiny bukan-milik">${ic('lock')} Hanya ${esc(m.nama)} yang bisa mencatat pembayaran iurannya.</p>` : ''}
      ${sisa && milik && !ALOK_OK? `<div class="iu-form">
        <label class="f"><span>Bayar sekarang</span><input id="b-nom" class="in big-in" type="number" inputmode="decimal" min="0" max="${sisa}" value="" placeholder="${nf.format(sisa)}"></label>
        <div class="chips cicil-cepat">${saran.map(n=>`<button class="chip" data-a="cicil-isi" data-v="${n}">${nf.format(n)}</button>`).join('')}<button class="chip" data-a="cicil-isi" data-v="${sisa}">Lunasi ${nf.format(sisa)}</button></div>
        <label class="iu-tgl">${ic('clock')}<span>Tanggal bayar</span><input id="b-tgl" type="date" value="${today()}" max="${today()}"></label>
        <div id="err-f" class="err" hidden></div>
        <button class="btn gold block" data-a="sv-bayar" data-id="${id}">${ic('check')} Simpan pembayaran</button></div>` : ''}
      ${milik? mukaSheet(h, m, p) : ''}
      ${recs.length? `<h3 class="iu-h">Pembayaran</h3><div class="iu-list">${recs.map((x,i)=>`<div class="iu-pay">
        <span class="iu-pi">${ic('coins')}</span>
        <span class="bd">${milik? `<input type="date" class="tgl-ubah" data-a="ubah-tgl-bayar" data-id="${x.id}" value="${esc(x.tanggal||'')}" max="${today()}" aria-label="Ubah tanggal bayar">` : `<b>${dLabel(x.tanggal)}</b>`}
          <small>${recs.length>1? 'Cicilan '+(i+1)+' · ' : ''}dicatat ${esc(x.dicatatOleh||'—')}</small>
          <small class="iu-alok">${x.alokasi? esc(alokTeks(h, x.alokasi)) : 'Tanpa rincian kategori (data lama)'}</small></span>
        <b class="iu-amt">${nf.format(x.nominal)}</b>
        ${milik? `<button class="link batal-bayar" data-a="del-bayar" data-id="${x.id}" aria-label="Batalkan pembayaran ${egp(x.nominal)}">Batalkan</button>` : ''}</div>`).join('')}</div>` : ''}
      ${infaqSection(h, m, p, !!getMe())}`);
  }
  else if(name==='setup') html = vSetup();
  else if(name==='giliran' && S.gform) html = vGiliran();
  else if(name==='keluar'){
    const h0 = house();
    html = sheet(DEMO? 'Tutup rumah contoh?' : 'Keluar dari akun?', `
      <div class="klr-ic" aria-hidden="true">${ic('logout')}</div>
      <p class="klr-t">${DEMO? 'Semua isian di rumah contoh akan hilang dan tidak bisa dikembalikan.'
        : `Kamu akan keluar dari <b>${esc(h0? h0.nama : 'rumah ini')}</b> di HP ini. Untuk masuk lagi perlu username & password rumah.`}</p>
      ${DEMO? '' : '<p class="tiny center">Data rumah tetap aman tersimpan, tidak ada yang terhapus.</p>'}
      <button class="btn red block mt" data-a="keluar">${ic('logout')} ${DEMO? 'Ya, tutup' : 'Ya, keluar'}</button>
      <button class="btn line block mt-s" data-a="close">Batal</button>`);
  }
  else if(name==='anggaran'){
    const p = thisPeriod(), ang = h.tarif.anggaran, pakai = keluar(h, p), sisa = r2(ang - pakai);
    html = sheet('Anggaran bulanan', `
      <p class="muted" style="margin-bottom:14px">Batas belanja rumah dalam sebulan. Cukup satu angka untuk semua pengeluaran.</p>
      <label class="f"><span>Anggaran per bulan (EGP)</span>
        <input id="a-v" class="in big-in" type="number" inputmode="decimal" min="0" value="${ang||''}" placeholder="mis. 5000"></label>
      ${ang? `<div class="bill"><div class="brow"><span>Terpakai ${pLabel(p)}</span><b>${egp(pakai)}</b></div>
        <div class="brow tot"><span>${sisa>=0? 'Sisa anggaran' : 'Lewat anggaran'}</span><b style="color:${sisa>=0?'var(--green)':'var(--red)'}">${egp(Math.abs(sisa))}</b></div></div>` : ''}
      <div id="err-f" class="err mt-s" hidden></div>
      <button class="btn gold block mt" data-a="sv-anggaran">${ic('check')} Simpan anggaran</button>
      ${ang? `<button class="btn line block mt-s" data-a="del-anggaran">Hapus anggaran</button>` : ''}`);
  }
  else if(name==='peraturan'){
    const r = h.rules.find(x=>x.id===id);
    html = sheet('Ubah tata tertib', `
      <label class="f"><span>Isi aturan</span><textarea id="p-teks" class="in">${r?esc(r.teks):''}</textarea></label>
      <label class="check"><input type="checkbox" id="p-aktif" ${!r||r.aktif?'checked':''}> Tampilkan ke penghuni</label>
      <div id="err-f" class="err" hidden></div>
      <button class="btn gold block mt-s" data-a="sv-peraturan" data-id="${id}">Simpan</button>
      <button class="btn red block mt-s" data-a="del-peraturan" data-id="${id}">Hapus</button>`);
  }
  else if(name==='ganti-pass'){
    html = sheet('Ganti password rumah', `
      <label class="f"><span>Password lama</span><input id="p0" class="in" type="password" autocomplete="current-password"></label>
      <label class="f"><span>Password baru</span><input id="p1" class="in" type="password" autocomplete="new-password"></label>
      <label class="f"><span>Ulangi password baru</span><input id="p2" class="in" type="password" autocomplete="new-password"></label>
      <div id="err-f" class="err" hidden></div>
      <button class="btn block" data-a="sv-pass">Ganti password</button>
      <p class="tiny center mt-s">Kabari seluruh penghuni setelah diganti.</p>`);
  }
  else if(name==='tampilan'){
    html = sheet('Tampilan', `
      <p class="tp-h">Musim</p>
      <div class="musim" role="radiogroup" aria-label="Musim">${MUSIM_OPSI.map(([id,nama,sub,ikon])=>`<button class="musim-op ${MUSIM===id?'on':''}" data-a="set-musim" data-v="${id}" role="radio" aria-checked="${MUSIM===id}">
        <span class="musim-sw ${id}" aria-hidden="true"><i></i><i></i>${ic(ikon)}</span><span><b>${nama}</b><small>${sub}</small></span></button>`).join('')}</div>
      <p class="tp-h">Ukuran huruf</p>
      <div class="seg soft huruf" role="radiogroup" aria-label="Ukuran huruf">${HURUF.map(([id,f,nama])=>`<button class="${UKURAN===id?'on':''}" data-a="set-huruf" data-v="${id}" role="radio" aria-checked="${UKURAN===id}" aria-label="${nama}"><span style="font-size:${(f*1.05).toFixed(2)}rem" aria-hidden="true">Aa</span></button>`).join('')}</div>
      <p class="tiny huruf-lbl">${(HURUF.find(x=>x[0]===UKURAN)||HURUF[1])[2]}</p>
      <p class="tp-h">Jenis huruf</p>
      <div role="radiogroup" aria-label="Jenis huruf">${(muatFontJakarta(), FONT_OPSI.map(([id,nama,sub,fam])=>`<button class="lang ${FONT===id?'on':''}" data-a="set-font" data-v="${id}" role="radio" aria-checked="${FONT===id}">
        <span class="sp"><b translate="no" style="font-family:'${fam}',system-ui,sans-serif">${nama}</b><small>${sub}</small></span><span class="ck">${ic('check')}</span></button>`).join(''))}</div>
      <p class="tp-h">Bahasa</p>
      <div role="radiogroup" aria-label="Bahasa">${BAHASA.map(b=>`<button class="lang ${LANG===b.id?'on':''}" data-a="set-bahasa" data-v="${b.id}" role="radio" aria-checked="${LANG===b.id}"
          lang="${{id:'id',en:'en',ms:'ms',th:'th',ar:'ar',arz:'ar-EG'}[b.id]}" dir="${b.id==='ar'||b.id==='arz'?'rtl':'ltr'}">
        <span class="sp"><b translate="no">${b.nama}</b><small>${b.sub}</small></span><span class="ck">${ic('check')}</span></button>`).join('')}</div>`);
  }
  else if(name==='aku'){
    html = sheet('Kamu siapa?', pickMeBody(), '<span class="sp"></span>');
  }
  else if(name==='checkout'){
    const PM_KONFETI = PM_KONFETI_HTML || (PM_KONFETI_HTML = [...Array(18)].map((_,i)=>{
      const warna = ['#FFCC33','#FF9933','#62C790','#FFFBE8','#FCC966','#2E8466'][i%6], bentuk = ['','o','p'][i%3];
      return `<i class="pm-k ${bentuk}" style="--x:${(i*23+7)%96}%;--y:${(i*41)%90}%;--c:${warna};--d:${(3.2+(i*7)%10*.28).toFixed(2)}s;--t:-${((i*13)%40/10).toFixed(1)}s;--g:${(i%2?1:-1)*(10+(i*11)%30)}px;--r:${(i%2?1:-1)*(240+(i*37)%300)}deg" aria-hidden="true"></i>`;
    }).join(''));
    const step = S.step||1; S.coNom = HARGA_PROMO; const nom = HARGA_PROMO;
    const pesanBeli = rumah => ['Assalamu’alaikum 👋','',(ADA_PROMO? 'Saya mau ikut promo peluncuran *Igarin* untuk rumah kami.' : 'Saya mau beli akses *Igarin* untuk rumah kami.'),   // nama rumah diisi nanti di halaman aktivasi
      'Saya sudah transfer '+idr(nom)+' ke rekening BCA '+BAYAR.rekening,'',
      'Ini bukti transfernya, Ust. Terima kasih 🙏'].join('\n');
    S.pesanBeli = pesanBeli;
    const tanyaBeli = `<a class="btn line block mt-s" href="https://wa.me/${BAYAR.wa}" target="_blank" rel="noopener">${ic('wa')} Tanya dulu via WhatsApp</a>`;
    html = sheet('Beli akses rumah', (step===1? '' : `<span class="eyebrow" style="margin-bottom:10px">Langkah ${Math.min(step, 2)} dari 2</span>`) + (step===1? `
      <div class="bl-hd"><span class="bl-pill">${ADA_PROMO? 'Promo peluncuran' : 'Sekali bayar'}</span>
        <h2 class="bl-h">Satu kali bayar.<br><span>Rumahmu lebih tertib.</span></h2></div>
      <div class="bl-harga"><div class="sp"><b>${idr(nom)}</b><span>1 rumah · tanpa langganan</span></div>
        ${ADA_PROMO? `<div class="bl-normal"><small>Harga normal</small><s>${idr(HARGA_NORMAL)}</s></div>` : ''}</div>
      <div class="bl-mini"><span>≈ ${idr(Math.ceil(HARGA_IDR/5/1000)*1000)}/orang</span>${ADA_PROMO? `<span>${ic('clock')} s.d. akhir ${BULAN[+thisPeriod().slice(5)-1]}</span>` : '<span>Tanpa biaya bulanan</span>'}</div>
      ${vStatBeli()}
      <div id="err-f" class="err mt-s" hidden></div>
      <button class="btn gold block mt bl-go" data-a="co-step" data-v="2">Lanjut bayar ${ic('arrow')}</button>
      <p class="bl-foot">${ic('lock')}<span>Kode aktivasi dikirim via WhatsApp</span></p>`
    : step===2? `
      <div class="pm-total"><span class="tiny">Transfer sebesar</span><b>${idr(nom)}</b><button class="btn line sm" data-a="salin-nom">Salin nominal</button></div>
      <div class="bca mt"><span class="bca-logo img"><img src="${LOGO_BAYAR.bca}" alt="BCA"></span>
        <div class="sp"><b translate="no">${esc(BAYAR.rekening).replace(/^(\d{4})(\d{3})(\d{3})$/,'$1 $2 $3')}</b></div>
        <button class="btn line sm" data-a="salin-rek">Salin</button></div>
      <p class="tiny mt-s" style="margin-left:4px">Transfer ke rekening BCA, lalu kirim buktinya lewat WhatsApp.</p>
      <div class="row mt"><button class="btn soft" data-a="co-step" data-v="1" aria-label="Kembali">${ic('left')}</button>
        <button class="btn gold sp" data-a="co-wa">${ic('send')} Kirim bukti transfer</button></div>
      ${tanyaBeli}`
    : `
      <div class="notice">${ic('chat')}<span>Kirim bukti transfer lewat WhatsApp. Kode aktivasi 9 digit dikirim balik maksimal 1–2 jam (jam kerja).</span></div>
      <button class="btn gold block" data-a="co-wa">Kirim bukti via WhatsApp</button>
      ${tanyaBeli}`), step===1? '<span class="sp"></span>' : '').replace('class="sheet"', 'class="sheet beli"');
  }
  else if(name==='own-sale'){
    const st = ownStok(S.owner), fm = S.ownForm || (S.ownForm = {nama:'', kontak:'', geser:0, bayar:'gratis', nom:String(HARGA_IDR)});
    const kode = st.siap.length ? st.siap[fm.geser % st.siap.length].kode : '';
    html = sheet('Buka akun baru untuk client', `
      <label class="f"><span>Nama rumah / client</span><input id="o-nama" class="in" value="${esc(fm.nama)}" autocomplete="off" enterkeyhint="next"></label>
      <label class="f"><span>Kontak WhatsApp</span><input id="o-kontak" class="in" value="${esc(fm.kontak)}" inputmode="tel" placeholder="+62… atau +20…" autocomplete="off" enterkeyhint="done"></label>
      <div class="f"><span>Kode aktivasi</span>
        ${kode? `<div class="own-code"><div class="sp"><b translate="no">${fmtKode(kode)}</b><small>Otomatis · belum pernah dikirim · ${st.siap.length} siap kirim</small></div>
          <button class="btn line sm" data-a="own-geser" aria-label="Pakai kode lain">${ic('refresh')}</button></div>`
        : `<div class="notice red">${ic('alert')}<span class="sp">Stok kode siap kirim habis. Tambah stok dulu di panel.</span></div>`}
      </div>
      <div class="f"><span>Pembayaran</span>
        <div class="seg soft" role="radiogroup" aria-label="Pembayaran">
          <button class="${fm.bayar==='gratis'?'on':''}" data-a="own-bayar" data-v="gratis" role="radio" aria-checked="${fm.bayar==='gratis'}">Gratis · masa percobaan</button>
          <button class="${fm.bayar==='bayar'?'on':''}" data-a="own-bayar" data-v="bayar" role="radio" aria-checked="${fm.bayar==='bayar'}">Berbayar</button>
        </div>
        ${fm.bayar==='bayar'? `<label class="own-nom mt-s"><span>Rp</span><input id="o-nom" class="in" inputmode="numeric" value="${esc(fm.nom)}"></label>`
          : `<p class="tiny mt-s" style="margin-left:4px">Tercatat Rp 0, tidak menambah pendapatan.</p>`}
      </div>
      <div id="err-f" class="err" hidden></div>
      <button class="btn block" data-a="sv-sale" ${kode?'':'disabled'}>${ic('check')} Buka akun & siapkan kode</button>`)
      .replace('class="sheet"', 'class="sheet atas"');   // menempel di atas: keyboard HP tidak menutupi nama & kontak
  }
  else if(name==='kalender'){ html = vKalender(); }
  else if(name==='bawa-demo' && S.pulihDemo) html = vBawaDemo();
  else if(name==='pasang') html = vPasang();
  else if(name==='lihat') html = vLihat();
  else if(name==='demo-pilih') html = vDemoPilih();
  else if(name==='keluar') html = vKeluar();
  else if(name==='saran'){
    const jenis = S.saranJenis || 'Saran', tanya = jenis==='Pertanyaan';
    html = sheet(tanya? 'Tanya dulu' : 'Saran & kritik', `
      <p class="muted" style="margin:0 2px 14px">${tanya? 'Tanya apa saja sebelum beli: cara pakai, cara bayar, atau fiturnya. Kami jawab langsung.' : 'Masukanmu langsung dibaca tim Igarin. Kritik jujur justru paling membantu.'}</p>
      <div class="chips saran-jenis" role="radiogroup" aria-label="Jenis masukan" style="margin:0 0 12px;padding:2px 0 4px">
        ${[['Pertanyaan','saran'],['Saran','star'],['Kritik','chat'],['Ada error','alert'],['Lainnya','note']].map(([j,i])=>`<button class="chip ${jenis===j?'on':''}" data-a="saran-jenis" data-v="${j}" role="radio" aria-checked="${jenis===j}">${ic(i)} ${j}</button>`).join('')}
      </div>
      <label class="f"><span>${tanya? 'Tulis pertanyaanmu' : 'Tulis masukanmu'}</span><textarea id="saran-isi" class="in" rows="5" placeholder="${tanya? 'Contoh: datanya aman nggak? Kalau ganti HP gimana?' : 'Contoh: tombol iuran susah dicari, atau angka laporan tidak cocok…'}">${esc(S.saranIsi||'')}</textarea></label>
      <div id="err-f" class="err" hidden></div>
      <p class="tiny" style="margin:0 4px 8px">Kirim lewat</p>
      <div class="kirim-via">
        <button class="btn" data-a="saran-kirim" data-v="wa">${ic('send')} WhatsApp</button>
        <button class="btn line" data-a="saran-kirim" data-v="ig">${ic('insta')} Instagram</button>
      </div>`);
  }
  else if(name==='own-sent'){
    const x = S.ownSent || {};
    html = sheet('Akun siap', `
      <div class="own-done"><span class="ti">${ic('check')}</span>
        <p class="muted">Kirim kode ini ke <b>${esc(x.nama)}</b>. Statusnya berubah jadi <b>Aktif</b> setelah dia memasukkannya di aplikasi.</p>
        <b class="own-big" translate="no">${fmtKode(x.kode)}</b></div>
      <a class="btn gold block" href="${ownWa(x.nama, x.kontak, x.kode)}" target="_blank" rel="noopener" data-a="own-wa" data-v="${esc(x.kode)}">${ic('send')} Kirim lewat WhatsApp</a>
      <p class="tiny center mt-s">${ownNomor(x.kontak)? `Ke <b translate="no">+${ownNomor(x.kontak)}</b>` : 'Pilih kontaknya di WhatsApp'} · Kode ikut tersalin otomatis saat WhatsApp dibuka.</p>
      <button class="btn line block mt-s" data-a="own-salin">${ic('doc')} Salin kode</button>`);
  }
  /* reset password rumah oleh pemilik: tanya dulu → tampilkan password sementara sekali */
  else if(name==='own-reset'){
    const x = S.ownReset || {}, r = x.hasil;
    html = !r ? sheet('Reset password rumah', `
      <p class="muted">Reset password rumah <b>${esc(x.rumah||'—')}</b>${x.nama? ' (client '+esc(x.nama)+')' : ''}? Password lama langsung tidak berlaku. Penghuni dapat password sementara dan wajib membuat yang baru saat login pertama.</p>
      <div id="err-f" class="err" hidden></div>
      <button class="btn gold block" data-a="own-reset-ya">Ya, reset sekarang</button>
      <button class="btn line block mt-s" data-a="close">Batal</button>`)
    : sheet('Password sementara', `
      <div class="own-done"><span class="ti">${ic('check')}</span>
        <p class="muted">Kirim ke <b>${esc(x.nama||r.rumah)}</b>. Username rumah: <b translate="no">${esc(r.username)}</b>. Password ini hanya tampil sekarang.</p>
        <b class="own-big" translate="no">${esc(r.sandi)}</b></div>
      <a class="btn gold block" href="${ownWaReset(x.nama, x.kontak, r.username, r.sandi)}" target="_blank" rel="noopener" data-a="own-reset-wa">${ic('send')} Kirim lewat WhatsApp</a>
      <p class="tiny center mt-s">Password ikut tersalin otomatis saat WhatsApp dibuka.</p>
      <button class="btn line block mt-s" data-a="own-reset-salin">${ic('doc')} Salin password</button>`);
  }
  /* wajib ganti password sementara: tidak bisa ditutup, hanya penghuni pertama yang login */
  else if(name==='wajib-ganti'){
    html = `<div class="scrim"><div class="sheet" role="alertdialog" aria-modal="true" aria-label="Buat password baru">
      <div class="grab"></div>
      <div class="sh-hd"><h2>Buat password baru</h2></div>
      <p class="muted">Password rumah ini baru direset pemilik Igarin. Buat password baru sekarang, lalu kabari penghuni lain.</p>
      <label class="f"><span>Password baru</span><input id="p1" class="in" type="password" autocomplete="new-password"></label>
      <label class="f"><span>Ulangi password baru</span><input id="p2" class="in" type="password" autocomplete="new-password"></label>
      <div id="err-f" class="err" hidden></div>
      <button class="btn block" data-a="sv-wajib">Simpan password baru</button>
      <button class="btn line block mt-s" data-a="keluar">Keluar</button></div></div>`;
  }
  const statBaru = name==='checkout' && (S.step||1)===1 && !L.querySelector('[data-stat-beli]');
  L.innerHTML = html;
  if(statBaru) muatStatBeli();
  if(S.sheet && S.sheet.name==='member') avpMount();
  const sh = L.querySelector('.sheet'); if(sh && keepTop) sh.scrollTop = keepTop;
  if(name==='catat'){
    const picker = L.querySelector('.kpick:not(.semua)'), pilih = picker?.querySelector('.kp.on');
    if(pilih){
      const batas = picker.getBoundingClientRect(), posisi = pilih.getBoundingClientRect();
      if(posisi.left<batas.left || posisi.right>batas.right) picker.scrollLeft += posisi.left-batas.left-(batas.width-posisi.width)/2;
    }
    if(S.form.sibuk) statusCatat(true);
  }
}

