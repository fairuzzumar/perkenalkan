/* Igarin · rumah.js — Panduan & tur, profil & iuran, tab Rumah, laporan PDF
   (dipecah dari index.html; isi kode tidak diubah. Urutan muat di index.html PENTING.) */
/* =====================================================================
   PANDUAN: alur pakai + tur sorotan (muncul sekali per HP, bisa dibuka lagi dari Rumah)
   ===================================================================== */
const TUR_KEY = 'igarin:tur-v3';   // v3: tombol kuning = pengeluaran, Cicil, cek kebersihan; tampil sekali lagi
const ALUR = [
  ['Pilih namamu','Satu akun dipakai bersama. Tiap HP pilih nama penghuninya, supaya catatan tercatat atas nama yang benar.'],
  ['Atur penghuni & tarif','Isi anggota rumah, igar, dan perlengkapan yang dipakai bersama.'],
  ['Tandai iuran masuk','Centang lingkaran di barismu untuk mencatat pelunasan. Ketuk Bayar untuk memilih kategori atau mencicil.'],
  ['Catat pengeluaran','Setiap belanja rumah dicatat lewat tombol kuning. Saldo kas berkurang.'],
  ['Kirim laporan ke grup','Siapa pun bisa kirim laporan PDF ke grup WhatsApp rumah tiap pekan atau bulan. Semua perubahan tercatat dengan nama & waktu di Riwayat input.']
];
/* ada(): langkah opsional, dilewati (dan tidak dihitung) kalau elemennya memang tidak akan muncul */
const adaIuranKu = () => {
  const h = house(), p = thisPeriod(), me = getMe();
  return aktifDi(h,p).some(m=>m.nama===me && tagihanOf(h,m,p)>0);
};
const TUR = [
  {tab:'beranda', el:'.b2-kas', alt:'.hero-saldo', judul:'Kas rumah', isi:'Uang rumah yang ada sekarang: sisa bulan lalu, ditambah uang masuk, dikurangi pengeluaran.'},
  {tab:'beranda', el:'.nav .fab', judul:'Catat pengeluaran', isi:'Tombol kuning ini khusus uang keluar: beras, gas, listrik. Uang masuk dicatat per orang di tab Iuran.'},
  {tab:'beranda', el:'.bersih-card', judul:'Cek kebersihan', isi:'Muncul kalau rumah belum punya piket atau belum belanja kebersihan. Bisa langsung pesan Nuqtos dari sini.', ada:()=>!!bersihCard(house())},
  {tab:'beranda', el:'.kas-sum.prev', judul:'Catatan kas', isi:'Masuk, keluar, dan sisa bulan lalu. Ketuk untuk melihat semua catatan, cari, atau saring per kategori.'},
  {tab:'iuran', el:'.nav [data-v="iuran"]', judul:'Iuran', isi:'Status bayar semua penghuni bulan ini. Uang masuk dicatat di sini, per orang.'},
  {tab:'iuran', el:'.occ-row .occ-who', judul:'Ketuk namamu', isi:'Buka profilmu untuk pilih avatar, atur tugas, dan perlengkapan yang kamu ikut. Profil orang lain hanya bisa dilihat.', alt:'.nav [data-v="beranda"]'},
  {tab:'iuran', el:'.occ-row .cek', judul:'Centang kalau sudah bayar', isi:'Ketuk lingkaran di barismu kalau sudah bayar penuh. Lingkaran oren = masih nyicil. Salah centang? Ketuk lagi untuk membatalkan.', ada:adaIuranKu},
  {tab:'iuran', el:'.occ-row .cicil-btn', judul:'Cicil atau per kategori', isi:'Bayar sebagian dulu, atau per kategori (mis. WiFi dulu). Sisanya tetap tercatat sampai lunas.', ada:adaIuranKu},
  {tab:'iuran', el:'.atur-iuran', judul:'Atur rumah', isi:'Ubah sewa, tagihan lain, dan tambahan kamar. Iuran tiap orang dihitung otomatis.'},
  {tab:'tugas', el:'.nav [data-v="tugas"]', judul:'Tugas & piket', isi:'Bagi piket di sini: tugas tetap untuk satu orang, atau tugas bergilir di hari atau tanggal pilihan.'},
  {tab:'rumah', el:'.nav [data-v="rumah"]', judul:'Pengaturan', isi:'Anggota, tata tertib, laporan PDF untuk grup, riwayat input, cadangan data, dan mitra kebersihan Nuqtos. Panduan ini bisa dibuka lagi dari sini.'}
];
let TURX = TUR;   // langkah yang dipakai tur yang sedang jalan (TUR tanpa langkah opsional yang tidak ada)
let TOUR = null;   // {i}; i = -1 untuk layar alur
const sudahTur = () => { if(DEMO) return !!S.demoTur; try{ return !!sessionStore.getItem(TUR_KEY) || !!awalMilikku(house()); }catch(e){ return true; } };
function cekTur(){
  if(!DEMO) return;
  if(TOUR || sudahTur() || S.route!=='app' || S.page || S.tab!=='beranda' || S.sheet || S.rulesPopup || S.levelUp || !house()) return;
  clearTimeout(cekTur.t);
  cekTur.t = setTimeout(()=>{ if(DEMO && !TOUR && !sudahTur() && S.route==='app' && !S.page && S.tab==='beranda' && !S.sheet && !S.rulesPopup && !S.levelUp) mulaiTur(); }, 700);
}
function mulaiTur(){ S.sheet = null; S.rulesPopup = false; renderLayerInti(); TURX = TUR.filter(st=>{ try{ return !st.ada || st.ada(); }catch(e){ return true; } }); TOUR = {i:0}; paintTur(); }   // langsung ke langkah pertama, tanpa layar ringkasan alur
function selesaiTur(){
  if(DEMO) S.demoTur = true; else try{ sessionStore.setItem(TUR_KEY, '1'); }catch(e){}
  TOUR = null; const el = document.getElementById('tour'); if(el) el.remove();
  document.removeEventListener('keydown', turKey);
  if(S.tab!=='beranda' || S.page) openTab('beranda');
}
function turKey(ev){
  if(!TOUR) return;
  if(ev.key==='Escape') selesaiTur();
  else if(ev.key==='ArrowRight'){ ev.preventDefault(); langkahTur(1); }
  else if(ev.key==='ArrowLeft'){ ev.preventDefault(); langkahTur(-1); }
}
function langkahTur(d){
  if(!TOUR) return;
  const i = TOUR.i + d;
  if(i >= TURX.length) return selesaiTur();
  TOUR.i = Math.max(0, i); paintTur();
}
function paintTur(){
  let el = document.getElementById('tour');
  if(!el){
    el = document.createElement('div'); el.id = 'tour'; document.body.appendChild(el);
    el.addEventListener('click', ev=>{
      const b = ev.target.closest('[data-t]'); if(!b) return;
      const t = b.dataset.t;
      if(t==='lewat' || t==='selesai') selesaiTur(); else langkahTur(t==='maju'? 1 : -1);
    });
    document.addEventListener('keydown', turKey);
  }
  if(TOUR.i < 0){
    el.className = 'tour intro';
    el.innerHTML = `<div class="tour-card" role="dialog" aria-modal="true" aria-labelledby="tour-j">
      <span class="eyebrow">Selamat datang</span>
      <h2 id="tour-j">Begini cara pakai Igarin</h2>
      ${DEMO? `<div class="demo-note in-tur">${ic('alert')}<span class="sp"><b>Ini rumah percobaan</b>Silakan isi dan coba semua fitur. Data <b>tidak disimpan ke cloud</b> dan hilang saat rumah contoh ditutup. Supaya tersimpan, beli akses rumah.</span></div>` : ''}
      <ol class="alur">${ALUR.map(([j,x],k)=>`<li><span class="no">${k+1}</span><div><b>${j}</b><small>${x}</small></div></li>`).join('')}</ol>
      <div class="tour-act"><button class="btn line sm" data-t="lewat">Lewati</button><button class="btn sm" data-t="maju">Mulai tur</button></div>
    </div>`;
    el.querySelector('[data-t="maju"]').focus({preventScroll:true});
    return;
  }
  const st = TURX[TOUR.i];
  const isiAkhir = DEMO && TOUR.i === TURX.length-1 ? ' <b>Ingat: di rumah contoh data tidak disimpan ke cloud. Beli akses rumah supaya datamu tersimpan.</b>' : '';
  if(S.page || S.tab!==st.tab){
    S.tab = st.tab; S.page = null; S.period = null; S.fk = ''; S.q = ''; render();
    el.className = 'tour tunggu'; el.innerHTML = '';
    clearTimeout(paintTur.t); paintTur.t = setTimeout(()=>{ if(TOUR) paintTur(); }, reduceMotion? 60 : 420);   // tunggu animasi masuk halaman selesai
    return;
  }
  const target = document.querySelector(st.el) || (st.alt && document.querySelector(st.alt));
  if(!target) return langkahTur(1);
  if(!target.closest('.nav')){
    const rr = target.getBoundingClientRect();
    window.scrollTo({top: Math.max(0, scrollY + rr.top - innerHeight*0.3), behavior:'auto'});
  }
  const r = target.getBoundingClientRect(), pad = 8, vh = innerHeight;
  const atas = r.top > vh * 0.5;
  const akhir = TOUR.i === TURX.length-1;
  el.className = 'tour';
  el.innerHTML = `<div class="tour-spot" style="left:${r.left-pad}px;top:${r.top-pad}px;width:${r.width+pad*2}px;height:${r.height+pad*2}px"></div>
    <div class="tour-tip" role="dialog" aria-modal="true" aria-labelledby="tour-j" style="${atas? `bottom:${vh - r.top + pad + 12}px` : `top:${r.bottom + pad + 12}px`}">
      <div class="row"><b id="tour-j" class="sp">${st.judul}</b><span class="tiny">${TOUR.i+1}/${TURX.length}</span></div>
      <p>${st.isi}${isiAkhir}</p>
      <div class="tour-act">
        <button class="link" data-t="lewat">Lewati</button><span class="sp"></span>
        ${TOUR.i>0? `<button class="btn line sm" data-t="mundur" aria-label="Sebelumnya">${ic('left')}</button>` : ''}
        <button class="btn sm" data-t="${akhir?'selesai':'maju'}">${akhir? 'Selesai' : 'Lanjut'}</button>
      </div>
    </div>`;
  el.querySelector(`[data-t="${akhir?'selesai':'maju'}"]`).focus({preventScroll:true});
}
addEventListener('resize', ()=>{ if(TOUR && TOUR.i>=0) paintTur(); });

/* =====================================================================
   PROFIL & IURAN
   ===================================================================== */
function vIuran(){
  const h = house(), p = S.period||thisPeriod(), ms = aktifDi(h, p);
  const aku = ms.find(m=>m.nama===getMe());
  const urutan = aku? [aku,...ms.filter(m=>m!==aku)] : ms;
  const ditagih = ms.filter(m=>tagihanOf(h,m,p)>0 || paidOf(h,m.id,p)>0);
  const sudah = ditagih.filter(m=>statusOf(h,m,p)==='lunas').length;
  const cicil = ditagih.filter(m=>statusOf(h,m,p)==='kurang').length;
  const keluarList = h.members.filter(m=>m.status==='keluar');
  const perluAtur = h.hasProfil && !h.tarif.siap, got = terkumpul(h, p), infP = infaqOrang(p);
  return `<header class="tbar"><h1 class="kiri">Iuran</h1>
      <button class="btn soft sm atur-iuran" data-a="sheet" data-v="tarif">${ic('sliders')} Atur rumah</button></header>
    ${saldoCard(h)}
    <div class="mt">${pnav(p, MAJU_BULAN)}</div>
    <p class="iu-periode">${p===thisPeriod()? 'Bulan ini' : p<thisPeriod()? 'Bulan sebelumnya' : 'Bayar di muka'}</p>
    <div class="iu-sum">${ditagih.length? `<span class="iu-bar" aria-hidden="true"><i style="width:${Math.round(sudah/ditagih.length*100)}%"></i></span>
    <p class="bayar-info">${sudah} dari ${ditagih.length} orang sudah bayar${cicil? ` · <span>${cicil} nyicil</span>` : ''}</p>`
    : `<b>${perluAtur? 'Iuran belum diatur' : 'Tidak ada tagihan bulan ini'}</b>`}
    <p class="tiny iu-got">Iuran ${pLabel(p)} terkumpul: <b>+${egp(got)}</b>${infP? ` · infaq <b>+${egp(infP)}</b>` : ''}</p></div>
    ${!h.hasProfil? noticeMigrasi() : ''}
    ${perluAtur? `<div class="notice mt">${ic('coins')}<span class="sp">Atur iuran igar dan daftar perlengkapan rumah dulu supaya iuran terhitung otomatis.</span><button class="btn gold sm" data-a="sheet" data-v="tarif">Atur</button></div>` : ''}

    ${ms.length? `<div class="bez mt"><div class="room">
      <div class="occ">${urutan.map(m=>occRow(h, m, p)).join('')}</div></div></div>`
      : `<div class="card empty mt">Belum ada penghuni.<button class="btn gold sm mt-s" data-a="page" data-v="setting">${ic('plus')} Tambah penghuni</button></div>`}

    ${p===thisPeriod()? tunggakanCard(h, p) : ''}
    ${ALOK_OK && h.tarif.siap && ms.some(m=>tagihanOf(h,m,p)>0)? `<div class="sec"><h2>Per kategori ${pLabel(p)}</h2></div>${katRumahCard(h, p)}` : ''}
    ${h.tarif.siap && ms.length? `<div class="sec"><h2>Rincian iuran</h2><button class="link" data-a="sheet" data-v="tarif">Atur ${ic('right')}</button></div>${ringkasanIuran(h, ms)}` : ''}

    ${keluarList.length? `<div class="sec"><h2>Sudah keluar</h2><span class="tiny">${keluarList.length} orang</span></div>
    <div class="card list">${keluarList.map(m=>`<button class="tx" data-a="sheet" data-v="member" data-id="${m.id}">${avatar(m)}
      <span class="bd"><b>${esc(m.nama)}</b><small>keluar ${dLabel(m.tglKeluar)}</small></span>${ic('right')}</button>`).join('')}</div>` : ''}`;
}
/* satu baris penghuni: tombol geser "sudah bayar" langsung menambah/mengurangi sisa saldo */
function occRow(h, m, p){
  const bill = tagihanOf(h, m, p), paid = paidOf(h, m.id, p), st = statusOf(h, m, p), on = st==='lunas', milik = getMe()===m.nama;
  const sisa = sisaBulan(h,m,p).n;
  const kosong = !bill && !paid, inf = infaqOrang(p, m.id);
  const status = kosong? (h.tarif.siap? 'Tidak ada tagihan' : 'Iuran belum diatur')
    : on? `Sudah bayar ${nf.format(paid)}${paid > bill + 0.005 ? ` · lebih ${nf.format(r2(paid-bill))}` : ''}`
    : st==='kurang'? `Nyicil ${nf.format(paid)} · kurang ${nf.format(sisa)}` : `Belum bayar ${nf.format(bill)}`;
  const ket = status + (inf? ` · infaq ${nf.format(inf)}` : '');
  const tglB = paid>0? tglBayarOf(h, m.id, p) : '';
  const tg = p===thisPeriod()? tunggakanOf(h, m, p) : {total:0, list:[]};
  const kr = ALOK_OK && st==='kurang'? katRinci(h, m, p) : null;
  const katMini = kr? `<span class="kat-mini">${kr.cats.map(c=>`<i class="km-${KAT_ST_CLS[c.st]}" title="${esc(c.nama)}: ${KAT_ST_LABEL[c.st]}">${esc(c.nama.replace(' (sewa)',''))}</i>`).join('')}</span>` : '';
  const bar = st==='kurang' && bill? katMini + `<span class="cicil-bar" aria-hidden="true"><i style="width:${Math.max(0, Math.round((1-sisa/bill)*100))}%"></i></span>` : '';
  return `<div class="occ-row">
    <button class="occ-who" data-a="sheet" data-v="member" data-id="${m.id}">${avatarKu(m)}
      <span class="bd"><b>${esc(m.nama)}${m.status==='cuti'?' · cuti':''} ${paketLabel(h, m)? `<span class="kmr">· ${esc(paketLabel(h, m))}</span>` : ''}${rincian(h, m, p).kamar? ` <span class="tk-tag">+kamar ${nf.format(rincian(h, m, p).kamar)}</span>` : ''}</b><small class="${on?'ok':st==='kurang'?'part':'no'}">${ket}</small>${tglB? `<small class="occ-tgl">${on? 'Dibayar' : 'Cicilan'} ${tglB}</small>` : ''}${tg.total? `<small class="occ-tung">Tunggakan ${tungTeks(tg)}</small>` : ''}${bar}<span class="occ-atur">${!milik? 'Lihat profil' : (m.profil&&m.profil.tugas||[]).length? `${m.profil.tugas.length} tugas` : 'Atur tugas & iuran'}</span></span><span class="occ-go" aria-hidden="true">${ic('right')}</span></button>
    <div class="swc" ${kosong?'hidden':''}>${cekIuran(m, on, st, bill, paid, milik, p)}
      ${milik && !on? `<button class="sw-lbl lunasi" data-a="bayar-toggle" data-id="${m.id}">Lunasi</button>` :
        `<span class="sw-lbl ${on?'ok':st==='kurang'?'part':''}">${on?'Lunas':st==='kurang'?'Sisa '+nf.format(sisa):'Belum'}</span>`}
      ${bill || paid? `<button class="cicil-btn ${!on && milik? 'ajak' : ''}" data-a="sheet" data-v="bayar" data-id="${m.id}" aria-label="${on || !milik? 'Rincian iuran' : 'Bayar atau cicil iuran'} · ${esc(m.nama)}">${on || !milik? 'Rincian' : 'Bayar / cicil'}</button>` : ''}</div>
  </div>`;
}
/* checkbox bulat iuran: kosong = belum, lingkaran oren terisi sebagian = nyicil (sesuai persen), hijau + centang = lunas.
   Ketuk = lunasi semua sisa; ketuk lagi saat lunas = batalkan pembayaran terakhir */
let cekPop = null;   // id penghuni yang baru dicentang -> animasi centang sekali saja
function cekIuran(m, on, st, bill, paid, milik, p){
  const R = 15, K = 2 * Math.PI * R, pct = on? 1 : bill? Math.min(1, paid / bill) : 0, pop = cekPop===m.id;
  return `<button class="cek ${on?'on':st==='kurang'?'part':''}${pop?' pop':''}" role="checkbox" aria-checked="${on? 'true' : st==='kurang'? 'mixed' : 'false'}"
      data-a="bayar-toggle" data-id="${m.id}" aria-label="${esc(m.nama)} lunas ${pLabel(p)}" ${!bill || !milik?'disabled':''}${!milik? ' data-bukan="1"' : ''}>
    <svg viewBox="0 0 36 36" aria-hidden="true"><circle class="cek-bg" cx="18" cy="18" r="${R}"/>
      <circle class="cek-isi" cx="18" cy="18" r="${R}" stroke-dasharray="${(pct*K).toFixed(1)} ${K.toFixed(1)}" transform="rotate(-90 18 18)"/>
      <path class="cek-v" d="M11.5 18.5l4.2 4.2 8.8-9"/></svg></button>`;
}
/* tabel: Nama | Igar | Perlengkapan | Total | Catatan paket */
function ringkasanIuran(h, ms){
  const p = S.period || thisPeriod(), rows = ms.map(m=>{ const c = rincian(h, m, p); return {m, igar:r2(c.igar+c.kamar), kamar:c.kamar, perl:c.perl, total:c.total}; });
  const tot = rows.reduce((a,r)=>({igar:a.igar+r.igar, perl:a.perl+r.perl, total:a.total+r.total}), {igar:0, perl:0, total:0});
  return `<div class="card scroll-x"><table>
    <thead><tr><th>Nama</th><th class="n">Igar</th><th class="n">Perlengkapan</th><th class="n">Total</th><th>Catatan</th></tr></thead>
    <tbody>${rows.map(r=>`<tr><td>${esc(r.m.nama)}</td><td class="n">${nf.format(r.igar)}</td><td class="n">${nf.format(r.perl)}</td>
      <td class="n"><b>${nf.format(r.total)}</b></td><td class="tiny">${esc([paketLabel(h, r.m), r.kamar? '+ kamar '+nf.format(r.kamar) : ''].filter(Boolean).join(' · ')||'—')}</td></tr>`).join('')}
      <tr class="tot"><td>Semua</td><td class="n">${nf.format(r2(tot.igar))}</td><td class="n">${nf.format(r2(tot.perl))}</td><td class="n">${nf.format(r2(tot.total))}</td><td></td></tr>
    </tbody></table>
    <p class="tiny mt-s">Total rumah per bulan: igar ${nf.format(h.tarif.igar)}${h.tarif.perlengkapan.length? ' · '+h.tarif.perlengkapan.map(x=>`${esc(x.nama)} ${nf.format(x.harga)}`).join(' · ') : ''}. Dibagi rata ke anggota yang ikut.</p></div>`;
}

/* =====================================================================
   RUMAH + halaman turunan
   ===================================================================== */
function vRumah(){
  const h = house(), ms = aktif(h);
  const grup = [
    ['Sering dipakai', [
      ['page','laporan','Laporan bulanan','Kas & iuran · kirim PDF ke grup WhatsApp','doc'],
      ['sheet','anggaran','Anggaran bulanan', h.tarif.anggaran? egp(h.tarif.anggaran)+' per bulan' : 'Belum diatur','target'],
      ['page','setting','Anggota & akun','Tambah anggota, nama rumah, password','user']]],
    ['Rumah & penghuni', [
      ['sheet','tarif',h.tarif.siap? 'Atur rumah' : 'Atur rumah <span class="tag tag-awal">Setup awal</span>', h.tarif.siap? 'Sewa '+egp(h.tarif.igar)+' · '+h.tarif.perlengkapan.length+' tagihan lain' : 'Belum diatur: isi sewa & tagihan','sliders'],
      ['page','kategori','Kategori & perlengkapan','Bisa diubah semua penghuni','tag'],
      ['page','peraturan','Tata tertib',`${h.rules.filter(r=>r.aktif).length} aturan aktif`,'book'],
      ['page','poin','Poin & peringkat', (()=>{ const u = peringkat(h); return u.length && u[0].bulan? `${u[0].m.nama} memimpin bulan ini` : 'Level, lencana & misi rumah'; })(),'trophy']]],
    ['Pengaturan lanjutan', [
      ['page','log','Riwayat input',`${h.log.length} aktivitas`,'clock'],
      ['page','cadangan','Cadangan & pulihkan', (()=>{ const d = hariSejakUnduh(h); return d===null? 'Belum pernah diunduh ke HP' : d===0? 'Diunduh hari ini' : `Terakhir diunduh ${d} hari lalu`; })(),'shield']]],
    ['Aplikasi', [
      ...(PWA_TERPASANG? [] : [['sheet','pasang','Pasang Igarin ke HP','Buka seperti aplikasi, dari layar utama','download']]),
      ['sheet','tampilan','Tampilan', (MUSIM==='dingin'? 'Musim dingin' : 'Musim panas')+' · '+(HURUF.find(x=>x[0]===UKURAN)||HURUF[1])[2]+' · '+BAHASA.find(b=>b.id===LANG).nama,'globe'],
      ['tur','','Panduan aplikasi','Alur pakai Igarin & tur singkat','compass']]]
  ];
  const hs = hariSejakUnduh(h), perluCadangan = (hs===null || hs>14) && (h.expenses.length + h.payments.length) >= 5;
  return `<header class="tbar"><h1 class="kiri">Pengaturan</h1></header>
    <section class="hero hero-set">
      <div class="pat" data-px="0.1"></div>
      <div class="hin"><div class="row"><span class="mark" style="background:rgba(255,255,255,.1)">${LOGO}</span>
        <div class="sp"><b style="font-size:1.2rem">${esc(h.nama)}</b><div class="lbl">@${esc(h.auth.username)}${DEMO?' · rumah contoh':''}</div></div></div></div>
      <div class="strip"><div class="sp"><small>Penghuni aktif</small><b>${ms.length} orang</b></div>
        <div style="text-align:right"><small>Sisa saldo kas</small><b>${egp(r2(saldo(h)))}</b></div></div>
    </section>
    ${perluCadangan? `<div class="notice mt">${ic('shield')}<span class="sp">${hs===null? 'Data rumah belum pernah dicadangkan ke HP.' : `Cadangan terakhir ${hs} hari lalu.`} Simpan salinannya supaya aman.</span>
      <button class="btn gold sm" data-a="cad-unduh">Unduh</button></div>` : ''}
    ${grup.map(([judul, menu])=>`<p class="menu-h">${judul}</p><div class="card menu">${menu.map(([a,v,t,s,i])=>`<button class="mrow${v==='tarif'? ' utama' : ''}" data-a="${a}" data-v="${v}">
      <span class="mi">${ic(i)}</span><span class="sp"><b>${t}</b><small>${esc(s)}</small></span>${ic('right')}</button>`).join('')}</div>`).join('')}
    <div class="card menu nq-menu mt"><button class="mrow" data-a="page" data-v="nuqtos">
      <span class="mi"><img src="${NQ_IMG.maskot}" alt=""></span><span class="sp"><b>Nuqtos Deep Cleaning</b><small><span class="tag">Mitra</span> Bersih-bersih rumah, bisa patungan</small></span>${ic('right')}</button></div>
    <div class="card menu mt"><button class="mrow" data-a="sheet" data-v="saran">
      <span class="mi">${ic('saran')}</span><span class="sp"><b>Saran & kritik</b><small>Ada yang ribet, error, atau kurang? Ceritakan</small></span>${ic('right')}</button>
      <a class="mrow ig-row" href="${IG_URL}" target="_blank" rel="noopener">
      <span class="mi">${ic('insta')}</span><span class="sp"><b>Instagram</b><small translate="no">@igarin.app</small></span>${ic('up')}</a></div>
    <button class="btn line block mt" data-a="keluar-tanya">${ic('logout')} ${DEMO?'Tutup rumah contoh':'Keluar akun'}</button>
    <p class="tiny center mt">Igarin ${APP_VERSION}</p>`;
}
/* ringkasan bulan: Masuk | Keluar | Sisa bulan lalu (kas yang dibawa ke bulan ini).
   Kas rumah = sisa bulan lalu + masuk − keluar.
   Di halaman catatan: ketuk Masuk/Keluar = saring daftar (ketuk lagi = semua).
   Di Beranda (prev): ketuk = buka halaman catatan dengan saringan itu. */
function kasSum(p, got, nIn, tot, nOut, prev){
  const bawa = saldoAwalBulan(house(), p), f = prev? '' : S.fk;
  const aksi = k => prev? `data-a="kas-buka" data-v="${k}"` : `data-a="fk" data-v="${f===k? '' : k}" aria-pressed="${f===k}"`;
  return `<div class="kas-sum ${prev?'prev':''}" role="group" aria-label="Ringkasan ${pLabel(p)}">
    <button class="ks in ${f==='__iuran'?'on':''}" ${aksi('__iuran')}><small>${ic('plus')} Masuk</small><b>+${nf.format(got)}</b><small>${nIn} catatan</small></button>
    <button class="ks out ${f==='__keluar'?'on':''}" ${aksi('__keluar')}><small>${ic('minus')} Keluar</small><b>−${nf.format(tot)}</b><small>${nOut} catatan</small></button>
    <${prev? `button ${aksi('')}` : 'div'} class="ks net ${bawa<0?'neg':''}"><small>Sisa bulan lalu</small><b>${bawa<0? '−' : ''}${nf.format(Math.abs(bawa))}</b><small>dibawa ke ${bln3p(p)}</small></${prev? 'button' : 'div'}>
  </div>`;
}
/* halaman detail catatan kas (dibuka dari preview di Beranda): SEMUA uang masuk & keluar dalam satu daftar */
function vRiwayat(){
  const h = house(), p = S.period||thisPeriod(), all = expIn(h,p), cats = perKat(all), tot = sum(all);
  const judul = tbar('Catatan kas', S.page? S.from : 'beranda');
  /* uang masuk (iuran + infaq + pemasukan lain, menurut tanggal diterima) dan keluar tampil dalam SATU daftar, urut tanggal */
  const iur = arusKas(h, {keluar:false, p}), got = sum(iur);
  const namaOf = id => (h.members.find(m=>m.id===id)||{}).nama || '';
  /* kata kunci dicari di semua bulan: transaksi lama tidak perlu dicari bulan per bulan */
  const semua = !!S.q, kat = S.fk && !S.fk.startsWith('__');
  let list = S.fk==='__iuran'? (semua? arusKas(h, {keluar:false}) : iur)
    : S.fk==='__keluar'? arusKas(h, semua? {masuk:false} : {masuk:false, p})
    : kat? (semua? h.expenses.slice().sort(byNewest) : all).filter(e=>e.kategori===S.fk) : arusKas(h, semua? {} : {p});
  if(S.q){ const q = S.q.toLowerCase(); list = list.filter(e=>(e.jenis==='iuran'? 'iuran '+namaOf(e.memberId)+' '+(e.dicatatOleh||'') : e.deskripsi+' '+e.kategori+' '+(e.dicatatOleh||'')).toLowerCase().includes(q)); }
  return `${judul}
    ${pnav(p)}
    ${kasSum(p, got, iur.length, tot, all.length)}
    <label class="field cari">${ic('search')}<input id="q-cari" type="search" placeholder="Cari di semua bulan: belanja, iuran, nama…" value="${esc(S.q)}" autocomplete="off" enterkeyhint="search"></label>
    ${(cats.length || iur.length)? `<div class="chips filter">
      <button class="chip ${!S.fk?'on':''}" data-a="fk" data-v="">Semua</button>
      ${iur.length? `<button class="chip chip-in ${S.fk==='__iuran'?'on':''}" data-a="fk" data-v="__iuran">${ic('plus')}Masuk</button>` : ''}
      ${all.length? `<button class="chip chip-in ${S.fk==='__keluar'?'on':''}" data-a="fk" data-v="__keluar">${ic('minus')}Keluar</button>` : ''}
      ${cats.map(c=>`<button class="chip ${S.fk===c.k?'on':''}" style="${katVars(c.k)}" data-a="fk" data-v="${esc(c.k)}"><i></i>${esc(c.k)} · ${Math.round(c.v/(tot||1)*100)}%</button>`).join('')}
    </div>` : ''}
    ${(S.fk||S.q)? (()=>{ const ma = list.filter(e=>e.jenis && e.jenis!=='keluar'), ke = list.filter(e=>!e.jenis || e.jenis==='keluar');
      return `<p class="tiny mt-s">${list.length} catatan${ma.length? ` · masuk +${egp(sum(ma))}` : ''}${ke.length? ` · keluar −${egp(sum(ke))}` : ''}${S.q? ' · semua bulan' : ''}</p>`; })() : ''}
    ${(S.fk||S.q)? '' : '<div class="bj-h"><span>Semua catatan · masuk & keluar</span></div>'}
    <div class="card list mt-s">${txGrouped(list, 200, S.q? 'Tidak ada yang cocok di semua bulan.' : S.fk? 'Tidak ada catatan untuk filter ini.' : 'Belum ada catatan bulan ini.')}
      ${!list.length && (S.q||S.fk)? '<button class="link reset-kas" data-a="reset-kas">Hapus pencarian dan filter</button>' : ''}</div>
    ${(S.fk||S.q)? '' : belanjaRingkas(h, p, all, cats, tot, iur, got)}
    ${(S.fk||S.q)? '' : `<div class="sec"><h2>Tren pengeluaran</h2></div>${trendCard(h)}`}`;
}
/* halaman Belanja: ke mana uangnya pergi, dibanding bulan lalu, dan siapa yang belanja */
function belanjaRingkas(h, p, all, cats, tot, iur, got){
  const lalu = {}; perKat(expIn(h, pShift(p,-1))).forEach(c=>{ lalu[c.k] = c.v; });
  const adaLalu = Object.keys(lalu).length;
  const beda = c => { if(!adaLalu) return ''; if(!(c.k in lalu)) return '<small class="bl-baru">baru</small>';
    const d = r2(c.v - lalu[c.k]); return d? `<small class="${d>0?'bl-up':'bl-dn'}">${d>0?'▲':'▼'} ${nf.format(Math.abs(d))}</small>` : '<small class="bl-sama">sama</small>'; };
  const org = {}; all.forEach(e=>{ const n = e.dicatatOleh||'—'; (org[n] = org[n]||{v:0,x:0}); org[n].v += +e.nominal||0; org[n].x++; });
  const siapa = Object.entries(org).sort((a,b)=>b[1].v-a[1].v);
  const ava = n => { const m = h.members.find(m=>m.nama===n); return m? avatar(m,'sm') : `<span class="bl-ini">${esc(n.slice(0,1).toUpperCase())}</span>`; };
  return `${cats.length? `<div class="bj-h"><span>Keluar per kategori</span></div>${katBar(cats)}
    <div class="card list bl-kats">${cats.map(c=>`<button class="bl-kat" style="${katVars(c.k)}" data-a="fk" data-v="${esc(c.k)}"><i></i><span>${esc(c.k)}</span><b>${nf.format(c.v)}${beda(c)}</b></button>`).join('')}</div>` : ''}
    ${siapa.length? `<div class="bj-h"><span>Siapa yang belanja</span><span>${pLabel(p)}</span></div>
    <div class="bl-who">${siapa.map(([n,o])=>`<div class="bl-wc">${ava(n)}<span><b>${nf.format(r2(o.v))}</b><small>${esc(n)} · ${o.x}x</small></span></div>`).join('')}</div>` : ''}`;
}
function vLaporan(){
  const h = house(), p = S.period||thisPeriod(), list = expIn(h,p), tot = sum(list), ms = aktifDi(h,p);
  const cats = perKat(list), got = masuk(h,p), inf = infaqMasuk(p), lain = lainMasuk(h,p);
  return `${tbar('Laporan bulanan','rumah')}
    ${pnav(p)}
    <div class="card mt">
      <h3>${esc(h.nama)} — ${pLabel(p)}</h3>
      <div class="scroll-x mt-s"><table><tbody>
        <tr><td>Iuran diterima bulan ini</td><td class="n">${egp(got)}</td></tr>
        ${inf? `<tr><td>Infaq diterima</td><td class="n">${egp(inf)}</td></tr>` : ''}
        ${lain? `<tr><td>Pemasukan lain</td><td class="n">${egp(lain)}</td></tr>` : ''}
        <tr><td>Pengeluaran (${list.length} catatan)</td><td class="n">−${egp(tot)}</td></tr>
        <tr><td>Bulan lalu (pengeluaran)</td><td class="n">${egp(keluar(h, pShift(p,-1)))}</td></tr>
        <tr class="tot"><td>Selisih bulan ini</td><td class="n">${egp(r2(got+inf+lain-tot))}</td></tr>
        <tr><td>Sisa saldo kas sekarang</td><td class="n">${egp(r2(saldo(h)))}</td></tr>
      </tbody></table></div>
      <p class="tiny mt-s">Uang masuk & keluar dihitung menurut tanggal diterima/dibayar (bayar di muka & tunggakan ikut bulan uangnya diterima). Tabel iuran di bawah dihitung per bulan iurannya.</p>
    </div>
    <div class="sec"><h2>Iuran per penghuni</h2></div>
    <div class="card"><div class="scroll-x"><table><thead><tr><th>Nama</th><th>Catatan</th><th class="n">Iuran</th><th class="n">Dibayar</th><th>Tgl bayar</th><th class="n">Infaq</th><th class="n">Tunggakan</th><th>Status</th></tr></thead>
      <tbody>${ms.map(m=>{ const st = statusOf(h,m,p), tg = tunggakanOf(h, m, p); return `<tr><td>${esc(m.nama)}</td><td class="tiny">${esc(paketLabel(h,m)||'—')}</td><td class="n">${nf.format(tagihanOf(h,m,p))}</td><td class="n">${nf.format(paidOf(h,m.id,p))}</td><td class="tiny">${tglBayarOf(h, m.id, p) || '—'}</td><td class="n">${nf.format(infaqOrang(p, m.id))}</td><td class="n">${tg.total? `<span title="${tungTeks(tg)}">${nf.format(tg.total)}</span>` : '—'}</td>
        <td><span class="st st-${STATUS_CLS[st]}">${STATUS_LABEL[st]}</span></td></tr>`; }).join('') || '<tr><td colspan="8">Belum ada penghuni.</td></tr>'}</tbody></table></div></div>
    ${ALOK_OK && h.tarif.siap && ms.length? `<div class="sec"><h2>Iuran per kategori</h2></div>
    <div class="card"><div class="scroll-x"><table><thead><tr><th>Kategori</th><th class="n">Tagihan</th><th class="n">Dibayar</th><th class="n">Sisa</th><th>Status</th></tr></thead>
      <tbody>${katRumah(h, p).map(r=>`<tr><td>${esc(r.nama)}</td><td class="n">${nf.format(r.tagihan)}</td><td class="n">${nf.format(r.bayar)}</td><td class="n">${nf.format(r.sisa)}</td>
        <td><span class="st st-${KAT_ST_CLS[r.st]}">${KAT_ST_LABEL[r.st]}</span></td></tr>`).join('')}</tbody></table></div></div>
    <div class="sec"><h2>Rincian per penghuni</h2></div>
    <div class="card"><div class="scroll-x"><table><thead><tr><th>Nama</th><th>Kategori</th><th class="n">Tagihan</th><th class="n">Dibayar</th><th class="n">Sisa</th><th>Tgl bayar</th><th>Status</th></tr></thead>
      <tbody>${ms.map(m=>katRinci(h, m, p).cats.map((c,i)=>`<tr><td>${i? '' : esc(m.nama)}</td><td>${esc(c.nama)}</td><td class="n">${nf.format(c.tagihan)}</td><td class="n">${nf.format(c.bayar)}</td><td class="n">${nf.format(c.sisa)}</td><td class="tiny">${tglDaftar(c.tgl) || '—'}</td>
        <td><span class="st st-${KAT_ST_CLS[c.st]}">${KAT_ST_LABEL[c.st]}</span></td></tr>`).join('')).join('')}</tbody></table></div></div>` : ''}
    ${h.tarif.siap && ms.length? `<div class="sec"><h2>Rincian iuran</h2></div>${ringkasanIuran(h, ms)}` : ''}
    <div class="sec"><h2>Pengeluaran per kategori</h2></div>
    <div class="card">${cats.length? katBar(cats) : ''}
      <div class="scroll-x mt-s"><table><tbody>${cats.map(c=>`<tr><td><span class="chip" style="${katVars(c.k)};border:0;padding:0;min-height:0;background:none"><i></i>${esc(c.k)}</span></td>
        <td class="n">${nf.format(c.v)}</td><td class="n tiny">${Math.round(c.v/(tot||1)*100)}%</td></tr>`).join('') || '<tr><td>Tidak ada pengeluaran.</td></tr>'}</tbody></table></div></div>
    ${kirimLaporanCard(h)}`;
}
/* ---------- laporan PDF ke grup WhatsApp: siapa pun bisa kirim, supaya semua bisa saling cek ---------- */
const LAPOR_JENIS = 'igarin:lapor-jenis';
const jenisLapor = () => { if(S.lapJenis) return S.lapJenis; try{ return sessionStore.getItem(LAPOR_JENIS)==='mingguan' ? 'mingguan' : 'bulanan'; }catch(e){ return 'bulanan'; } };
/* kiriman terakhir diambil dari riwayat input, jadi semua penghuni melihat siapa & kapan */
const kirimanTerakhir = h => h.log.find(l=>/^Kirim laporan PDF/.test(l.aksi)) || null;

function kirimLaporanCard(h){
  const jenis = jenisLapor(), akhir = kirimanTerakhir(h);
  return `<div class="card lapor noprint"><h3>Kirim laporan ke grup</h3>
    <p class="tiny">Siapa pun bisa kirim laporan PDF ke grup WhatsApp rumah.</p>
    <div class="seg soft" role="radiogroup" aria-label="Jenis laporan">${[['mingguan','Pekan ini'],['bulanan',pLabel(S.period||thisPeriod())]].map(([k,l])=>
      `<button class="${jenis===k?'on':''}" data-a="lap-jenis" data-v="${k}" role="radio" aria-checked="${jenis===k}">${l}</button>`).join('')}</div>
    <button class="btn gold block" data-a="lap-kirim" ${S.lapSibuk?'disabled':''}>${ic('send')} ${S.lapSibuk?'Membuat PDF…':'Kirim PDF ke WhatsApp'}</button>
    ${akhir? `<p class="tiny center mt-s">Terakhir dikirim ${esc(akhir.nama)} · ${new Date(akhir.ts).toLocaleString(LOC(),{dateStyle:'medium',timeStyle:'short'})}</p>` : ''}</div>`;
}

function muatSkrip(src){
  return new Promise((ok, gagal)=>{ const el = document.createElement('script'); el.src = src; el.onload = ok;
    el.onerror = ()=>{ el.remove(); gagal(new Error('Gagal memuat pembuat PDF. Cek koneksi internet.')); }; document.head.appendChild(el); });
}
async function muatPdfLib(){
  if(!(window.jspdf && window.jspdf.jsPDF)) await muatSkrip('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
  if(!window.jspdf.jsPDF.API.autoTable) await muatSkrip('https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js');
  return window.jspdf.jsPDF;
}

/* isi laporan: pekan ini = 7 hari terakhir, bulanan = bulan yang sedang dibuka di halaman Laporan */
function dataLaporan(h, jenis){
  const t = today();
  if(jenis==='mingguan'){
    const dari = dShift(t,-6);
    return { judul:'Laporan pekanan', rentang:dLabel(dari)+' - '+dLabel(t), p:thisPeriod(), dari, sampai:t, file:`igarin-pekan-${t}.pdf`,
      exp:h.expenses.filter(e=>e.tanggal>=dari && e.tanggal<=t).sort((a,b)=>a.tanggal<b.tanggal?-1:1),
      masuk:sum(h.payments.filter(x=>tglMasuk(x)>=dari && tglMasuk(x)<=t)), infaq:sum(EXTRA.infaq.filter(x=>tglMasuk(x)>=dari && tglMasuk(x)<=t)),
      lain:sum((h.pemasukan||[]).filter(e=>e.tanggal>=dari && e.tanggal<=t)) };
  }
  const p = S.period||thisPeriod();
  return { judul:'Laporan bulanan', rentang:pLabel(p), p, file:`igarin-${p}.pdf`, exp:expIn(h,p).slice().reverse(), masuk:masuk(h,p), infaq:infaqMasuk(p), lain:lainMasuk(h,p) };
}

/* arus kas laporan: semua uang masuk (iuran, infaq, pemasukan lain) & keluar per TANGGAL, dengan saldo berjalan.
   Saldo awal dihitung mundur dari saldo sekarang, jadi baris terakhir laporan bulan ini = saldo sekarang. */
function arusLaporan(h, d, jenis){
  const semua = arusKas(h);
  const dalam = jenis==='mingguan'
    ? semua.filter(x=>x.tanggal>=d.dari && x.tanggal<=d.sampai)
    : semua.filter(x=>x.tanggal.startsWith(d.p));
  const net = x => x.jenis==='keluar'? -x.nominal : x.nominal;
  const ids = new Set(dalam.map(x=>x.jenis+':'+x.id));
  const akhir = dalam.reduce((a,x)=>x.tanggal>a? x.tanggal : a, jenis==='mingguan'? d.sampai : d.p+'-31');
  const sesudah = semua.filter(x=>!ids.has(x.jenis+':'+x.id) && x.tanggal>akhir).reduce((a,x)=>a+net(x), 0);
  const rows = dalam.slice().sort((a,b)=>(a.tanggal||'').localeCompare(b.tanggal||'') || (a.created||'').localeCompare(b.created||''));
  let run = r2(saldo(h) - sesudah - rows.reduce((a,x)=>a+net(x), 0));
  const awal = run;
  const list = rows.map(x=>{
    run = r2(run + net(x));
    const m = x.memberId && h.members.find(y=>String(y.id)===String(x.memberId));
    const ket = x.jenis==='keluar'? (x.kategori+(x.deskripsi && x.deskripsi!==x.kategori? ' - '+x.deskripsi : ''))
      : x.jenis==='infaq'? 'Infaq '+(m? m.nama : '')
      : x.jenis==='lain'? 'Pemasukan lain'+(x.deskripsi && x.deskripsi!==KAT_MASUK? ' - '+x.deskripsi : '')
      : 'Iuran '+(m? m.nama : 'penghuni')+' '+pShort(x.period)+(x.alokasi? ' ('+alokTeks(h, x.alokasi)+')' : '');
    return {tgl:x.tanggal, ket, oleh:x.dicatatOleh||'-', masuk:x.jenis==='keluar'? 0 : x.nominal, keluar:x.jenis==='keluar'? x.nominal : 0, saldo:run};
  });
  return {awal, akhir:run, list};
}
async function kirimLaporanPdf(){
  const h = house(), me = getMe();
  if(butuhNama()) return;
  if(S.lapSibuk) return;
  const bulanAsli = BULAN; BULAN = NAMA_BULAN.id;
  const jenis = jenisLapor(), d = dataLaporan(h, jenis);
  BULAN = bulanAsli;
  S.lapSibuk = true; render();
  try{
    BULAN = NAMA_BULAN.id;
    const jsPDF = await muatPdfLib();
    const doc = new jsPDF({unit:'pt', format:'a4'}), W = doc.internal.pageSize.getWidth();
    const HIJAU = [15,59,46], EMAS = [242,196,72], uang = n => nf.format(r2(+n||0))+' EGP';
    const keluarTot = sum(d.exp);
    /* font bawaan PDF (Helvetica) hanya mengenal huruf Latin; Arab/Thai/emoji jadi huruf acak. Ganti satu rangkaian karakter non-Latin dengan "?" */
    const OKC = '\\n\\u0020-\\u007E\\u00A0-\\u00FF\\u2013\\u2014\\u2018\\u2019\\u201C\\u201D\\u2022\\u2026\\u20AC';
    const reNonLatin = new RegExp('[^'+OKC+']+(?:[ \\t]+[^'+OKC+']+)*', 'gu');
    const aman = s => String(s==null? '' : s).replace(reNonLatin, '?');

    doc.setFillColor(...HIJAU); doc.rect(0, 0, W, 92, 'F');
    doc.setFillColor(...EMAS); doc.rect(0, 92, W, 4, 'F');
    doc.setTextColor(255,255,255); doc.setFont('helvetica','bold'); doc.setFontSize(20); doc.text(aman(h.nama), 40, 44);
    doc.setFont('helvetica','normal'); doc.setFontSize(11); doc.text(aman(d.judul+'  |  '+d.rentang), 40, 68);

    const gaya = { theme:'grid', margin:{left:40, right:40}, styles:{font:'helvetica', fontSize:10, cellPadding:6, lineColor:[226,220,204], textColor:[30,30,30]},
      headStyles:{fillColor:HIJAU, textColor:[255,255,255], fontStyle:'bold'}, alternateRowStyles:{fillColor:[250,247,240]},
      didParseCell: x => { x.cell.text = x.cell.text.map(aman); } };
    /* judul bagian: kalau sisa halaman tidak cukup untuk judul + header + baris pertama tabel, pindah ke halaman baru (tidak tertinggal sendirian) */
    const judul = (teks, y) => {
      const tinggi = doc.internal.pageSize.getHeight();
      if(y + 90 > tinggi - 50){ doc.addPage(); y = 56; }
      doc.setTextColor(...HIJAU); doc.setFont('helvetica','bold'); doc.setFontSize(12); doc.text(aman(teks), 40, y); return y + 8; };
    const bawah = () => doc.lastAutoTable.finalY + 30;

    let y = judul('Ringkasan kas', 126);
    doc.autoTable({ ...gaya, startY:y, head:[['Keterangan','Jumlah']], columnStyles:{1:{halign:'right'}}, body:[
      ['Iuran diterima', uang(d.masuk)],
      ...(d.infaq? [['Infaq diterima', uang(d.infaq)]] : []),
      ...(d.lain? [['Pemasukan lain', uang(d.lain)]] : []),
      ['Pengeluaran ('+d.exp.length+' catatan)', '-'+uang(keluarTot)],
      [{content:'Selisih', styles:{fontStyle:'bold'}}, {content:uang(r2(d.masuk+d.infaq+(d.lain||0)-keluarTot)), styles:{fontStyle:'bold'}}],
      ['Sisa saldo kas sekarang', uang(saldo(h))] ]});

    /* arus kas: tanggal, keterangan, masuk, keluar, saldo berjalan */
    const ak = arusLaporan(h, d, jenis);
    y = judul('Arus kas (uang masuk & keluar)', bawah());
    doc.autoTable({ ...gaya, startY:y, head:[['Tanggal','Keterangan','Dicatat','Masuk','Keluar','Saldo']],
      styles:{...gaya.styles, fontSize:9, cellPadding:5},
      columnStyles:{0:{cellWidth:62}, 1:{cellWidth:'auto'}, 2:{cellWidth:62}, 3:{halign:'right', cellWidth:66, textColor:[31,138,85]}, 4:{halign:'right', cellWidth:66, textColor:[200,65,47]}, 5:{halign:'right', cellWidth:72}},
      body:[
        [{content:'Saldo awal', colSpan:5, styles:{fontStyle:'bold'}}, {content:nf.format(ak.awal), styles:{fontStyle:'bold', halign:'right'}}],
        ...(ak.list.length? ak.list.map(r=>[dLabel(r.tgl), r.ket, r.oleh, r.masuk? '+'+nf.format(r.masuk) : '', r.keluar? '-'+nf.format(r.keluar) : '', nf.format(r.saldo)])
          : [[{content:'Tidak ada uang masuk atau keluar.', colSpan:6}]]),
        [{content:'Saldo akhir', colSpan:3, styles:{fontStyle:'bold'}},
          {content:'+'+nf.format(r2(ak.list.reduce((a,r)=>a+r.masuk, 0))), styles:{fontStyle:'bold', halign:'right'}},
          {content:'-'+nf.format(r2(ak.list.reduce((a,r)=>a+r.keluar, 0))), styles:{fontStyle:'bold', halign:'right'}},
          {content:nf.format(ak.akhir), styles:{fontStyle:'bold', halign:'right'}}] ]});

    const ms = aktifDi(h, d.p);
    if(ms.length){
      y = judul('Iuran penghuni '+pLabel(d.p), bawah());
      doc.autoTable({ ...gaya, startY:y, head:[['Nama','Iuran','Dibayar','Tgl bayar','Infaq','Tunggakan','Status']], columnStyles:{1:{halign:'right'},2:{halign:'right'},4:{halign:'right'},5:{halign:'right'}},
        body: ms.map(m=>{ const tg = tunggakanOf(h, m, d.p); return [m.nama, uang(tagihanOf(h,m,d.p)), uang(paidOf(h,m.id,d.p)), tglBayarOf(h, m.id, d.p) || '-', uang(infaqOrang(d.p, m.id)),
          tg.total? uang(tg.total)+'\n('+tungTeks(tg)+')' : '-', STATUS_LABEL[statusOf(h,m,d.p)]]; }) });
      if(ALOK_OK){
        y = judul('Iuran per kategori '+pLabel(d.p), bawah());
        doc.autoTable({ ...gaya, startY:y, head:[['Kategori','Tagihan','Dibayar','Sisa','Status']], columnStyles:{1:{halign:'right'},2:{halign:'right'},3:{halign:'right'}},
          body: katRumah(h, d.p).map(r=>[r.nama, uang(r.tagihan), uang(r.bayar), uang(r.sisa), KAT_ST_LABEL[r.st]]) });
        y = judul('Rincian kategori per penghuni', bawah());
        doc.autoTable({ ...gaya, startY:y, head:[['Nama','Kategori','Tagihan','Dibayar','Sisa','Tgl bayar','Status']], columnStyles:{2:{halign:'right'},3:{halign:'right'},4:{halign:'right'}},
          body: ms.flatMap(m=>katRinci(h, m, d.p).cats.map((c,i)=>[i? '' : m.nama, c.nama, uang(c.tagihan), uang(c.bayar), uang(c.sisa), tglDaftar(c.tgl) || '-', KAT_ST_LABEL[c.st]])) });
      }
    }
    const cats = perKat(d.exp);
    if(cats.length){
      y = judul('Pengeluaran per kategori', bawah());
      doc.autoTable({ ...gaya, startY:y, head:[['Kategori','Total','Porsi']], columnStyles:{1:{halign:'right'},2:{halign:'right'}},
        body: cats.map(c=>[c.k, uang(c.v), Math.round(c.v/(keluarTot||1)*100)+'%']) });
    }
    y = judul('Daftar pengeluaran', bawah());
    doc.autoTable({ ...gaya, startY:y, head:[['Tanggal','Kategori','Keterangan','Nominal','Dicatat']], columnStyles:{3:{halign:'right'}},
      body: d.exp.length? d.exp.map(e=>[dLabel(e.tanggal), e.kategori, e.deskripsi||'-', uang(e.nominal), e.dicatatOleh||'-']) : [[{content:'Tidak ada pengeluaran.', colSpan:5}]] });

    const hal = doc.internal.getNumberOfPages(), H = doc.internal.pageSize.getHeight();
    for(let i=1; i<=hal; i++){ doc.setPage(i); doc.setFont('helvetica','normal'); doc.setFontSize(8); doc.setTextColor(140,140,140);
      doc.text('Dibuat dengan Igarin oleh '+aman(me)+'  |  '+new Date().toLocaleString('id-ID',{dateStyle:'medium',timeStyle:'short'}), 40, H-24); doc.text(i+'/'+hal, W-40, H-24, {align:'right'}); }

    BULAN = bulanAsli;
    const blob = doc.output('blob'), file = new File([blob], d.file, {type:'application/pdf'});
    const teks = d.judul+' '+h.nama+' ('+d.rentang+')';
    let terkirim = false;
    if(navigator.canShare && navigator.canShare({files:[file]})){
      try{ await navigator.share({files:[file], title:teks, text:teks}); terkirim = true; }
      catch(e){ if(e.name!=='AbortError') throw e; }
    } else {
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = d.file;
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href), 4000);
      terkirim = true; toast('PDF tersimpan. Kirim ke grup WhatsApp dari folder Unduhan.');
    }
    if(terkirim){ await catatLog(me, 'Kirim laporan PDF '+(jenis==='mingguan'?'pekanan ':'bulanan ')+d.rentang, 'payments'); try{ await reloadHouse(); }catch(e){} }
  }catch(e){ BULAN = bulanAsli; toast(e.message || 'Gagal membuat PDF.'); }
  BULAN = bulanAsli; S.lapSibuk = false; render();
}

function vKategori(){
  const h = house(), pl = h.tarif.perlengkapan;
  return `${tbar('Kategori & perlengkapan','rumah')}
    <p class="muted kt-intro">Semua penghuni bisa menambah, mengubah, dan menghapus.</p>
    <p class="st-h">Perlengkapan rumah<button class="link" data-a="sheet" data-v="tarif">Ubah ${ic('right')}</button></p>
    <p class="tiny kt-note">Dibayar lewat iuran bulanan, dibagi ke penghuni yang ikut. Otomatis jadi kategori pengeluaran juga.</p>
    <div class="bez"><div class="card list kt-list">${pl.map(x=>`<button class="tx" data-a="sheet" data-v="tarif" style="${katVars(x.nama)}"><span class="ti">${ic(katIcon(x.nama))}</span>
      <span class="bd"><b translate="no">${esc(x.nama)}</b><small>${egp(x.harga)} · <span>per bulan, satu rumah</span></small></span>${ic('right')}</button>`).join('')
      || `<div class="empty kt-empty"><b>Belum ada perlengkapan</b><span>Tambah galon, gas, atau barang bersama lain.</span><button class="btn gold sm" data-a="sheet" data-v="tarif">${ic('plus')} Tambah perlengkapan</button></div>`}</div></div>
    <p class="st-h">Tambah kategori pengeluaran</p>
    <section class="at-sec"><div class="plus-in"><input id="q-kat" class="in" placeholder="Kategori baru, mis. Transport" autocomplete="off" enterkeyhint="done">
      <button class="btn" data-a="q-kat" aria-label="Tambah">${ic('plus')}</button></div></section>
    <div id="err-f" class="err mt-s" hidden></div>
    <p class="st-h">Kategori pengeluaran<span>${h.setting.kategori.length} kategori</span></p>
    <div class="bez"><div class="card list kt-list">${h.setting.kategori.map(k=>`<div class="tx" style="${katVars(k)}">
      <span class="ti">${ic(katIcon(k))}</span><span class="bd"><b>${esc(k)}</b><small>${h.expenses.filter(e=>e.kategori===k).length} catatan</small></span>
      <button class="x" data-a="kat-hapus" data-v="${esc(k)}" aria-label="Hapus ${esc(k)}">${ic('trash')}</button></div>`).join('')}</div></div>`;
}
function vPeraturan(){
  const h = house(), rs = h.rules.slice().sort((a,b)=>a.urutan-b.urutan);
  return `${tbar('Tata tertib','rumah')}
    <button class="btn gold block" data-a="rules" ${rs.some(r=>r.aktif)?'':'disabled'}>${ic('book')} Baca sebagai slide</button>
    <p class="st-h">Tambah aturan</p><section class="at-sec"><div class="plus-in"><input id="q-rule" class="in" placeholder="Mis. iuran dibayar paling lambat tanggal 5" autocomplete="off" enterkeyhint="done">
      <button class="btn" data-a="q-rule" aria-label="Tambah">${ic('plus')}</button></div></section>
    <div id="err-f" class="err mt-s" hidden></div>
    <p class="st-h">Daftar aturan<span>${rs.filter(r=>r.aktif).length} aktif</span></p><div class="bez"><div class="card rules-card">${rs.map((r,i)=>`<div class="rule"><span class="no">${i+1}</span>
      <div class="sp"><span translate="no">${esc(r.teks)}</span>${r.aktif?'':' <span class="tag">disembunyikan</span>'}</div>
      ${i? `<button class="x" data-a="rule-move" data-id="${r.id}" aria-label="Naikkan">↑</button>` : ''}
      <button class="x" data-a="sheet" data-v="peraturan" data-id="${r.id}" aria-label="Ubah">${ic('edit')}</button></div>`).join('')
      || '<div class="empty">Belum ada tata tertib.</div>'}</div></div>
    <p class="st-h">Pengingat</p><section class="at-sec"><label class="f" style="margin-bottom:0"><span>Tampilkan tata tertib saat app dibuka</span>
      <select class="in" data-a="set-popup">
        ${[['harian','Sekali sehari'],['setiap','Tiap buka app'],['mati','Jangan tampilkan']].map(([v,l])=>`<option value="${v}" ${h.setting.popupFreq===v?'selected':''}>${l}</option>`).join('')}
      </select></label></section>`;
}
function vLog(){
  const h = house();
  return `${tbar('Riwayat input','rumah')}
    <p class="muted">Setiap perubahan data tercatat dengan nama & waktunya, jadi semua penghuni bisa saling cek.</p>
    <div class="card list mt">${h.log.slice(0,300).map(l=>`<div class="tx">${avatarRaw('', l.nama, 'sm')}
      <span class="bd"><b style="white-space:normal" translate="no">${esc(l.aksi)}</b><small>${esc(l.nama)} · ${new Date(l.ts).toLocaleString(LOC(),{dateStyle:'medium',timeStyle:'short'})}</small></span></div>`).join('')
      || '<div class="empty">Belum ada aktivitas.</div>'}</div>`;
}
function vSetting(){
  const h = house(), ms = aktif(h);
  const awal = awalMilikku(h);
  return `${tbar('Anggota & akun','rumah')}<div id="setpg">
    <p class="st-h">Rumah</p>
    <section class="at-sec">
      <label class="f"><span>Nama rumah / kost</span><input class="in" value="${esc(h.nama)}" data-a="set-nama"></label>
      <label class="f" style="margin-bottom:0"><span>Nomor WhatsApp</span><input class="in" value="${esc(h.kontak)}" data-a="set-kontak" inputmode="tel"></label>
    </section>
    <p class="st-h">Keuangan</p>
    <section class="at-sec">
      <label class="f"><span>Saldo kas saat mulai pakai Igarin</span>
        <div class="at-money"><input class="in" type="number" inputmode="decimal" value="${h.saldoAwal}" data-a="set-saldo"><em>EGP</em></div>
        <small class="tiny st-note">Isi sekali di awal, sesuai uang kas yang ada waktu mulai.</small></label>
      ${awal?.fase==='aktif' && !awal.saldo && h.saldoAwal===0? `<button class="btn line sm awal-nol" data-a="awal-nol">Mulai dengan 0 EGP</button>` : ''}
      <button class="st-row" data-a="sheet" data-v="anggaran"><span class="st-ic">${ic('target')}</span>
        <span class="sp"><b>Anggaran bulanan</b><small>${h.tarif.anggaran? egp(h.tarif.anggaran)+' per bulan' : 'Belum diatur'}</small></span>${ic('right')}</button>
    </section>
    <p class="st-h">Anggota rumah <span>${ms.length} orang</span></p>
    <section class="at-sec st-list">
      ${ms.map(m=>`<div class="cu-row">${avatarKu(m)}<div class="sp"><b>${esc(m.nama)}${getMe()===m.nama? ' <span class="tag on-tag">Kamu</span>' : ''}</b><small>${esc(paketLabel(h,m)||'—')} · iuran ${egp(tagihanOf(h,m))}</small></div>
        <button class="st-out" data-a="agt-keluar" data-id="${m.id}" aria-label="Keluarkan ${esc(m.nama)}">Keluarkan</button></div>`).join('') || '<p class="tiny">Belum ada anggota.</p>'}
    </section>
    <p class="st-h">Tambah anggota</p>
    <section class="at-sec">
      <p class="tiny st-note" style="margin:0 0 12px">Tulis nama dan buat PIN 4 angka. Kabari PIN ke orangnya, lalu dia pilih namanya di HP-nya dan masukkan PIN itu.</p>
      <div class="plus-in"><input id="q-anggota" class="in" placeholder="Nama anggota" autocomplete="off" enterkeyhint="next">
        <input id="q-anggota-pin" class="in su-pin" type="password" inputmode="numeric" maxlength="4" autocomplete="new-password" placeholder="PIN" aria-label="PIN 4 angka">
        <button class="btn" data-a="q-anggota" aria-label="Tambah anggota">${ic('plus')}</button></div>
      <p class="tiny st-note" style="margin:8px 2px 0">PIN wajib 4 angka (0–9). Anggota baru otomatis ikut semua tagihan.</p>
      <div id="err-f" class="err mt-s" hidden></div>
    </section>
    <p class="st-h">Akun rumah</p>
    <section class="at-sec">
      <p class="muted" style="margin-bottom:12px">Username <b>@${esc(h.auth.username)}</b> dipakai bersama seluruh penghuni.</p>
      <button class="btn soft block" data-a="sheet" data-v="ganti-pass">${ic('lock')} Ganti password rumah</button>
    </section>
    <p class="tiny center mt">Kode aktivasi ${esc(h.kodeAktivasi)} · aktif sejak ${dLabel(h.tanggalAktivasi)}</p></div>`;
}

