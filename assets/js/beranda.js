/* Igarin · beranda.js — Navigasi, beranda, kartu tugas, pengingat, tren, poin & lencana
   (dipecah dari index.html; isi kode tidak diubah. Urutan muat di index.html PENTING.) */
/* =====================================================================
   NAVIGASI + BERANDA
   ===================================================================== */
const t_ = s => (typeof t==='function'? t(s) : s);
function navBar(){
  /* catatan kas (riwayat) adalah halaman turunan Beranda: Beranda tetap menyala */
  const kas = S.page==='riwayat' || (S.tab==='riwayat' && !S.page);
  const on = id => kas? id==='beranda' : (!S.page && S.tab===id);
  const sisa = sisaTugasku(house());
  const t = (id, label, icon) => `<button class="${on(id)?'on':''}" data-a="tab" data-v="${id}" aria-current="${on(id)?'page':'false'}" aria-label="${t_(label)}" title="${t_(label)}">${ic(icon)}<span class="nav-label">${id==='rumah'?'Atur':label}</span>${id==='tugas' && sisa? `<span class="nav-badge" aria-label="${sisa} tugas belum selesai">${sisa}</span>` : ''}</button>`;
  return `<nav class="nav" aria-label="Navigasi utama"><span class="ind" aria-hidden="true"></span>
    ${t('beranda','Beranda','home')}${t('iuran','Iuran','coins')}
    <button class="fab" data-a="catat" aria-label="Catat pengeluaran">${ic('minus')}<span class="nav-label">Catat</span></button>
    ${t('tugas','Tugas','broom')}${t('rumah','Pengaturan','gear')}
  </nav>`;
}
/* urutan beranda: sisa saldo → catatan terakhir → tugas rumah → tren (paling bawah) */
function vBeranda(){
  const h = house(), me = getMe();
  const rules = h.rules.filter(r=>r.aktif).length;
  const untuk = untukmu(h, me), baru = arusKas(h).slice(0, 3);
  return `<header class="top b2-top">
      ${avatarAku(h, me)}
      <div class="who" data-a="ganti-aku" role="button" tabindex="0" aria-label="Ganti nama pemakai">
        <small>Assalamu'alaikum</small><b>${esc(me || 'Kamu siapa?')} <span class="b2-ganti">${ic('right')}</span></b></div>
      <button class="b2-ic" data-a="rules" aria-label="Tata tertib rumah" title="Tata tertib rumah">${ic('book')}</button>
    </header>
    ${DEMO? `<button class="b2-demo" data-a="demo-beli"><span>Mode coba · data tidak disimpan</span><b>Beli akses ›</b></button>` : ''}
    ${h.hasProfil && !DEMO && !h.tarif.siap && !S.setup?.panduan? `<div class="notice mt">${ic('coins')}<span class="sp"><b>Satu langkah lagi:</b> isi sewa rumah dan tagihan bulanan (listrik, WiFi, dll) supaya iuran tiap orang terhitung otomatis.</span><button class="btn gold sm" data-a="sheet" data-v="tarif">Atur</button></div>` : ''}
    ${kasCard(h)}
    ${vLangkahAwal(h, me)}
    ${untuk? `<h2 class="b2-h">Untukmu hari ini</h2>${untuk}` : ''}
    ${kasPreview(h, baru)}
    ${bersihCard(h)}`;
}
/* Hanya aktivasi baru yang membuat penanda. Login, demo, dan rumah lama tanpa
   penanda tidak pernah memulai panduan, sekalipun datanya kosong. */
const kunciAwal = h => 'igarin:awal-v1:'+h.id;
function bacaAwal(h){
  if(DEMO || !h?.id) return null;
  try{ return JSON.parse(sessionStore.getItem(kunciAwal(h))); }catch(e){ return null; }
}
function simpanAwal(h, data){
  if(DEMO || !h?.id) return;
  try{ sessionStore.setItem(kunciAwal(h), JSON.stringify(data)); }catch(e){}
}
function mulaiPanduanBaru(h){
  if(needsSetup(h) && !h.payments.length && !h.expenses.length && !h.pemasukan.length && !bacaAwal(h)){
    simpanAwal(h, {fase:'setup'});
  }
}
function aktifkanLangkahAwal(h, nama){
  if(bacaAwal(h)?.fase!=='setup' || !h.tarif.siap) return;
  const pembuat = h.members.find(m=>m.nama===nama);
  if(pembuat) simpanAwal(h, {fase:'aktif', anggota:pembuat.id});
}
function awalMilikku(h, me=getMe()){
  const data = bacaAwal(h);
  return data?.anggota && h.members.some(m=>m.id===data.anggota && m.nama===me)? data : null;
}
function vLangkahAwal(h, me){
  const data = awalMilikku(h, me);
  if(data?.fase!=='aktif') return '';
  const ms = aktif(h);
  const bayar = h.payments.some(x=>!String(x.id).startsWith('tmp-'));
  const tagihan = aktifDi(h, thisPeriod()).some(m=>m.id===data.anggota && tagihanOf(h,m)>0);
  const daftar = [
    ['iuran', 'Atur iuran rumah', h.tarif.siap],
    ['anggota', 'Tambah teman serumah', ms.length>1],
    ['saldo', 'Atur saldo awal kas', h.saldoAwal!==0 || data.saldo],
    ...(bayar || tagihan? [['bayar', 'Catat pembayaran pertama', bayar]] : []),
    ['tugas', 'Bagi tugas rumah', ms.some(m=>m.profil.tugas.length) || h.tarif.giliran.length]
  ].filter(([aksi,_,selesai])=>selesai || !data.lewati?.[aksi]);
  const jumlah = daftar.filter(x=>x[2]).length;
  if(jumlah===daftar.length){
    simpanAwal(h, {...data, fase:'selesai'});
    return '';
  }
  return `<section class="card awal" aria-labelledby="awal-judul">
    <header><h2 id="awal-judul"><button data-a="awal-lipat" aria-controls="awal-daftar" aria-expanded="${!data.lipat}">
        Langkah awal ${ic('right')}</button></h2><b>${jumlah}/${daftar.length}</b>
      <button class="x" data-a="awal-tutup" aria-label="Tutup panduan di Beranda">${ic('x')}</button></header>
    <div class="awal-bar" aria-hidden="true"><i style="width:${100*jumlah/daftar.length}%"></i></div>
    <div id="awal-daftar" ${data.lipat?'hidden':''}>
    <p class="tiny">Rumah siap digunakan. Langkah berikutnya bisa dilanjutkan kapan saja.</p>
    <details class="awal-ajak"><summary>Cara mengajak penghuni</summary>
      <p>Tambahkan nama di Pengaturan. Minta teman masuk dengan akun rumah yang sama, pilih namanya, lalu masukkan PIN pribadi. Berikan PIN ke masing-masing orang secara pribadi.</p>
    </details>
    <ul>${daftar.map(([aksi, teks, beres])=>`<li>${beres?
      `<div class="awal-item selesai"><i>${ic('check')}</i><span>${teks}</span></div>` :
      `<button class="awal-item" data-a="awal-buka" data-v="${aksi}"><i></i><span>${teks}</span>${ic('right')}</button>
      ${['anggota','tugas'].includes(aksi)? `<button class="link" data-a="awal-lewati" data-v="${aksi}" aria-label="Lewati ${teks}">Lewati</button>` : ''}`}</li>`).join('')}</ul></div>
  </section>`;
}
function bukaLangkahAwal(h, tujuan){
  const data = awalMilikku(h);
  if(data?.fase!=='aktif') return;
  if(tujuan==='iuran') return openTarif();
  if(tujuan==='tugas') return openTab('tugas');
  if(tujuan==='bayar'){
    const m = aktifDi(h, thisPeriod()).find(x=>x.id===data.anggota);
    openTab('iuran');
    if(m && tagihanOf(h,m)>0){
      S.sheet = {name:'bayar', id:m.id}; renderLayer();
    }else toast('Belum ada tagihan. Cek sewa dan tagihan di Atur rumah.');
    return;
  }
  S.from = 'beranda'; S.page = 'setting'; S.period = null; render();
  const input = document.querySelector(tujuan==='anggota'? '#q-anggota' : '#setpg [data-a="set-saldo"]');
  if(input){
    input.closest('.at-sec').scrollIntoView({block:'center'});
    input.focus({preventScroll:true});
    if(tujuan==='saldo') input.select();
  }
}
/* cek kebersihan rumah: ada piket bersih-bersih (tugas penghuni / jadwal rumah)? ada belanja kebersihan 30 hari terakhir?
   Kalau salah satu tidak ada → kartu di Beranda yang mengajak pesan Nuqtos (mitra deep cleaning). Bisa ditutup 7 hari per rumah. */
const RE_PIKET = /piket|\bpel\b|ngepel|sapu|nyapu|bersih|sampah|kamar mandi|\bwc\b|toilet|cuci|\blap\b|debu|vakum|vacuum/i;
const RE_BELI_BERSIH = /bersih|sabun|deterjen|detergen|\bpel\b|sapu|sampah|klorin|clorox|pewangi|wipol|sunlight|softener|tisu|tissue|spons|sikat|pemutih/i;
function cekBersih(h){
  const tugas = [...aktif(h).flatMap(m=>((m.profil||{}).tugas||[]).map(x=>x.t||'')), ...((h.tarif||{}).giliran||[]).map(g=>g.t||'')];
  const batas = dShift(today(), -30);
  return { piket: tugas.some(x=>RE_PIKET.test(x)),
    beli: h.expenses.some(e=>e.tanggal>=batas && (RE_BELI_BERSIH.test(e.kategori||'') || RE_BELI_BERSIH.test(e.deskripsi||''))) };
}
const BERSIH_KEY = id => 'igarin:bersih-tutup:'+id;
function bersihCard(h){
  if(!h || !aktif(h).length || needsSetup(h)) return '';
  let tutup = 0; try{ tutup = +localStorage.getItem(BERSIH_KEY(h.id)) || 0; }catch(e){}
  if(Date.now() - tutup < 7*86400000) return '';
  const { piket, beli } = cekBersih(h); if(piket && beli) return '';
  const judul = !piket && !beli? 'Belum ada piket & belanja kebersihan' : !piket? 'Belum ada piket bersih-bersih' : 'Belum belanja kebersihan bulan ini';
  const isi = !piket && !beli? 'Tugas pel & buang sampah belum dibagi, dan belum ada belanja sabun/pel 30 hari terakhir. Biar rumah kinclong lagi, panggil Nuqtos.'
    : !piket? 'Tugas pel, sapu, atau buang sampah belum dibagi ke penghuni. Kotoran sudah menumpuk? Panggil Nuqtos.'
    : 'Belum ada catatan beli sabun, pel, atau kantong sampah 30 hari terakhir. Kotoran sudah menumpuk? Panggil Nuqtos.';
  return `<div class="bersih-card" role="status">
    <img class="bc-mk" src="${NQ_IMG.maskot}" alt="" aria-hidden="true">
    <div class="sp"><span class="bc-tag">${ic('spray')} Cek kebersihan</span><b>${judul}</b><p>${isi}</p>
      <div class="bc-act"><button class="btn nb sm" data-a="page" data-v="nuqtos">Pesan Nuqtos</button>${!piket? `<button class="link" data-a="tab" data-v="tugas">Atur piket</button>` : ''}</div></div>
    <button class="x" data-a="bersih-tutup" data-v="${esc(String(h.id))}" aria-label="Tutup">${ic('x')}</button></div>`;
}
/* preview catatan kas di Beranda: ringkasan Masuk/Keluar/Selisih bulan ini + catatan terakhir.
   Ketuk = halaman detail (page 'riwayat'), tetap di bawah Beranda */
function kasPreview(h, baru){
  const p = thisPeriod(), iur = arusKas(h, {keluar:false, p}), kel = expIn(h, p);
  return `<div class="b2-hrow"><h2 class="b2-h">Catatan kas · ${pLabel(p).split(' ')[0]}</h2><button class="b2-lnk" data-a="kas-buka" data-v="">Semua ${ic('right')}</button></div>
    ${kasSum(p, sum(iur), iur.length, sum(kel), kel.length, true)}
    ${baru.length? `<div class="bez mt-s"><div class="card list b2-list">${baru.map(x=>b2Tx(h, x)).join('')}</div></div>
      <button class="btn line block mt-s b2-semua" data-a="kas-buka" data-v="">${ic('note')} Lihat semua catatan</button>`
      : `<div class="card empty mt-s">Belum ada catatan. Pengeluaran dicatat lewat tombol kuning, iuran di tab Iuran.</div>`}`;
}
/* baris "Terakhir dicatat": foto pencatat + lencana kategori, judul, kategori · kapan, nominal berwarna */
function b2Tx(h, x){
  const kel = x.jenis==='keluar', m = !kel && h.members.find(y=>String(y.id)===String(x.memberId));
  const pencatat = h.members.find(y=>y.nama===x.dicatatOleh);
  const judul = kel || x.jenis==='infaq' || x.jenis==='lain'? x.deskripsi : 'Iuran '+(m? m.nama : 'penghuni');
  const aksi = kel? `data-a="edit" data-id="${x.id}"` : x.jenis==='lain'? `data-a="lain-hapus" data-id="${esc(x.id)}"` : `data-a="kas-iuran" data-id="${esc(x.memberId)}" data-v="${esc(x.period)}"`;
  const kapan = x.tanggal===today()? 'hari ini' : x.tanggal===dShift(today(), -1)? 'kemarin' : dLabel(x.tanggal).replace(/ \d{4}$/, '');
  return `<button class="b2-row b2-tx${kel? '' : ' masuk'}" ${aksi}${kel? ` style="${katVars(x.kategori)}"` : ''}>
    <span class="b2-who">${pencatat? avatar(pencatat) : `<span class="b2-ti">${ic('user')}</span>`}<i class="b2-kat">${ic(kel? katIcon(x.kategori) : x.jenis==='infaq'? 'gift' : x.jenis==='lain'? 'plus' : 'coins')}</i></span>
    <span class="bd"><b translate="no">${esc(judul)}</b><small>${esc(x.dicatatOleh||'—')} · ${kel? esc(x.kategori)+' · ' : ''}${kapan}</small></span>
    <span class="b2-amt">${kel? '−' : '+'}${nf.format(x.nominal)}</span></button>`;
}
/* "Untukmu hari ini": dua kartu berwarna berdampingan: iuranku (kuning) dan tugasku (hijau) */
function untukmu(h, me){
  const m = me && h.members.find(x=>x.nama===me); if(!m || !h.hasProfil) return '';
  const p = thisPeriod(), bill = r2(tagihanOf(h, m)), paid = r2(paidOf(h, m.id, p)), sisa = sisaBulan(h,m,p).n;
  const kartu = [];
  if(bill){
    const tg = tunggakanOf(h, m, p), semua = r2(sisa + tg.total);
    const pct = Math.max(0,1-sisa/bill), C = 94.25, lunas = semua <= 0;
    kartu.push(`<div class="b2-tile iur ${lunas?'beres':paid>0||tg.total?'cicil':''}" data-a="tab" data-v="iuran" role="button" tabindex="0" aria-label="Buka iuran semua penghuni">
      <div class="b2-tt"><span>Iuranmu ${bln3(+p.slice(5)-1)}</span>
        <svg class="b2-ring" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15" fill="none" stroke="rgba(0,0,0,.08)" stroke-width="4.5"/>
        <circle cx="18" cy="18" r="15" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="${(pct*C).toFixed(1)} ${C}" transform="rotate(-90 18 18)"/></svg></div>
      <b class="b2-num">${lunas? 'Lunas' : nf.format(semua)}</b>
      <small>${lunas? 'Bulan ini sudah beres' : `EGP lagi${paid>0? ' · nyicil' : ''}`}</small>
      ${tg.total? `<small class="b2-tung">Termasuk tunggakan ${tungTeks(tg)}</small>` : ''}
      <button class="b2-tbtn" data-a="iuran-ku" data-id="${m.id}">${lunas? 'Rincian' : tg.list.length? 'Bayar '+bln3p(tg.list[0].p) : 'Bayar'}</button></div>`);
  }
  const list = tugasOrang(h, me);
  if(list.length){
    const belum = list.filter(x=>!x.ok), nx = belum[0];
    kartu.push(`<button class="b2-tile tgs ${belum.length?'':'beres'}" data-a="tab" data-v="tugas" aria-label="Buka halaman tugas">
      <div class="b2-tt"><span>Tugasmu hari ini</span><span class="b2-pip">${list.map(x=>`<i class="${x.ok?'on':''}"></i>`).join('')}</span></div>
      <b class="b2-num">${list.length - belum.length}/${list.length}</b>
      <ul class="b2-tlist">${list.slice(0, 3).map(x=>`<li class="${x.ok?'on':''}" translate="no">${esc(x.t.t)}</li>`).join('')}${list.length>3? `<li class="lagi">+${list.length-3} lagi</li>` : ''}</ul></button>`);
  }
  return kartu.length? `<div class="b2-tiles ${kartu.length===1?'satu':''}">${kartu.join('')}</div>` : '';
}
/* satu kartu hijau: saldo + bar anggaran tipis */
function kasCard(h){
  const p = thisPeriod(), s = r2(saldo(h)), ang = h.tarif.anggaran, pakai = r2(keluar(h, p));
  return `<section class="b2-kas" aria-label="Kas rumah">
    <span class="lbl">Kas rumah</span><span class="b2-bln">${pLabel(p).split(' ')[0]}</span>
    <div class="b2-saldo ${s<0?'minus':''}">${s<0?'−':''}${nf.format(Math.abs(s))}<small>EGP</small></div>
    <button class="b2-ang" data-a="sheet" data-v="anggaran">${ang
      ? `<span class="b2-bar" aria-hidden="true"><i style="width:${Math.min(100, Math.round(pakai / ang * 100))}%" class="${pakai>ang?'lewat':''}"></i></span>
         <span class="b2-angt">Anggaran ${bln3(+p.slice(5)-1)} ${nf.format(ang)} · terpakai ${nf.format(pakai)}</span>`
      : `<span class="b2-angt">Atur anggaran bulanan ›</span>`}</button>  </section>`;
}
/* kartu iuran bulan ini di Home: ketuk untuk membuka halaman Iuran */
function iuranRingkas(h){
  const p = thisPeriod(), ms = aktifDi(h, p); if(!ms.length) return '';
  const lunas = ms.filter(m=>statusOf(h,m,p)==='lunas'), cicil = ms.filter(m=>statusOf(h,m,p)==='kurang').length, inf = infaqOrang(p);
  return `<div class="sec"><h2>Iuran ${pLabel(p)}</h2></div>
    <button class="rank iur-ring" data-a="tab" data-v="iuran" aria-label="Buka halaman iuran">
      <span class="stack">${(lunas.length? lunas : ms).slice(0,3).map(m=>avatar(m)).join('')}</span>
      <span class="sp"><b>${lunas.length} dari ${ms.length} sudah bayar${cicil? ` · ${cicil} nyicil` : ''}</b><small>Terkumpul +${egp(terkumpul(h,p))}${inf? ` · infaq +${egp(inf)}` : ''}</small>
        ${(()=>{ const n = ms.filter(m=>tunggakanOf(h, m, p).total>0).length; return n? `<small class="iur-kat">${n} orang masih punya tunggakan bulan lalu</small>` : ''; })()}
        ${(()=>{ if(!ALOK_OK) return ''; const b = katRumah(h, p).filter(r=>r.st!=='lunas'); return b.length? `<small class="iur-kat">Belum lunas: ${b.slice(0,3).map(r=>esc(r.nama.replace(' (sewa)',''))+' '+nf.format(r.sisa)).join(' · ')}</small>` : ''; })()}
        <span class="xpl"><i style="transform:scaleX(${(lunas.length/ms.length).toFixed(3)})"></i></span></span>
      ${ic('right')}</button>`;
}
/* avatar di pojok Beranda: sama dengan yang dipilih di profil (tab Iuran), bukan hanya inisial */
function avatarAku(h, me){
  const m = me && h.members.find(x=>x.nama===me), a = m && m.profil.avatar && AVATAR[m.profil.avatar];
  const lbl = m && h.hasProfil? 'data-a="profil-ku" aria-label="Edit profil saya"' : 'data-a="ganti-aku" aria-label="Ganti nama pemakai"';
  const dot = m ? (h.hasProfil? `<i class="ava-edit" aria-hidden="true">${ic('edit')}</i>` : '<i class="dot-on" aria-hidden="true"></i>') : '';
  if(a) return `<button class="ava me img" ${lbl}><img src="${a.src}" alt="">${dot}</button>`;
  if(m){ const [bg, fg] = AVA_WARNA[warnaIdx(m.profil.warna, m.nama)]; return `<button class="ava me" style="background:${bg};color:${fg}" ${lbl}>${esc(initials(me))}${dot}</button>`; }
  return `<button class="ava me" ${lbl}>${me? esc(initials(me)) : ic('user')}</button>`;
}
/* ---------- kartu tugas: depan foto & nama, belakang daftar tanggung jawab ---------- */
/* ---------- pengingat tugas tanpa server: kartu "Tugasmu", pesan grup WhatsApp, file kalender (.ics) ---------- */
const tugasOrang = (h, nama) => { const m = aktif(h).find(x=>x.nama===nama); if(!m) return [];
  const tetap = m.profil.tugas.map((t,k)=>({m, t, k, ok:!!tugasSelesai(m.nama, t)}));
  const gilir = giliranHariIni(h).map(g=>({m, t:g, g, ok:!!giliranSelesai(g)}));   // jadwal rumah hari ini tampil untuk semua
  return tetap.concat(gilir); };
const sisaTugasku = h => { const me = getMe(); return (h && h.hasProfil && me) ? tugasOrang(h, me).filter(x=>!x.ok).length : 0; };

/* B3: kartu di Beranda, hanya tugas milik nama yang dipakai di HP ini */
function tugasku(h, me){
  if(!h.hasProfil || !me) return '';
  const list = tugasOrang(h, me); if(!list.length) return '';
  const sisa = list.filter(x=>!x.ok).length;
  return `<section class="card tugasku ${sisa?'':'beres'}" aria-label="Tugasmu hari ini">
    <header class="tk-hd">
      <b>Tugasmu hari ini</b>
      ${sisa? `<span class="tk-st">${sisa} belum</span>` : `<span class="tk-st ok">${ic('check')} Beres</span>`}
    </header>
    <ul class="tk-list">${list.map(({m,t,k,ok,g})=>`<li><button class="tk-row ${ok?'on':''}${!g && m && getMe() && m.nama!==getMe()? ' bukan' : ''}" ${g? `data-a="giliran-done" data-v="${esc(g.id)}"` : `data-a="tugas-done" data-id="${m.id}" data-v="${k}"`} role="checkbox" aria-checked="${ok}">
      <span class="cb" aria-hidden="true">${ic('check')}</span>
      <span class="tk-tx"><span class="tk-nm" translate="no">${esc(t.t)}</span><small>${g? 'Jadwal rumah · '+esc(jadwalTeks(g)) : FREQ[t.f]}${ok?' · selesai':''}</small></span></button></li>`).join('')}</ul>
    <button class="tk-kal" data-a="tugas-ics"><span class="tk-kal-ic">${ic('clock')}</span>
      <span class="tk-tx"><b>Ingatkan lewat Kalender HP</b><small>Notifikasi tetap muncul walau Igarin ditutup</small></span>${ic('right')}</button>
  </section>`;
}
/* lembar kalender: jelaskan dulu cara kerjanya, baru unduh */
/* iOS Safari tidak punya beforeinstallprompt: pengguna dituntun manual lewat menu Bagikan */
const iOSSafari = () => /iP(hone|ad|od)/.test(navigator.userAgent) && !window.MSStream;
function vPasang(){
  const luar = inAppBrowser(), ios = iOSSafari();
  const langkah = arr => `<div class="pasang-steps">${arr.map((x, i)=>`<div class="ps-row"><b>${i+1}</b><span>${x}</span></div>`).join('')}</div>`;
  const android = `<div class="ps-card"><h3>Android <small>Chrome</small></h3>${langkah([
    'Buka <b>igarin.app</b> di Chrome',
    'Ketuk menu <b>⋮</b> di pojok kanan atas',
    'Pilih <b>Pasang aplikasi</b> (atau <b>Tambahkan ke layar utama</b>), lalu ketuk <b>Pasang</b>'])}</div>`;
  const iphone = `<div class="ps-card"><h3>iPhone <small>Safari</small></h3>${langkah([
    'Buka <b>igarin.app</b> di <b>Safari</b> (bukan Chrome)',
    `Ketuk tombol <b>Bagikan</b> ${ic('up')} di bar bawah`,
    'Gulir, pilih <b>Tambah ke Layar Utama</b>',
    'Ketuk <b>Tambah</b> di pojok kanan atas'])}</div>`;
  return sheet('Pasang Igarin', `
    <div class="pasang-ic">${LOGO}</div>
    <p class="muted center" style="margin:2px 0 14px">Buka dari layar utama HP, seperti app biasa.</p>
    ${luar? `<p class="center" style="font-weight:700;margin:0 0 12px">Kamu lagi di dalam ${luar}. Buka dulu di ${ios? 'Safari' : 'Chrome'}: ketuk <b>⋯</b> / <b>⋮</b>, lalu <b>Buka di browser</b>.</p>
        ${ios? '' : `<a class="btn gold block mb" data-a="pasang-chrome" href="intent://${location.host}${location.pathname}#Intent;scheme=https;package=com.android.chrome;end">${ic('right')} Buka di Chrome</a>`}` : ''}
    ${!luar && PWA_PROMPT? `<button class="btn gold block mb" data-a="pasang-go">${ic('download')} Pasang sekarang</button>` : ''}
    ${ios? iphone + android : android + iphone}
    ${S.sheet && S.sheet.auto? `<button class="btn line block mt-s" data-a="close">Nanti saja</button>` : ''}`);
}
function vBawaDemo(){
  const c = S.pulihDemo, r = c.ringkas || {};
  const baris = [['Penghuni', r.members||0], ['Iuran tercatat', r.payments||0], ['Pengeluaran', r.expenses||0], ['Tata tertib', r.house_rules||0], ['Tugas selesai', r.task_done||0]];
  return sheet('Lanjutkan dari rumah percobaan?', `
    <div class="warn-ic" style="background:var(--gold-pale);color:var(--bronze-ink)">${ic('upload')}</div>
    <p class="center" style="font-weight:700">Kamu sudah mengisi rumah percobaan</p>
    <p class="muted center" style="margin:4px 0 16px">Mau lanjutkan data itu di rumah barumu, atau mulai dari rumah kosong?</p>
    <div class="bill">${baris.map(([k,v])=>`<div class="brow"><span>${k}</span><b>${v}</b></div>`).join('')}</div>
    <div id="err-f" class="err mt-s" hidden></div>
    <button class="btn gold block mt" data-a="bawa-demo-ya">${ic('check')} Ya, pakai data ini</button>
    <button class="btn line block mt-s" data-a="bawa-demo-tidak">Mulai dari rumah kosong</button>`);
}
function vKalender(){
  const h = house(), list = tugasOrang(h, getMe()), o = kalOpsi(), ada = f => list.some(x=>x.t.f===f);
  return sheet('Pengingat di kalender', `
    <p class="muted" style="margin:0 2px 14px">Tugasmu dimasukkan ke Kalender HP sebagai jadwal berulang dengan alarm.</p>
    <div class="kal-set card">
      <div class="kal-row"><label for="tk-jam">Jam pengingat</label><input id="tk-jam" class="in" type="time" value="${esc(o.jam)}"></div>
      ${ada('harian')? `<div class="kal-row"><label for="tk-mulai">Tugas harian mulai</label><input id="tk-mulai" class="in" type="date" min="${today()}" value="${esc(o.mulai)}"></div>` : ''}
      ${ada('mingguan')? `<div class="kal-row col"><label>Tugas mingguan tiap hari</label>
        <div class="kal-hari" role="radiogroup" aria-label="Tugas mingguan tiap hari">${[1,2,3,4,5,6,0].map(i=>`<button class="${o.hari===i?'on':''}" data-a="kal-hari" data-v="${i}" role="radio" aria-checked="${o.hari===i}">${HARI[i]}</button>`).join('')}</div></div>` : ''}
      ${ada('bulanan')? `<div class="kal-row"><label for="tk-tgl">Tugas bulanan tiap tanggal</label><select id="tk-tgl" class="in">${Array.from({length:28}, (_, i)=>i+1).map(n=>`<option value="${n}" ${o.tgl===n?'selected':''}>${n}</option>`).join('')}</select></div>` : ''}
    </div>
    <p class="kal-hd">Sebelum menambahkan</p>
    <ul class="kal-info">
      <li><span class="kal-ic">${ic('refresh')}</span><span><b>Kalau tugas diubah</b><small>Unduh file kalender lagi. Di sebagian HP, jadwal lama harus dihapus manual dulu supaya tidak dobel.</small></span></li>
    </ul>
    <button class="btn gold block mt" data-a="tugas-ics-unduh">${ic('download')} Unduh file kalender</button>`);
}
const JAM_KEY = 'igarin:jam-ingat', KAL_KEY = 'igarin:kal-opsi';
const DEMO_BAWA_KEY = 'igarin:demo-bawa';   // snapshot rumah percobaan, dibawa ke rumah asli setelah aktivasi
const jamIngatSimpan = () => { try{ return sessionStore.getItem(JAM_KEY) || '07:00'; }catch(e){ return '07:00'; } };
/* pilihan pengingat: jam, tanggal mulai tugas harian, hari tugas mingguan, tanggal tugas bulanan (1–28 supaya ada di semua bulan) */
function kalOpsi(){
  if(S.kal) return S.kal;
  let o = {}; try{ o = JSON.parse(sessionStore.getItem(KAL_KEY) || '{}') || {}; }catch(e){}
  const d = new Date();
  return S.kal = {jam:o.jam || jamIngatSimpan(), mulai:today(),
    hari:Number.isInteger(o.hari) && o.hari>=0 && o.hari<=6 ? o.hari : d.getDay(),
    tgl:Number.isInteger(o.tgl) && o.tgl>=1 && o.tgl<=28 ? o.tgl : Math.min(28, d.getDate())};
}
function kalSync(){
  const o = kalOpsi(), g = id => document.querySelector('#layer #'+id);
  if(g('tk-jam') && g('tk-jam').value) o.jam = g('tk-jam').value;
  if(g('tk-mulai') && g('tk-mulai').value) o.mulai = g('tk-mulai').value;
  if(g('tk-tgl')) o.tgl = +g('tk-tgl').value || o.tgl;
  return o;
}

/* B2: pesan pengingat untuk grup WhatsApp rumah */
function pesanTugasGrup(h){
  const baris = [], td = today(); let sisa = 0, total = 0;
  aktif(h).forEach(m=>{
    const tg = m.profil.tugas; if(!tg.length) return;
    const isi = tg.map(t=>{ const ok = !!tugasSelesai(m.nama, t); total++; if(!ok) sisa++; return (ok?'✅ ':'⬜ ') + t.t + (t.f==='harian'? '' : ' ('+(t.f==='mingguan'?'pekan ini':'bulan ini')+')'); });
    baris.push('*' + m.nama + '*', ...isi.map(x=>'   ' + x));
  });
  const gl = giliranHariIni(h);
  if(gl.length){
    baris.push('', '*🔁 Jadwal rumah hari ini*');
    gl.forEach(g=>{ const ok = !!giliranSelesai(g); total++; if(!ok) sisa++; baris.push('   ' + (ok?'✅ ':'⬜ ') + g.t); });
  }
  return ['📋 Tugas rumah – ' + h.nama, dLabel(td), '', ...baris, '',
    sisa ? '⏳ Belum selesai: ' + sisa + ' dari ' + total + ' tugas' : '🎉 Semua tugas sudah selesai!',
    'Centang yang sudah beres di Igarin ya 🙏'].join('\n');
}

/* B1: file kalender berisi tugas berulang + alarm, jalan offline di iPhone & Android */
function icsTeks(x){ return String(x).replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\n/g,'\\n'); }
const HARI_ICS = ['SU','MO','TU','WE','TH','FR','SA'];
/* tanggal pertama jadwal: mingguan = hari terpilih berikutnya, bulanan = tanggal terpilih berikutnya */
function mulaiIcs(f, o){
  const td = today();
  if(f==='mingguan') return dShift(td, (o.hari - new Date().getDay() + 7) % 7);
  if(f==='bulanan'){ const p = thisPeriod(), s = p + '-' + String(o.tgl).padStart(2,'0'); return s >= td ? s : pShift(p,1) + s.slice(7); }
  return o.mulai && o.mulai >= td ? o.mulai : td;
}
function buatIcs(h, nama, o){
  const [hh, mm] = (o.jam||'07:00').split(':');
  const cap = new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+Z$/,'Z');
  const RR = {harian:'FREQ=DAILY', mingguan:'FREQ=WEEKLY;BYDAY=' + HARI_ICS[o.hari], bulanan:'FREQ=MONTHLY;BYMONTHDAY=' + o.tgl};
  const ev = tugasOrang(h, nama).filter(x=>!x.g).map(({t}, i)=>[
    'BEGIN:VEVENT',
    'UID:igarin-' + h.id + '-' + encodeURIComponent(nama).replace(/%/g,'') + '-' + i + '@igarin.app',
    'DTSTAMP:' + cap, 'DTSTART:' + mulaiIcs(t.f, o).replace(/-/g,'') + 'T' + hh + mm + '00', 'DURATION:PT15M', 'RRULE:' + RR[t.f],
    'SUMMARY:' + icsTeks('🧹 ' + t.t),
    'DESCRIPTION:' + icsTeks('Tugas rumah ' + h.nama + ' · ' + FREQ[t.f] + '. Centang di Igarin kalau sudah selesai.'),
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsTeks(t.t), 'TRIGGER:PT0M', 'END:VALARM',
    'END:VEVENT'].join('\r\n'));
  const evG = h.tarif.giliran.map(g=>({g, mulai:jadwalBerikut(g)})).filter(x=>x.mulai).map(({g, mulai})=>[
    'BEGIN:VEVENT',
    'UID:igarin-' + h.id + '-jadwal-' + String(g.id).replace(/[^a-zA-Z0-9-]/g,'') + '@igarin.app',
    'DTSTAMP:' + cap, 'DTSTART:' + mulai.replace(/-/g,'') + 'T' + hh + mm + '00', 'DURATION:PT15M',
    'RRULE:' + (g.pola==='harian'? 'FREQ=DAILY' : g.pola==='pekan'? 'FREQ=WEEKLY;BYDAY=' + g.hari.map(x=>HARI_ICS[x]).join(',') : 'FREQ=MONTHLY;BYMONTHDAY=' + g.tgl.join(',')),
    'SUMMARY:' + icsTeks('🔁 ' + g.t),
    'DESCRIPTION:' + icsTeks('Jadwal rumah ' + h.nama + ' · ' + jadwalTeks(g) + '. Centang di Igarin kalau sudah selesai.'),
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsTeks(g.t), 'TRIGGER:PT0M', 'END:VALARM',
    'END:VEVENT'].join('\r\n'));
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Igarin//Tugas rumah//ID','CALSCALE:GREGORIAN','METHOD:PUBLISH',
    'X-WR-CALNAME:' + icsTeks('Tugas ' + nama + ' · Igarin'), ...ev, ...evG, 'END:VCALENDAR'].join('\r\n');
}

/* tab Tugas: dua jenis. Tetap = satu orang (profil penghuni), Bergilir = berulang di hari/tanggal pilihan */
function vTugas(){
  const h = house(), me = getMe();
  const adaTugas = aktif(h).some(m=>m.profil.tugas.length) || h.tarif.giliran.length;
  if(!h.hasProfil) return `<header class="tbar"><h1 class="kiri">Tugas rumah</h1></header>${noticeMigrasi()}`;
  const aku = h.members.find(m=>m.nama===me);
  return `<header class="tbar"><h1 class="kiri">Tugas rumah</h1>
      ${adaTugas? `<button class="btn soft sm" data-a="tugas-wa">${ic('send')} Ingatkan grup</button>` : ''}</header>
    ${!EXTRA.doneOk? noticeExtra() : ''}
    ${progresRumah(h)}
    ${(tk=>tk? `<div class="bez">${tk}</div>` : '')(tugasku(h, me)) || (aku? `<section class="card tg-kosong"><b>Kamu belum punya tugas</b><small>Pilih tugas yang jadi tanggung jawabmu, mis. buang sampah atau cuci piring.</small>
        <button class="btn gold sm" data-a="sheet" data-v="member" data-id="${aku.id}">${ic('plus')} Tambah tugasku</button></section>` : '')}
    ${aku && aku.profil.tugas.length? `<button class="tg-atur" data-a="sheet" data-v="member" data-id="${aku.id}">${ic('edit')} Ubah tugasku</button>` : ''}
    ${tugasLain(h, me)}
    ${jadwalRumah(h)}
    ${poinRingkas(h)}`;
}
/* progres rumah hari ini: semua tugas penghuni + jadwal rumah yang jatuh hari ini, dan foto tiap penghuni (centang = beres) */
function tugasRumahHariIni(h){
  const td = today(), orang = aktif(h).filter(m=>m.profil.tugas.length).map(m=>{
    const tg = m.profil.tugas, sisa = tg.filter(x=>!tugasSelesai(m.nama, x));
    return {m, tg, sisa};
  });
  const jd = h.tarif.giliran.filter(g=>jadwalKena(g, td)), jdOk = jd.filter(g=>giliranSelesai(g)).length;
  const total = orang.reduce((a,o)=>a + o.tg.length, 0) + jd.length, beres = orang.reduce((a,o)=>a + o.tg.length - o.sisa.length, 0) + jdOk;
  return {orang, total, beres};
}
function progresRumah(h){
  const {orang, total, beres} = tugasRumahHariIni(h);
  if(!total) return '';
  const K = 94.25, isi = (beres / total * K).toFixed(1);
  return `<section class="tp-kartu" aria-label="Progres tugas rumah hari ini">
    <svg class="tp-ring" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15" class="tp-bg"/><circle cx="18" cy="18" r="15" class="tp-isi" stroke-dasharray="${isi} ${K}" transform="rotate(-90 18 18)"/></svg>
    <div class="tp-tx"><small>Rumah hari ini</small><b>${beres===total? 'Semua beres' : beres+'/'+total+' beres'}</b>${beres===total? '' : `<em class="tp-sisa">${total-beres} tugas lagi</em>`}
      <div class="tp-avs">${orang.map(o=>`<span class="tp-av ${o.sisa.length? 'belum' : 'ok'}" title="${esc(o.m.nama)}">${avatar(o.m,'sm')}${o.sisa.length? '' : '<i>'+ic('check')+'</i>'}</span>`).join('')}</div></div>
  </section>`;
}
/* penghuni lain: satu baris per orang, tugasnya langsung terlihat (hanya dilihat — yang mencentang pemiliknya) */
function tugasLain(h, me){
  const ms = aktif(h).filter(m=>m.nama!==me);
  if(!ms.length) return '';
  return `<div class="sec"><h2>Penghuni lain</h2><span class="tiny">dicentang masing-masing</span></div>
    <div class="bez"><div class="card list tg-lain">${ms.map(m=>{
      const tg = m.profil.tugas, beres = tg.filter(x=>tugasSelesai(m.nama, x)).length, full = tg.length && beres===tg.length;
      return `<div class="tg-org">
        <div class="tg-org-hd">${avatar(m,'sm')}<div class="tg-nm"><b>${esc(m.nama)}</b>${tg.length? `<span class="tg-seg" aria-hidden="true">${tg.map(x=>`<i class="${tugasSelesai(m.nama, x)?'on':''}"></i>`).join('')}</span>` : ''}</div>
          <span class="tg-n ${full?'ok':''}">${tg.length? (full? ic('check')+' Beres' : beres+'/'+tg.length) : '—'}</span></div>
        ${tg.length? `<ul class="tg-mini">${tg.map(x=>{ const ok = !!tugasSelesai(m.nama, x);
          return `<li class="${ok?'ok':''}"><span class="cb" aria-hidden="true">${ic('check')}</span><span translate="no">${esc(x.t)}</span></li>`; }).join('')}</ul>`
          : '<p class="tiny tg-none">Belum memilih tugas</p>'}
      </div>`; }).join('')}</div></div>`;
}
/* jadwal rumah (tugas bergilir): siapa pun boleh mengerjakan yang jadwalnya hari ini */
function jadwalRumah(h){
  const list = h.tarif.giliran, td = today();
  return `<div class="sec"><h2>Jadwal rumah</h2><span class="tiny">siapa pun boleh · +${POIN.tugas} XP</span></div>
    ${list.length? `<div class="bez"><div class="card list">${list.map(g=>{
      const kena = jadwalKena(g, td), row = giliranSelesai(g), ok = !!row, nx = jadwalBerikut(g, dShift(td, 1));
      const ket = kena? (ok? 'Selesai · '+esc(row.nama) : 'Hari ini · belum dikerjakan') : nx? 'Berikutnya '+esc(hariTgl(nx)) : esc(jadwalTeks(g));
      return `<div class="tg-jd">
        ${kena? `<button class="tk-row sp ${ok?'on':''}" data-a="giliran-done" data-v="${esc(g.id)}" role="checkbox" aria-checked="${ok}">
            <span class="cb" aria-hidden="true">${ic('check')}</span>` : `<div class="tk-row sp tg-nanti"><span class="cb nanti" aria-hidden="true">${ic('clock')}</span>`}
          <span class="tk-tx"><span class="tk-nm" translate="no">${esc(g.t)}</span><small>${esc(jadwalTeks(g))} · ${ket}</small></span>${kena? '</button>' : '</div>'}
        <button class="icb" data-a="gl-edit" data-v="${esc(g.id)}" aria-label="Atur jadwal ${esc(g.t)}">${ic('edit')}</button>
      </div>`; }).join('')}</div></div>`
      : `<div class="card empty">Belum ada jadwal rumah.<br><span class="tiny">Contoh: bersihkan kulkas tiap tanggal 1, cuci karpet tiap Jumat.</span></div>`}
    <button class="btn soft block mt-s" data-a="gl-edit" data-v="">${ic('plus')} Tambah jadwal rumah</button>`;
}
/* lembar atur tugas bergilir: pilih pola, lalu hari (Sabtu–Jumat) atau tanggal (1–31) */
function syncGForm(){
  const f = S.gform; if(!f || !document.getElementById('g-t')) return;
  f.t = val('g-t');
}
function vGiliran(){
  const f = S.gform, nx = jadwalBerikut(f);
  return sheet(f.id? 'Atur jadwal rumah' : 'Jadwal rumah baru', `
    <label class="f"><span>Nama tugas</span><input id="g-t" class="in" value="${esc(f.t)}" placeholder="Mis. Bersihkan kulkas" autocomplete="off" enterkeyhint="done"></label>
    <div class="sec" style="margin:6px 2px 10px"><h2>Diulang</h2></div>
    <div class="seg soft" role="radiogroup" aria-label="Pola ulang">${[['harian','Setiap hari'],['pekan','Hari tertentu'],['bulan','Tanggal tertentu']].map(([k,l])=>
      `<button class="${f.pola===k?'on':''}" data-a="gf-pola" data-v="${k}" role="radio" aria-checked="${f.pola===k}">${l}</button>`).join('')}</div>
    ${f.pola==='pekan'? `<div class="gl-hari mt">${URUT_HARI.map(x=>`<button class="chip ${f.hari.includes(x)?'on':''}" data-a="gf-hari" data-v="${x}" aria-pressed="${f.hari.includes(x)}">${HARI_PANJANG[x]}</button>`).join('')}</div>` : ''}
    ${f.pola==='bulan'? `<div class="gl-tgl mt">${Array.from({length:31}, (_, i)=>i+1).map(n=>`<button class="${f.tgl.includes(n)?'on':''}" data-a="gf-tgl" data-v="${n}" aria-pressed="${f.tgl.includes(n)}">${n}</button>`).join('')}</div>
      <p class="tiny mt-s">Tanggal 29–31 di bulan yang lebih pendek pindah ke hari terakhir bulan itu.</p>` : ''}
    <p class="gl-next mt">${esc(jadwalTeks(f))}${nx? ` · berikutnya <b>${esc(hariTgl(nx))}</b>` : ''}</p>
    <div id="err-f" class="err" hidden></div>
    <button class="btn gold block mt" data-a="gf-simpan">${ic('check')} Simpan</button>
    ${f.id? `<button class="btn line block mt-s" data-a="gf-hapus">${ic('trash')} Hapus jadwal ini</button>` : ''}`);
}
/* ---------- tren: nilai per periode (bukan akumulasi) -> hemat = garis turun ---------- */
function trendData(h){
  const t = today(), D = dailyTotals(h);
  if(S.range==='minggu'){
    const days = Array.from({length:7}, (_,i)=>dShift(t, i-6));
    const s1 = days.map(d=>D[d]||0), s2 = days.map(d=>D[dShift(d,-7)]||0);
    return { judul:'Total 7 hari terakhir', tot:s1.reduce((a,b)=>a+b,0), s1, s2, n:7,
      labels:days.map(d=>HARI[new Date(d+'T00:00:00').getDay()]), tips:days.map(dRel), l1:'Belanja rutin per hari', l2:'Minggu lalu' };
  }
  if(S.range==='tahun'){
    const months = Array.from({length:12}, (_,i)=>pShift(thisPeriod(), i-11)), s1 = months.map(m=>keluar(h,m));
    return { judul:'Total 12 bulan', tot:s1.reduce((a,b)=>a+b,0), s1, s2:null, n:12,
      labels:months.map(m=>bln1(+m.slice(5)-1)), tips:months.map(pShort), l1:'Total per bulan' };
  }
  const p = thisPeriod(), pp = pShift(p,-1), upto = +t.slice(8), n = Math.max(daysIn(p), daysIn(pp));
  const s1 = Array.from({length:upto}, (_,i)=>rolling(h, p+'-'+String(i+1).padStart(2,'0')));
  const s2 = Array.from({length:daysIn(pp)}, (_,i)=>rolling(h, pp+'-'+String(i+1).padStart(2,'0')));
  return { judul:'Total '+pLabel(p), tot:keluar(h,p), s1, s2, n, labels:['1','8','15','22',String(daysIn(p))],
    tips:s1.map((_,i)=>`${i+1} ${bln3(+p.slice(5)-1)}`), l1:'Rata-rata belanja rutin 7 hari', l2:'Bulan lalu' };
}
/* arah tren: periode ini dibanding periode sebelumnya (hari yang sama), atau 3 bulan terakhir vs 3 bulan sebelumnya */
function trendDir(sd){
  const s = sd.s1, avg = a => a.length ? a.reduce((x,y)=>x+y,0)/a.length : 0;
  let a, b, vs;
  if(sd.s2){ a = avg(sd.s2.slice(0, s.length)); b = avg(s); vs = 'belanja rutin vs ' + (S.range==='minggu' ? 'minggu lalu' : 'bulan lalu'); }
  else { const lalu = s.slice(0,-1).filter(v=>v>0); b = lalu.pop(); a = avg(lalu); vs = 'bulan lalu vs rata-rata sebelumnya'; }   // tahun: bulan penuh terakhir
  if(!a || !b) return {cls:'soft', icon:'arrow', label:'Belum cukup data', vs:''};
  const p = Math.round((b-a)/a*100);
  if(p <= -3) return {cls:'down', icon:'down', label:`${-p}% lebih hemat`, vs};
  if(p >= 3) return {cls:'up', icon:'up', label:`${p}% lebih boros`, vs};
  return {cls:'soft', icon:'arrow', label:'Stabil', vs};
}
let CH = null;   // grafik yang sedang tampil, dipakai untuk geser tooltip
function lineChart(sd){
  const max = Math.max(1, ...sd.s1);
  const X = i => 3 + i/Math.max(1, sd.n-1)*94, Y = v => 30 + (1 - v/max)*128;
  const path = s => smooth(s.map((v,i)=>[X(i), Y(v)]));
  const d1 = path(sd.s1), last = sd.s1.length-1;
  CH = { ...sd, X, Y, idx:last };
  return `<div class="chart" id="chart" role="img" aria-label="Grafik ${esc(sd.l1)}">
    <svg viewBox="0 0 100 170" preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id="gf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFCC33" stop-opacity=".45"/><stop offset="1" stop-color="#FFCC33" stop-opacity="0"/></linearGradient></defs>
      ${[30,94,158].map(y=>`<line x1="0" x2="100" y1="${y}" y2="${y}" style="stroke:var(--line)" stroke-dasharray="3 4" vector-effect="non-scaling-stroke"/>`).join('')}
      ${last>0? `<path d="${d1} L${X(last).toFixed(2)},170 L${X(0).toFixed(2)},170 Z" fill="url(#gf)"/>` : ''}
      <path d="${d1}" fill="none" style="stroke:var(--forest)" stroke-width="3" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
    </svg>
    <span class="vl"></span><span class="cdot"></span><span class="tip"></span>
  </div>
  <div class="xlab">${sd.labels.map(l=>`<span>${l}</span>`).join('')}</div>
  <div class="legend"><span><i style="background:var(--forest)"></i>${sd.l1}</span></div>`;
}
function paintTip(i){
  const el = document.getElementById('chart'); if(!el || !CH || !CH.s1.length) return;
  i = Math.max(0, Math.min(CH.s1.length-1, i)); CH.idx = i;
  const x = CH.X(i), y = CH.Y(CH.s1[i]);
  el.querySelector('.vl').style.left = x+'%';
  const dot = el.querySelector('.cdot'); dot.style.left = x+'%'; dot.style.top = y+'px';
  const tip = el.querySelector('.tip'); tip.style.left = Math.min(86, Math.max(14, x))+'%'; tip.style.top = y+'px';
  tip.textContent = `${CH.tips[i]} · ${nf0.format(CH.s1[i])}`;
}
function trendCard(h){
  const sd = trendData(h), dir = trendDir(sd);
  return `<div class="card">
    <div class="seg soft" role="tablist">${[['minggu','Minggu'],['bulan','Bulan'],['tahun','Tahun']].map(([k,l])=>
      `<button class="${S.range===k?'on':''}" data-a="range" data-v="${k}" role="tab" aria-selected="${S.range===k}">${l}</button>`).join('')}</div>
    <div class="row mt" style="align-items:flex-end">
      <div class="sp"><div class="tiny">${esc(sd.judul)}</div><div class="dsp">${nf.format(sd.tot)} <small>EGP</small></div></div>
      <div style="text-align:right"><span class="pill ${dir.cls}">${ic(dir.icon)} ${dir.label}</span>${dir.vs? `<div class="tiny" style="margin-top:3px">${dir.vs}</div>` : ''}</div>
    </div>
    ${lineChart(sd)}
  </div>`;
}

/* =====================================================================
   POIN, LEVEL & LENCANA — dihitung dari data yang sudah ada, tidak disimpan
   iuran lunas ≤ tgl 5 = 50 · lunas lewat tgl 5 = 25 · tugas selesai = 15
   ===================================================================== */
const POIN = {tugas:15};   // XP hanya dari tugas rumah; bayar iuran tidak menambah XP
const LEVELS = [[0,'Penghuni baru'],[150,'Anak rumah'],[400,'Tangan rajin'],[800,'Andalan dapur'],[1300,'Penjaga kas'],[2000,'Sesepuh rumah'],[3000,'Legenda rumah']];
function levelOf(xp){
  let i = 0; while(i < LEVELS.length-1 && xp >= LEVELS[i+1][0]) i++;
  const min = LEVELS[i][0], nx = LEVELS[i+1];
  return {i, no:i+1, nama:LEVELS[i][1], min, next:nx? nx[0] : null, nextNama:nx? nx[1] : '', pct:nx? Math.min(1, (xp-min)/(nx[0]-min)) : 1};
}
/* tugas dianggap selesai: harian = hari ini, mingguan = 7 hari terakhir, bulanan = bulan ini */
function tugasSelesai(nama, t){
  const n = String(nama).toLowerCase(), td = today();
  const dari = t.f==='harian'? td : t.f==='mingguan'? dShift(td,-6) : thisPeriod()+'-01';
  return EXTRA.done.find(x=>x.nama.toLowerCase()===n && x.tugas===t.t && x.tanggal>=dari && x.tanggal<=td) || null;
}
/* ---------- tugas bergilir: berulang di hari (Sabtu–Jumat) atau tanggal pilihan ---------- */
const hariKe = d => Math.floor(Date.parse(d+'T00:00:00Z')/864e5);
const HARI_PANJANG = ['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
const URUT_HARI = [6,0,1,2,3,4,5];   // pekan Masisir mulai Sabtu
const hariDari = d => new Date(d+'T00:00:00Z').getUTCDay();
const akhirBulan = d => new Date(Date.UTC(+d.slice(0,4), +d.slice(5,7), 0)).getUTCDate();
function jadwalKena(g, d){
  if(g.pola==='harian') return true;
  if(g.pola==='pekan') return g.hari.includes(hariDari(d));
  const n = +d.slice(8,10), akhir = akhirBulan(d);
  return g.tgl.some(t=> t===n || (t>akhir && n===akhir));   // tgl 29–31 di bulan pendek -> hari terakhir bulan itu
}
function jadwalBerikut(g, dari){ let d = dari || today(); for(let i=0; i<370; i++){ if(jadwalKena(g, d)) return d; d = dShift(d, 1); } return null; }
function jadwalTeks(g){
  if(g.pola==='harian') return 'Setiap hari';
  if(g.pola==='pekan') return g.hari.length? 'Tiap ' + URUT_HARI.filter(x=>g.hari.includes(x)).map(x=>HARI_PANJANG[x]).join(', ') : 'Belum pilih hari';
  return g.tgl.length? 'Tiap tanggal ' + g.tgl.join(', ') : 'Belum pilih tanggal';
}
const hariTgl = d => HARI_PANJANG[hariDari(d)] + ', ' + dLabel(d);
const giliranHariIni = h => h.tarif.giliran.filter(g=>jadwalKena(g, today()));
/* selesai = siapa pun sudah mencentangnya hari ini */
const giliranSelesai = g => EXTRA.done.find(x=>x.tugas===g.t && x.tanggal===today()) || null;
/* jumlah bulan beruntun (berakhir bulan ini atau bulan lalu) */
function beruntun(periods){
  const set = new Set(periods); let p = set.has(thisPeriod())? thisPeriod() : pShift(thisPeriod(),-1), n = 0;
  while(set.has(p)){ n++; p = pShift(p,-1); }
  return n;
}
const skorRumah = h => memo('skor', ()=>{
  const p = thisPeriod(), pLalu = pShift(p,-1), map = new Map();
  aktif(h).forEach(m=>map.set(m.nama.toLowerCase(), {m, xp:0, bulan:0, lalu:0, lunas:0, tugas:0, tepat:[], hari:new Set(), streak:0, juara:false}));
  const add = (nama, pts, per) => { const s = map.get(String(nama||'').toLowerCase()); if(!s) return null; s.xp += pts; if(per===p) s.bulan += pts; if(per===pLalu) s.lalu += pts; return s; };
  const seen = new Set();
  EXTRA.done.forEach(d=>{ const k = d.nama.toLowerCase()+'|'+d.tugas+'|'+d.tanggal; if(seen.has(k)) return; seen.add(k);
    const s = add(d.nama, POIN.tugas, d.tanggal.slice(0,7)); if(s){ s.tugas++; s.hari.add(d.tanggal); } });
  const list = [...map.values()];
  list.forEach(s=>{ let d = s.hari.has(today())? today() : dShift(today(),-1); while(s.hari.has(d)){ s.streak++; d = dShift(d,-1); } });
  const topLalu = Math.max(0, ...list.map(s=>s.lalu));
  list.forEach(s=>{ s.juara = topLalu > 0 && s.lalu===topLalu; });
  return { list, by: nama => map.get(String(nama||'').toLowerCase()) || null };
});
const peringkat = (h, key='bulan') => skorRumah(h).list.slice().sort((a,b)=>b[key]-a[key] || b.xp-a.xp || a.m.nama.localeCompare(b.m.nama));
const LENCANA = [
  {ic:'check',  nama:'Mulai rajin',     desc:'10 tugas rumah selesai',                prog:s=>[s.tugas, 10]},
  {ic:'flame',  nama:'Tujuh hari',      desc:'Ada tugas selesai 7 hari beruntun',     prog:s=>[s.streak, 7]},
  {ic:'flame',  nama:'Sebulan penuh',   desc:'Ada tugas selesai 30 hari beruntun',    prog:s=>[s.streak, 30]},
  {ic:'broom',  nama:'Tangan rajin',    desc:'40 tugas rumah selesai',                prog:s=>[s.tugas, 40]},
  {ic:'crown',  nama:'Juara bulan lalu', desc:'Poin terbanyak bulan lalu',            prog:s=>[s.juara?1:0, 1]},
  {ic:'trophy', nama:'Sesepuh',         desc:'Mencapai level 6',                      prog:s=>[levelOf(s.xp).no, 6]}
];
function misiRumah(h){
  const p = thisPeriod(), ms = aktifDi(h,p), sk = skorRumah(h), ang = h.tarif.anggaran, pakai = keluar(h,p), out = [];

  if(ang) out.push({ic:'target', nama:'Belanja di bawah anggaran', pct:Math.min(1, pakai/ang), done:false, warn:pakai>ang,
    teks: pakai<=ang? `terpakai ${nf0.format(pakai)} dari ${nf0.format(ang)}` : `lewat ${egp(r2(pakai-ang))}`});
  let target = 0; ms.forEach(m=>m.profil.tugas.forEach(t=>{ target += t.f==='harian'? 7 : t.f==='mingguan'? 1 : 0; }));
  h.tarif.giliran.forEach(g=>{ for(let i=0; i<7; i++) if(jadwalKena(g, dShift(today(), -i))) target++; });
  if(target){
    const dari = dShift(today(),-6), sel = new Set(EXTRA.done.filter(x=>x.tanggal>=dari).map(x=>x.nama+'|'+x.tugas+'|'+x.tanggal)).size;
    out.push({ic:'broom', nama:'Tugas rumah 7 hari terakhir', pct:Math.min(1, sel/target), done:sel>=target, teks:`${Math.min(sel,target)} dari ${target} tugas`});
  }
  return out;
}
const noticeExtra = () => `<div class="notice mt">${ic('alert')}<span>Centang tugas belum aktif di server. Jalankan <b>supabase-chat-poin.sql</b> sekali di Supabase.</span></div>`;
/* kartu kecil di beranda */
function poinRingkas(h){
  if(!h.hasProfil) return '';
  const urut = peringkat(h); if(!urut.length) return '';
  const saya = skorRumah(h).by(getMe()), L = saya && levelOf(saya.xp), rank = saya? urut.indexOf(saya)+1 : 0;
  return `<div class="sec"><h2>Poin bulan ini</h2></div>
    <button class="rank" data-a="page" data-v="poin" aria-label="Buka poin dan peringkat">
      <span class="stack">${urut.slice(0,3).map(s=>avatar(s.m)).join('')}</span>
      <span class="sp">${saya
        ? `<b>Kamu #${rank} · ${nf0.format(saya.bulan)} poin</b><small>Level ${L.no} · ${esc(L.nama)}</small><span class="xpl"><i style="transform:scaleX(${L.pct.toFixed(3)})"></i></span>`
        : `<b>${esc(urut[0].m.nama)} memimpin</b><small>${nf0.format(urut[0].bulan)} poin bulan ini</small>`}</span>
      ${saya? `<span class="streak ${saya.streak?'':'off'}" title="Hari beruntun menyelesaikan tugas">${ic('flame')}${saya.streak}</span>` : ic('right')}
    </button>`;
}
function vPoin(){
  const h = house(), sk = skorRumah(h), saya = sk.by(getMe()), mode = S.lb==='semua'? 'xp' : 'bulan';
  const urut = peringkat(h, mode), p = thisPeriod();
  const ringC = 2*Math.PI*42;
  let heroHtml;
  if(saya){
    const L = levelOf(saya.xp), rank = peringkat(h).indexOf(saya)+1;
    heroHtml = `<section class="hero">
      <div class="pat" data-px="0.1"></div><span class="ar ar-wm" lang="ar">نُقَاط</span>
      <div class="hin">
        <div class="lvl">
          <div class="ring"><svg viewBox="0 0 96 96" aria-hidden="true"><circle class="trk" cx="48" cy="48" r="42" fill="none" stroke-width="6"/>
            <circle class="val" cx="48" cy="48" r="42" fill="none" stroke-width="6" stroke-dasharray="${ringC.toFixed(2)}" style="stroke-dashoffset:${(ringC*(1-L.pct)).toFixed(2)};--c:${ringC.toFixed(2)}"/></svg>
            ${avatar(saya.m)}<span class="lvl-no" aria-label="Level ${L.no}">${L.no}</span></div>
          <div class="sp"><div class="lbl">${esc(saya.m.nama)} · Level ${L.no}</div><b class="lvl-nm">${esc(L.nama)}</b>
            <div class="lbl">${L.next? `${nf0.format(L.next - saya.xp)} XP lagi ke <b style="color:var(--gold)">${esc(L.nextNama)}</b>` : 'Level tertinggi di rumah'}</div></div>
        </div>
        <div class="xpbar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(L.pct*100)}"><i style="transform:scaleX(${L.pct.toFixed(3)})"></i></div>
      </div>
      <div class="strip s3">
        <div><small>Total XP</small><b>${nf0.format(saya.xp)}</b></div>
        <div><small>${BULAN[+p.slice(5)-1]}</small><b>${nf0.format(saya.bulan)} · #${rank}</b></div>
        <div><small>Beruntun</small><b>${saya.streak} hari</b></div>
      </div>
    </section>`;
  } else {
    heroHtml = `<div class="notice">${ic('user')}<span class="sp">Pilih namamu untuk melihat level & lencanamu.</span><button class="btn gold sm" data-a="ganti-aku">Pilih</button></div>`;
  }
  const top = urut.slice(0,3), kosong = !urut.some(s=>s[mode]>0);
  const pod = (s, r) => !s? `<div class="pod r${r} kosong"></div>` : `<div class="pod r${r}">
      ${r===1? ic('crown','i crown') : ''}${avatar(s.m, r===1?'lg':'')}<b>${esc(s.m.nama)}</b><small>${nf0.format(s[mode])} ${mode==='xp'?'XP':'poin'}</small>
      <div class="blok">${r===1? '<div class="pat ink"></div>' : ''}${r}</div></div>`;
  const misi = misiRumah(h);
  return `${tbar('Poin & peringkat', S.from||'beranda')}
    ${!EXTRA.doneOk? noticeExtra() : ''}
    ${heroHtml}

    <div class="sec"><h2>Papan peringkat</h2></div>
    <div class="card">
      <div class="seg soft" role="tablist">${[['bulan','Bulan ini'],['semua','Sepanjang waktu']].map(([k,l])=>{ const on = (S.lb||'bulan')===k;
        return `<button class="${on?'on':''}" data-a="lb" data-v="${k}" role="tab" aria-selected="${on}">${l}</button>`; }).join('')}</div>
      ${kosong? `<div class="empty">Belum ada poin${mode==='bulan'?' bulan ini':''}. Centang tugas yang selesai untuk mulai.</div>`
      : `<div class="podium">${pod(top[1],2)}${pod(top[0],1)}${pod(top[2],3)}</div>
        ${urut.length>3? `<div class="mt-s">${urut.slice(3).map((s,i)=>`<div class="lbr ${s===saya?'me':''}"><span class="no">${i+4}</span>${avatar(s.m,'sm')}
          <span class="sp"><b>${esc(s.m.nama)}${s===saya?' · kamu':''}</b><small>Level ${levelOf(s.xp).no}${s.streak? ` · ${s.streak} hari beruntun` : ''}</small></span>
          <span class="pt">${nf0.format(s[mode])}</span></div>`).join('')}</div>` : ''}`}
    </div>

    ${misi.length? `<div class="sec"><h2>Misi rumah ${BULAN[+p.slice(5)-1]}</h2><span class="tiny">bersama</span></div>
    <div class="card">${misi.map(x=>`<div class="misi ${x.done?'done':''} ${x.warn?'warn':''}"><span class="ti">${ic(x.done?'check':x.ic)}</span>
      <div class="sp"><b>${esc(x.nama)}</b><div class="row"><div class="prog"><i style="width:100%;transform:scaleX(${x.pct.toFixed(3)});--c:${x.warn?'var(--red)':x.done?'var(--green)':'var(--bronze)'}"></i></div><small>${x.teks}</small></div></div></div>`).join('')}</div>` : ''}

    ${saya? `<div class="sec"><h2>Lencana ${esc(saya.m.nama)}</h2><span class="tiny">${LENCANA.filter(b=>{ const [a,z] = b.prog(saya); return a>=z; }).length} dari ${LENCANA.length}</span></div>
    <div class="badges">${LENCANA.map(b=>{ const [a,z] = b.prog(saya), got = a>=z;
      return `<div class="bdg ${got?'got':''}"><span class="md">${ic(b.ic)}</span><b>${b.nama}</b><small>${b.desc}</small>
        <div class="prog"><i style="width:100%;transform:scaleX(${Math.min(1,a/z).toFixed(3)});--c:${got?'var(--gold)':'var(--ink-3)'}"></i></div>
        <span class="tiny">${got? 'Didapat' : `${Math.min(a,z)} / ${z}`}</span></div>`; }).join('')}</div>` : ''}

    <div class="sec"><h2>Cara dapat poin</h2></div>
    <div class="card">

      <div class="cara">${ic('broom')}<span>Centang tugas rumah yang selesai</span><span class="xp">+${POIN.tugas}</span></div>
    </div>`;
}
/* naik level: dicek tiap render, dirayakan sekali per level per HP */
function cekNaikLevel(){
  const h = house(), me = getMe();
  if(S.route!=='app' || !h || !me || S.levelUp) return;
  const s = skorRumah(h).by(me); if(!s) return;
  const L = levelOf(s.xp), k = 'igarin:lvl:'+h.id+':'+me.toLowerCase();
  let lama = null; try{ lama = sessionStore.getItem(k); }catch(e){}
  if(lama===String(L.i)) return;
  const naik = lama!==null && L.i > +lama;
  if(naik && (S.sheet || S.rulesPopup)) return;   // tunggu lembar lain tertutup, baru dirayakan
  try{ sessionStore.setItem(k, String(L.i)); }catch(e){}
  if(naik) S.levelUp = {nama:me, L, xp:s.xp};
}
function vLevelUp(){
  const {nama, L, xp} = S.levelUp;
  return `<div class="scrim center" data-a="close-scrim"><div class="modal" role="dialog" aria-modal="true" aria-label="Naik level">
    <div class="pat ink"></div>
    <div class="lvlup">
      <span class="eyebrow">Naik level</span>
      <div class="md-big">${L.no}</div>
      <h2>${esc(L.nama)}</h2>
      <p class="muted" style="margin:6px auto 18px;max-width:280px">${esc(nama)}, kontribusimu di rumah terasa. ${L.next? `${nf0.format(L.next - xp)} XP lagi ke ${esc(L.nextNama)}.` : 'Ini level tertinggi.'}</p>
      <div class="row"><button class="btn line sp" data-a="close">Tutup</button><button class="btn gold sp" data-a="page-from-sheet" data-v="poin">${ic('trophy')} Lihat poin</button></div>
    </div></div></div>`;
}
function konfeti(){
  if(reduceMotion || !Element.prototype.animate) return;
  const box = document.createElement('div'); box.className = 'konfeti'; box.setAttribute('aria-hidden','true');
  const warna = ['#FFCC33','#0F3B2E','#FCC966','#2F7D6D','#FF9933','#CC9933'];
  for(let i=0; i<40; i++){
    const s = document.createElement('i'); s.style.background = warna[i % warna.length]; s.style.left = (42 + Math.random()*16)+'%';
    if(i % 3 === 0){ s.style.width = '7px'; s.style.height = '7px'; s.style.borderRadius = '50%'; }
    box.appendChild(s);
    const dx = (Math.random()-.5)*420, naik = -(160 + Math.random()*240), rot = (Math.random()-.5)*900, dur = 1200 + Math.random()*700;
    s.animate([
      {transform:'translate(0,0) rotate(0deg)', opacity:1},
      {transform:`translate(${dx*.55}px,${naik}px) rotate(${rot*.4}deg)`, opacity:1, offset:.35, easing:'cubic-bezier(.23,1,.32,1)'},
      {transform:`translate(${dx}px,${naik+460}px) rotate(${rot}deg)`, opacity:0}
    ], {duration:dur, delay:Math.random()*90, easing:'linear', fill:'forwards'});
  }
  document.body.appendChild(box); setTimeout(()=>box.remove(), 2200);
}
/* "+15 XP" naik dari titik yang diketuk */
function xpFloat(rect, teks){
  if(!rect) return;
  const t = document.createElement('span'); t.className = 'xpf'; t.textContent = teks; t.setAttribute('aria-hidden','true');
  t.style.left = (rect.left + Math.min(rect.width, 30))+'px'; t.style.top = (rect.top + rect.height/2)+'px';
  document.body.appendChild(t); setTimeout(()=>t.remove(), 900);
}

