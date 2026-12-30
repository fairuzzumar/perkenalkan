/* Igarin · depan.js — Pemilih avatar, kartu saldo, halaman depan, aktivasi, masuk, identitas pemakai
   (dipecah dari index.html; isi kode tidak diubah. Urutan muat di index.html PENTING.) */
const AVATAR = {}; AVATAR_DATA.forEach(([id, g, d])=>{ AVATAR[id] = {id, g, src:'data:image/webp;base64,'+d}; });
const AVATAR_LIST = AVATAR_DATA.map(([id])=>AVATAR[id]);
/* warna kartu bergantian, diambil dari palet bumi Igarin */
const AVP_WARNA = ['#DCEBDD','#F6E3C4','#DDE7F2','#F4DAD3','#E7E1F2','#E2EEDB','#F3E6D2','#D9ECEA'];
const avpList = f => AVATAR_LIST.filter(a=>a.g===f);
const avpJenis = f => S.avF || (f.avatar && AVATAR[f.avatar] && AVATAR[f.avatar].g) || 'L';

/* carousel kartu bertumpuk: kartu tengah = pilihan, tetangga menyusut di belakang.
   Mengikuti jari 1:1, dilepas → diproyeksikan dengan kecepatan lalu menempel ke kartu terdekat. */
function vAvatarPick(f){
  const list = avpList(avpJenis(f)), ada = list.findIndex(a=>a.id===f.avatar), i = Math.max(0, ada);
  return `<div class="avp pm-gerak" data-idx="${i}">
    <div class="seg soft avp-f" role="radiogroup" aria-label="Jenis avatar">${[['L','Putra'],['P','Putri']].map(([k,l])=>
      `<button class="${avpJenis(f)===k?'on':''}" data-a="avp-f" data-v="${k}" role="radio" aria-checked="${avpJenis(f)===k}">${l}</button>`).join('')}</div>
    <div class="avp-stage" aria-roledescription="carousel" aria-label="Pilih avatar">
      ${list.map((a,k)=>`<button class="avp-card" data-k="${k}" data-id="${a.id}" style="--bg:${AVP_WARNA[a.id % AVP_WARNA.length]}" aria-label="Avatar ${a.id}" tabindex="-1">
        <b class="avp-nm" translate="no">${esc(f.nama||'Penghuni')}</b><img ${Math.abs(k-i)<=3? `src="${a.src}"` : `data-src="${a.id}"`} alt="" draggable="false" decoding="async"></button>`).join('')}
      <button class="avp-nav prev" data-a="avp-geser" data-v="-1" aria-label="Avatar sebelumnya">${ic('left')}</button>
      <button class="avp-nav next" data-a="avp-geser" data-v="1" aria-label="Avatar berikutnya">${ic('right')}</button>
    </div>
    <p class="tiny center avp-info"><span class="avp-no">${ada>=0? (i+1)+' dari '+list.length : 'Geser untuk memilih'}</span></p>
  </div>`;
}
function avpMount(){
  const root = document.querySelector('#layer .avp'); if(!root) return;
  const stage = root.querySelector('.avp-stage'), cards = [...stage.querySelectorAll('.avp-card')], n = cards.length;
  let pos = +root.dataset.idx || 0, drag = null;
  const lebar = () => stage.clientWidth * .34;   // jarak antarkartu dalam px
  const tata = (halus) => {
    cards.forEach((c,k)=>{
      const d = k - pos, a = Math.abs(d);
      /* kartu jauh tetap diposisikan (tak terlihat) supaya tidak muncul dari tempat lama saat masuk */
      c.style.transition = (halus && a < 4.2) ? '' : 'none';
      c.style.pointerEvents = a > 3.2 ? 'none' : '';
      c.style.transform = `translateX(calc(-50% + ${d * lebar()}px)) scale(${1 - Math.min(a, 2) * .15})`;
      c.style.zIndex = String(100 - Math.round(a * 10));
      c.style.opacity = a > 2.4 ? String(Math.max(0, Math.min(1, 3.2 - a))) : '1';
      c.classList.toggle('on', a < .5);
    });
  };
  const pilih = (k) => {
    k = Math.max(0, Math.min(n - 1, k));
    stage.style.setProperty('--dur', Math.min(820, 460 + Math.abs(k - pos) * 90) + 'ms');   // makin jauh, makin lama, tetap halus
    pos = k; tata(true);
    const f = S.mform, a = AVATAR[+cards[k].dataset.id];
    if(!f || !a) return;
    f.avatar = a.id;
    const pv = document.querySelector('#layer .photo-pick .ava'), im = pv && pv.querySelector('img');
    if(im) im.src = a.src; else if(pv) pv.outerHTML = avatarRaw(f.warna, f.nama||'?', 'xl', f.avatar);
    const no = root.querySelector('.avp-no'); if(no) no.textContent = (k+1)+' dari '+n;
    document.querySelectorAll('#layer .sw-warna.on').forEach(x=>x.classList.remove('on'));
    getar('ringan');
  };
  root._geser = d => pilih(Math.round(pos) + d);
  const inNama = document.getElementById('m-nama');
  if(inNama) inNama.addEventListener('input', ()=>{ const t = inNama.value.trim() || 'Penghuni'; root.querySelectorAll('.avp-nm').forEach(x=>x.textContent = t); if(S.mform) S.mform.nama = inNama.value; });
  /* gambar sisanya diisi pelan-pelan setelah pop-up selesai terbuka, supaya pembukaan tidak tersendat */
  const sisa = [...stage.querySelectorAll('img[data-src]')];
  const isi = () => { const t = performance.now(); while(sisa.length && performance.now() - t < 8){ const im = sisa.shift(); im.src = AVATAR[+im.dataset.src].src; im.removeAttribute('data-src'); }
    if(sisa.length) (window.requestIdleCallback || setTimeout)(isi); };
  setTimeout(isi, 420);
  tata(false);
  stage.addEventListener('pointerdown', e=>{
    if(e.target.closest('.avp-nav')) return;
    drag = {x:e.clientX, p:pos, t:[[e.clientX, performance.now()]], moved:false, card:e.target.closest('.avp-card')};
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove', e=>{
    if(!drag) return;
    const dx = e.clientX - drag.x;
    if(!drag.moved && Math.abs(dx) < 8) return;   // ambang kecil sebelum dianggap geser
    if(!drag.moved) stage.classList.add('geser');
    drag.moved = true;
    let p = drag.p - dx / lebar();
    if(p < 0) p = -rubber(-p); else if(p > n - 1) p = n - 1 + rubber(p - (n - 1));   // ujung terasa kenyal
    pos = p; tata(false);
    drag.t.push([e.clientX, performance.now()]); if(drag.t.length > 8) drag.t.shift();
  });
  const lepas = e=>{
    if(!drag) return;
    const d = drag; drag = null;
    if(!d.moved){ if(d.card) pilih(+d.card.dataset.k); return; }
    const b = d.t[d.t.length-1], a = d.t.find(x=>b[1]-x[1] <= 100) || d.t[0];
    const v = performance.now() - b[1] > 80 ? 0 : (b[0]-a[0]) / Math.max(16, b[1]-a[1]) * 1000;   // px/detik; jari berhenti dulu = tanpa momentum
    const proyeksi = pos - (v / 1000 * .99 / (1 - .99)) / lebar();   // proyeksi momentum (lebih kalem dari scroll biasa)
    stage.classList.remove('geser');
    pilih(Math.round(Math.max(pos - 3, Math.min(pos + 3, proyeksi))));
  };
  stage.addEventListener('pointerup', lepas); stage.addEventListener('pointercancel', lepas);
  stage.addEventListener('keydown', e=>{ if(e.key==='ArrowLeft'){ e.preventDefault(); root._geser(-1); } if(e.key==='ArrowRight'){ e.preventDefault(); root._geser(1); } });
  window.addEventListener('resize', ()=>tata(false), {once:true});
}
function rubber(x){ return (x * .55) / (1 + .55 * x); }
/* avatar penghuni: gambar 3D kalau sudah dipilih, kalau belum inisial berwarna.
   ava tidak diisi → dicari dari penghuni rumah dengan nama yang sama. */
const avatarRaw = (warna, nama, cls, ava) => {
  if(ava === undefined){ const h = house(), n = String(nama||'').trim().toLowerCase(), m = h && n && h.members.find(x=>String(x.nama).trim().toLowerCase()===n); ava = m ? m.profil.avatar : null; }
  const a = ava && AVATAR[ava];
  if(a) return `<span class="ava img ${cls||''}"><img src="${a.src}" alt=""></span>`;
  const [bg, fg] = AVA_WARNA[warnaIdx(warna, nama)];
  return `<span class="ava ${cls||''}" style="background:${bg};color:${fg}">${esc(initials(nama))}</span>`; };
const avatar = (m, cls) => avatarRaw(m.profil.warna, m.nama, cls, m.profil.avatar);
/* avatar + bulatan hijau kalau nama ini yang sedang dipakai di HP ini */
const avatarKu = (m, cls) => getMe()===m.nama ? `<span class="ava-on" title="Sedang dipakai di HP ini">${avatar(m, cls)}<i class="dot-on" aria-hidden="true"></i></span>` : avatar(m, cls);
const noticeMigrasi = () => `<div class="notice mt">${ic('alert')}<span>Foto, tugas, igar & perlengkapan belum aktif di server. Jalankan <b>supabase-migration.sql</b> sekali di Supabase.</span></div>`;
/* kartu utama: sisa saldo kas (besar) + anggaran bulanan (kecil) */
function saldoCard(h){
  const p = thisPeriod(), s = r2(saldo(h)), ang = h.tarif.anggaran, pakai = keluar(h, p);
  return `<section class="hero hero-saldo">
    <div class="pat" data-px="0.1"></div>
    <div class="hin">
      <div class="lbl">Sisa saldo kas</div>
      <div class="big ${s<0?'minus':''}">${s<0?'−':''}${bigMoney(Math.abs(s))}</div>
      <button class="ang" data-a="sheet" data-v="anggaran">${ang
        ? `<span>Anggaran ${bln3(+p.slice(5)-1)} <b>${nf.format(ang)}</b> · terpakai ${nf.format(r2(pakai))}</span>`
        : `<span>Atur anggaran bulanan</span>`}${ic('right')}</button>
    </div>
  </section>`;
}

/* =====================================================================
   HALAMAN DEPAN, AKTIVASI, MASUK
   ===================================================================== */
/* poster promo "bayar seikhlasnya": dipakai di halaman utama (pratinjau) dan lembar beli akses */
function pmKonfeti(){
  return PM_KONFETI_HTML || (PM_KONFETI_HTML = [...Array(18)].map((_,i)=>{
    const warna = ['#FFCC33','#FF9933','#62C790','#FFFBE8','#FCC966','#2E8466'][i%6], bentuk = ['','o','p'][i%3];
    return `<i class="pm-k ${bentuk}" style="--x:${(i*23+7)%96}%;--c:${warna};--d:${(3.2+(i*7)%10*.28).toFixed(2)}s;--t:-${((i*13)%40/10).toFixed(1)}s;--g:${(i%2?1:-1)*(10+(i*11)%30)}px;--r:${(i%2?1:-1)*(240+(i*37)%300)}deg" aria-hidden="true"></i>`;
  }).join(''));
}
function pmPoster(tambahan){
  return `<div class="pm-poster pm-gerak"><span class="pm-sinar" aria-hidden="true"></span><span class="pm-panel" aria-hidden="true"></span>
        ${pmKonfeti()}
        <svg class="pm-benda pm-tiket" viewBox="0 0 80 46" aria-hidden="true"><path d="M6 4h68a2 2 0 0 1 2 2v10a7 7 0 0 0 0 14v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V30a7 7 0 0 0 0-14V6a2 2 0 0 1 2-2z" fill="#FFFBE8"/><path d="M6 4h68a2 2 0 0 1 2 2v4H4V6a2 2 0 0 1 2-2z" fill="#FFCC33"/><path d="M56 12v28" stroke="#CC9933" stroke-width="2" stroke-dasharray="3 3"/><text x="30" y="33" text-anchor="middle" font-family="Urbanist,sans-serif" font-weight="800" font-size="17" fill="#0F3B2E">Rp?</text></svg>
        <svg class="pm-benda pm-kado" viewBox="0 0 64 64" aria-hidden="true"><path d="M10 30h44v26a3 3 0 0 1-3 3H13a3 3 0 0 1-3-3z" fill="#FF9933"/><path d="M10 30h44v6H10z" fill="#E07A1F"/><rect x="6" y="20" width="52" height="12" rx="3" fill="#FFB347" transform="rotate(-8 32 26)"/><path d="M28 30h8v29h-8z" fill="#FFCC33"/><path d="M28 18l8-1.2 1.6 11.8-8 1.2z" fill="#FFCC33"/><path d="M32 18c-4-8-14-8-12-2 1.5 4 8 3 12 2zm0 0c3-8 13-9 12-3-1 4-8 4-12 3z" fill="#FFE08A" stroke="#CC9933" stroke-width="1.5"/><text x="20" y="52" font-family="Urbanist,sans-serif" font-weight="800" font-size="14" fill="#fff">?</text></svg>
        <svg class="pm-benda pm-koin" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="21" r="17" fill="#B3831F"/><circle cx="20" cy="19" r="17" fill="#FFCC33"/><circle cx="20" cy="19" r="12.5" fill="none" stroke="#CC9933" stroke-width="2"/><text x="20" y="24.5" text-anchor="middle" font-family="Urbanist,sans-serif" font-weight="800" font-size="14" fill="#8A6212">E£</text></svg>
        <svg class="pm-benda pm-koin2" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="21" r="17" fill="#B3831F"/><circle cx="20" cy="19" r="17" fill="#FFE08A"/><circle cx="20" cy="19" r="12.5" fill="none" stroke="#CC9933" stroke-width="2"/></svg>
        
    <span class="pm-lbl">${ic('gift')} Promo peluncuran</span>
    <b class="pm-judul"><span class="pj-a">Bayar</span> <span class="pj-b">seikhlasnya</span></b>
    <s class="pm-coret">${idr(HARGA_NORMAL)}</s>
    <div class="pm-harga2"><s>${idr(HARGA_IDR)}</s><b>Hampir GRATIS!</b></div>
    <span class="pm-sub">Satu rumah · sekali bayar · berapa pun nominalnya, aksesnya sama penuh.</span>
    <span class="pm-tag">1 rumah · sekali bayar</span>${tambahan||''}
  </div>`;
}
/* landing = slide geser (seperti story): satu gagasan per layar, progres di atas, tombol Lanjut di bawah,
   slide terakhir tombolnya berubah jadi "Beli akses rumah". Teks & elemen sama dengan landing lama. */
/* avatar laki-laki dari AVATAR_DATA (kode L) untuk slide pertama */
const AV_LANDING = [1, 4, 7, 10, 2];
const FITUR_LANDING = [
  ['plus','Catat secepat kalkulator','Ketik nominal, pilih kategori, beres.'],
  ['user','Semua penghuni bisa nyatet','Tambah penghuni sepuasnya, tiap orang punya PIN sendiri.'],
  ['bed','Iuran adil per orang','Nggak pakai WiFi, nggak ikut bayar WiFi.'],
  ['broom','Tugas rumah jelas','Siapa buang sampah, siapa beli beras.'],
  ['book','Tata tertib tinggal geser','Aturan rumah tampil satu per satu.']
];
/* slide 2 landing: "sebelum" (chat grup ribut soal kas) disapu jadi "sesudah" (satu kartu Igarin yang rapi).
   Format sketsa/POV, bukan testimoni. Animasinya di fxSebelum() saat slide pertama kali dilihat. */
/* slide landing "1 akun, banyak penghuni": kartu akun rumah bercabang ke 5 penghuni, tiap orang dapat PIN sendiri, lalu slot "+ Tambah" */
const AKUN_ORANG = ['Dimas', 'Ilham', 'Zaka', 'Faris', 'Hanif'];
function vSatuAkun(){
  const av = AV_LANDING.map(id=>AVATAR[id] && AVATAR[id].src), xs = [34, 102, 170, 238, 306];
  return `<p class="kal2">1 akun rumah, tiap penghuni punya nama & PIN sendiri.</p>
    <div class="akn" aria-hidden="true">
      <div class="akn-rumah"><span class="akn-mk">${LOGO}</span><span><b translate="no">@rumahmasisir</b><small>1 akun rumah</small></span></div>
      <svg class="akn-garis" viewBox="0 0 340 56">${xs.map(x=>`<path d="M170 0 C170 30 ${x} 22 ${x} 56" pathLength="1"/>`).join('')}</svg>
      <div class="akn-orang">${AKUN_ORANG.map((n, k)=>`<div class="ao">${av[k]? `<img src="${av[k]}" alt="">` : ''}<b translate="no">${n}</b><span class="pin">${'<i></i>'.repeat(4)}</span></div>`).join('')}</div>
      <div class="akn-tambah"><span>${ic('plus')}</span>Tambah penghuni sepuasnya</div>
    </div>`;
}
function fxAkun(sl){
  const box = sl.querySelector('.akn'); if(!box) return;
  const PEGAS = 'cubic-bezier(.34,1.56,.64,1)', OUT = 'cubic-bezier(.23,1,.32,1)';
  box.querySelector('.akn-rumah').animate([{opacity:0, transform:'translateY(-16px) scale(.85)'}, {opacity:1, transform:'none'}], {duration:480, delay:150, easing:PEGAS, fill:'backwards'});
  [...box.querySelectorAll('.akn-garis path')].forEach((p, k)=>p.animate([{strokeDashoffset:1}, {strokeDashoffset:0}], {duration:520, delay:520 + k * 110, easing:OUT, fill:'backwards'}));
  [...box.querySelectorAll('.ao')].forEach((o, k)=>{
    o.animate([{opacity:0, transform:'translateY(14px) scale(.6)'}, {opacity:1, transform:'none'}], {duration:460, delay:900 + k * 110, easing:PEGAS, fill:'backwards'});
    [...o.querySelectorAll('.pin i')].forEach((d, j)=>d.animate([{background:'transparent', transform:'scale(1)'}, {background:'var(--forest)', transform:'scale(1.5)', offset:.5}, {background:'var(--forest)', transform:'scale(1)'}],
      {duration:260, delay:1500 + k * 170 + j * 70, easing:OUT, fill:'backwards'}));
  });
  box.querySelector('.akn-tambah').animate([{opacity:0, transform:'scale(.8)'}, {opacity:1, transform:'scale(1.06)', offset:.6}, {opacity:1, transform:'none'}], {duration:520, delay:2600, easing:OUT, fill:'backwards'});
}
function vSebelumSesudah(){
  const av = AV_LANDING.map(id=>AVATAR[id] && AVATAR[id].src);
  const chat = [[av[1], 'Ilham', '#C2562F', 'Siapa yang belum bayar listrik?'], [av[2], 'Zaka', '#3B6EA5', 'Kemarin beli gas berapa?'],
    [av[3], 'Faris', '#7A4E8C', 'Kas tinggal berapa sih?'], [av[4], 'Hanif', '#1F8A8A', 'Aku udah bayar kok, cek aja']];
  return `<p class="kal2">Dari grup yang ribut soal kas, jadi satu layar yang rapi.</p>
    <div class="sbs" aria-hidden="true">
      <span class="sbs-lbl"><b class="l1">Sebelum</b><b class="l2">Sesudah</b></span>
      <div class="sbs-chat">
        <div class="sc-hd"><span class="sc-av">${LOGO}</span><span><b>Grup Rumah</b><small>5 anggota</small></span></div>
        ${chat.map(([src, nama, warna, teks])=>`<div class="sc-b">${src? `<img src="${src}" alt="">` : ''}<span><small style="color:${warna}" translate="no">${nama}</small>${teks}</span></div>`).join('')}
        ${[12, 34, 58, 76, 90].map(x=>`<i class="sc-tanya" style="left:${x}%">?</i>`).join('')}
      </div>
      <div class="sbs-kartu">
        <div class="sk-saldo"><small>Sisa saldo kas</small><b><em class="sk-n" style="font-style:normal">1.262,5</em><span>EGP</span></b></div>
        <div class="sk-iur"><span class="st">${av.slice(0, 3).map(src=>src? `<img src="${src}" alt="">` : '').join('')}</span>
          <span class="sp"><b>4 dari 5 sudah bayar</b><span class="sk-bar"><i></i></span></span></div>
        <div class="sk-tx"><span class="ic">${ic('bag')}</span><span class="sp"><b translate="no">Beras & minyak</b><small>Belanja terakhir</small></span><span class="n">−120</span></div>
      </div>
      <i class="sbs-sapu"></i>
    </div>`;
}
function fxSebelum(sl){
  const box = sl.querySelector('.sbs'); if(!box) return;
  const q = x=>box.querySelector(x), qa = x=>[...box.querySelectorAll(x)];
  const PEGAS = 'cubic-bezier(.34,1.56,.64,1)', KELUAR = 'cubic-bezier(.77,0,.175,1)', OUT = 'cubic-bezier(.23,1,.32,1)';
  const bubbles = qa('.sc-b');
  /* 1. chat masuk bertubi-tubi, tanda tanya berjatuhan */
  bubbles.forEach((b, k)=>b.animate([{opacity:0, transform:'translateY(12px) scale(.9)'}, {opacity:1, transform:'none'}], {duration:340, delay:150 + k * 360, easing:PEGAS, fill:'backwards'}));
  qa('.sc-tanya').forEach((t, k)=>t.animate([{opacity:0, transform:'translateY(-20px) rotate(-20deg)'}, {opacity:.9, transform:'translateY(40px) rotate(10deg)', offset:.3},
    {opacity:0, transform:'translateY(220px) rotate(40deg)'}], {duration:1300, delay:500 + k * 220, easing:'cubic-bezier(.55,0,1,.45)', fill:'both'}));
  /* 2. disapu: pita emas lewat, gelembung terlempar ke kanan */
  const T = 2300;   // setelah 4 pesan (±0,36 detik tiap pesan) sempat terbaca
  q('.sbs-sapu').animate([{opacity:0, transform:'translateX(-110%)'}, {opacity:1, transform:'translateX(0)', offset:.2}, {opacity:1, transform:'translateX(260%)', offset:.85}, {opacity:0, transform:'translateX(300%)'}],
    {duration:650, delay:T, easing:'ease-in-out', fill:'both'});
  bubbles.forEach((b, k)=>b.animate([{opacity:1, transform:'none'}, {opacity:0, transform:`translateX(${160 + k * 20}px) rotate(${10 + k * 6}deg) scale(.8)`}], {duration:360, delay:T + 100 + k * 60, easing:KELUAR, fill:'forwards'}));
  q('.sbs-chat').animate([{opacity:1}, {opacity:0}], {duration:240, delay:T + 400, fill:'forwards'});
  /* 3. kartu Igarin masuk, label berganti, angka & bar hidup */
  q('.sbs-kartu').animate([{opacity:0, transform:'translateX(-24px) scale(.95)'}, {opacity:1, transform:'none'}], {duration:460, delay:T + 420, easing:PEGAS, fill:'both'});
  q('.l1').animate([{opacity:1, transform:'scale(1)'}, {opacity:0, transform:'scale(.8)'}], {duration:200, delay:T + 400, fill:'forwards'});
  q('.l2').animate([{opacity:0, transform:'scale(.8)'}, {opacity:1, transform:'scale(1)'}], {duration:300, delay:T + 500, easing:PEGAS, fill:'forwards'});
  hitungAngka(q('.sk-n'), 0, 1262.5, 800, T + 550, n=>nf.format(Math.round(n * 10) / 10));
  setTimeout(()=>box.classList.add('jadi'), T + 900);
  q('.sk-tx').animate([{opacity:0, transform:'translateX(40px)'}, {opacity:1, transform:'none'}], {duration:400, delay:T + 1100, easing:OUT, fill:'both'});
}
function vLanding(){
  const demo = [{k:'Dapur',v:2150},{k:'Sewa',v:1500},{k:'Listrik',v:420},{k:'Internet',v:300},{k:'Gas',v:180}];
  const slides = [
    `<section class="hero-f">
      <div class="hf-mk">${LOGO}</div>
      <span class="eyebrow">Rumah Masisir</span>
      <h1><span class="h-a">Kas, iuran & tugas rumah</span> <em>tertib</em> <span class="h-b">dalam satu app.</span></h1>
      <div class="hf-av${RIBUT.habis? ' habis' : ''}" aria-hidden="true">${AV_LANDING.map((id, i)=>AVATAR[id]? `<img src="${AVATAR[id].src}" alt="" style="--i:${i}">` : '').join('')}</div>
    </section>
    <button class="cta gold" data-a="demo"><b>Coba sekarang</b><span>${ic('arrow')}</span></button>
    <button class="btn line block mt-s masuk-btn" data-a="go" data-v="masuk">${ic('login')} Login</button>`,

    vSebelumSesudah(),

    `<div class="card feat" data-rv>${FITUR_LANDING.map(([ikon, judul, isi])=>
      `<div class="pt"><span class="ti">${ic(ikon)}</span><div><b>${judul}</b><p class="tiny">${isi}</p></div></div>`).join('')}</div>`,

    vSatuAkun(),

    `${vStatBeli()}
    <section class="promo" id="harga" data-rv>
      <div class="pat ink" data-px="0.06"></div>
      <span class="eyebrow">${ADA_PROMO? 'Harga peluncuran' : 'Harga'}</span>
      ${ADA_PROMO? `<div class="row wrap" style="gap:10px;margin-top:6px"><s class="strike">${idr(HARGA_NORMAL)}</s><span class="save">Hemat ${idr(HARGA_NORMAL-HARGA_IDR)}</span></div>` : ''}
      <div class="price-now" data-harga>${idr(HARGA_IDR)}</div>
      ${ADA_PROMO? `<p class="harga-inti">Sekali bayar · 1 rumah · tanpa biaya bulanan</p>
      <div class="harga-chip"><span class="hc-org">≈ ${idr(HARGA_ORANG)}/orang</span><span class="hc-waktu">${ic('clock')} s.d. akhir ${BULAN[+thisPeriod().slice(5)-1]}</span></div>`
      : `<p class="harga-inti"><span>Sekali bayar</span> · <span>untuk 1 rumah, berapa pun penghuninya</span></p>
      <div class="hr-lad">
        <div class="hr-row r1"><span class="hr-l">Patungan 5 orang</span><span class="hr-v"><b data-orang>${idr(HARGA_ORANG)}</b><small>/orang</small></span></div>
      </div>`}
      <div class="beli-row mt">
        <button class="btn" data-a="sheet" data-v="checkout">Beli akses rumah</button>
        <button class="btn line kode-btn" data-a="go" data-v="aktivasi" aria-label="Saya sudah punya kode aktivasi"><span class="kode-label">Punya kode</span></button>
      </div>
    </section>`,

    `<section class="promo promo-ajak" data-rv>
      <div class="pat ink"></div>
      <p class="ajak-lbl">Bukan kamu yang pegang kas?</p>
      <h3 class="ajak-j">Ajak ketua rumahmu</h3>
      <div class="ajak-chat" aria-hidden="true">
        <div class="ac-hd"><span class="ac-av">K</span><b>Ketua rumah</b></div>
        <div class="ac-b ac-kirim">Ketua, rumah kita pakai Igarin yuk. Kas & iuran jadi rapi.<u translate="no">www.igarin.app</u><i class="ac-cek">✓✓</i></div>
        <div class="ac-slot"><span class="ac-ketik"><i></i><i></i><i></i></span><div class="ac-b ac-balas">Wah keren! Gas kita pakai 🔥</div></div>
      </div>
      <button class="ajak-go" data-a="ajak-ketua">${ic('wa')}<span>Kirim ke ketua</span><span class="ajak-panah">${ic('arrow')}</span></button>
    </section>`,

    vIklanNuqtos()
  ];
  return `<div class="land deck">${vSalju()}
    <div class="brand"><span class="mark" data-pemilik>${LOGO}</span> Igarin <button class="icb" data-a="sheet" data-v="tampilan" aria-label="Bahasa">${ic('globe')}</button></div>
    <div class="deck-prog">${slides.map((_, i)=>`<button data-a="deck-ke" data-v="${i}" aria-label="${i+1} / ${slides.length}"><i></i></button>`).join('')}</div>
    <div class="deck-track">${slides.map((x, i)=>`<div class="slide" data-i="${i}">${x}</div>`).join('')}</div>
    <div class="deck-bar${sudahGeser()? ' tenang' : ''}">
      <button class="deck-hint" data-a="deck-next" aria-label="Slide berikutnya"><span>Lihat selengkapnya</span><span class="chev" aria-hidden="true">${ic('right')}${ic('right')}${ic('right')}</span></button>
      <div class="deck-akhir" inert>
        <button class="btn gold" data-a="sheet" data-v="checkout">Beli akses rumah</button>
        <button class="btn deck-coba" data-a="demo">Coba sekarang</button>
      </div>
    </div>
  </div>`;
}
/* salju landing: hanya tampil di musim dingin (CSS), mati kalau "kurangi gerakan". Posisi acak tapi tetap (benih tetap) */
function vSalju(){
  let b = 7; const r = () => (b = (b * 16807) % 2147483647) / 2147483647;
  const lapis = (n, kelas, ukuran) => `<div class="sj ${kelas}">${Array.from({length:n}, ()=>{
    const s = ukuran[0] + r()*(ukuran[1]-ukuran[0]);
    return `<i style="--x:${(r()*100).toFixed(1)}%;--s:${s.toFixed(1)}px;--d:${(7 + r()*7).toFixed(1)}s;--t:-${(r()*14).toFixed(1)}s;--w:${(r()*36-18).toFixed(0)}px;--o:${(.55 + r()*.45).toFixed(2)}"></i>`; }).join('')}</div>`;
  return `<div class="salju" aria-hidden="true">${lapis(12, 'jauh', [2.5, 4.5])}${lapis(10, 'dekat', [5, 9])}</div>`;
}
/* slide terakhir landing: iklan mitra Nuqtos Deep Cleaning (data dari nuqtos.vercel.app, lihat mitra.js) */
function vIklanNuqtos(){
  const wa = `https://wa.me/${NUQTOS.wa}?text=${encodeURIComponent("Assalamu'alaikum Nuqtos, saya lihat dari Igarin. Mau tanya deep cleaning. Ini foto dan instruksinya:")}`;
  return `<section class="nq-ad" data-rv>
    <div class="nq-ad-hd"><img class="nq-ad-logo" src="${NQ_IMG.logo}" width="120" height="35" alt="Nuqtos Deep Cleaning"><span class="nq-ad-tag">Iklan · Mitra Igarin</span></div>
    <h3 class="nq-ad-j">Kotoran tahunan, <em>bersih dalam hitungan jam.</em></h3>
    <div class="nq-ba nq-ad-ba">
      <figure><img src="${NQ_BA.sebelum}" alt="Kompor sebelum dibersihkan" loading="lazy" decoding="async"><figcaption>Sebelum</figcaption></figure>
      <figure><img src="${NQ_BA.sesudah}" alt="Kompor sesudah dibersihkan" loading="lazy" decoding="async"><figcaption>Sesudah</figcaption></figure>
    </div>
    <div class="nq-ad-stat">
      <div><b translate="no">${NUQTOS.rumah}</b><small>rumah bersih</small></div>
      <div><b translate="no">${NUQTOS.tarif} LE</b><small>per jam, semua termasuk</small></div>
      <div><b translate="no">7/7</b><small>${NUQTOS.area}</small></div>
    </div>
    <div class="nq-ad-go">
      <a class="btn nq-ad-wa" href="${wa}" target="_blank" rel="noopener" data-lacak="nuqtos-wa">${ic('wa')} Kirim foto, cek harga</a>
      <a class="btn nq-ad-web" href="${NUQTOS.web}" target="_blank" rel="noopener" data-lacak="nuqtos-web" aria-label="Buka situs Nuqtos">${ic('globe')}</a>
    </div>
    <p class="nq-ad-ket">Nuqtos layanan terpisah dari Igarin. Pembayaran langsung ke Nuqtos.</p>
  </section>`;
}
/* Satu hitungan untuk slide harga dan checkout. */
let statBeli = null, statBeliMemuat = false;
function digitStatBeli(angka, dari=angka){
  return [...angka].map((digit, i)=>{
    if(!/[0-9]/.test(digit)) return `<span class="stat-separator">${digit}</span>`;
    const lama = dari.at(i - angka.length);
    const urutan = lama===digit ? [digit] : /[0-9]/.test(lama ?? '') ? [lama, digit] : [
      (+digit+8)%10, (+digit+9)%10, digit
    ];
    return `<span class="stat-slot"><span class="stat-reel${urutan.length>1 ? ' roll' : ''}">${urutan.map(n=>`<span>${n}</span>`).join('')}</span></span>`;
  }).join('');
}
function angkaStatBeli(angka){
  return `<span class="stat-sr">${angka}</span><span class="stat-digits" aria-hidden="true">${digitStatBeli(angka)}</span>`;
}
function vStatBeli(){
  return `<div class="bl-stat" data-stat-beli ${statBeli ? '' : 'hidden'}>
    <div class="stat-display">
      <div class="stat-item"><span>${LANG==='en' ? 'homes' : 'rumah'}</span>
        <b data-stat-rumah>${angkaStatBeli(statBeli ? nf0.format(statBeli.rumah) : '')}</b></div>
      <div class="stat-item"><span>${LANG==='en' ? 'residents' : 'penghuni'}</span>
        <b data-stat-penghuni>${angkaStatBeli(statBeli ? nf0.format(statBeli.penghuni) : '')}</b></div>
    </div>
  </div>`;
}
function statBeliAktif(){
  return S.sheet ? document.querySelector('#layer [data-stat-beli]')
    : document.querySelector(`#app .slide[data-i="${S.deckI}"] > [data-stat-beli]`);
}
function tampilStatBeli(el, animasi){
  el.hidden = !statBeli;
  if(!statBeli) return;
  const pertama = !el.dataset.statTampil;
  if(animasi) el.dataset.statTampil = '1';
  for(const k of ['rumah', 'penghuni']){
    const sr = el.querySelector(`[data-stat-${k}] .stat-sr`);
    const angka = nf0.format(statBeli[k]), lama = sr.textContent;
    const roll = animasi && !reduceMotion;
    if(angka===lama && !(roll && pertama)) continue;
    sr.textContent = angka;
    sr.nextElementSibling.innerHTML = digitStatBeli(angka, roll ? (pertama ? '' : lama) : angka);
  }
}
async function muatStatBeli(){
  if(!sb || document.hidden) return;
  const aktif = statBeliAktif();
  if(!aktif) return;
  if(statBeli) tampilStatBeli(aktif, true);
  if(statBeliMemuat) return;
  statBeliMemuat = true;
  try{
    const {data, error} = await sb.rpc('statistik_beli');
    if(error || !data || ![data.rumah, data.penghuni].every(n=>Number.isSafeInteger(n) && n>=0)) return;
    statBeli = data.rumah > 0 ? data : null;
    const terlihat = statBeliAktif();
    document.querySelectorAll('[data-stat-beli]').forEach(el=>tampilStatBeli(el, el===terlihat));
  }catch(e){}finally{ statBeliMemuat = false; }
}
setInterval(muatStatBeli, 30000);

/* penghitung live jumlah rumah: RPC publik jumlah_rumah() di Supabase, disegarkan tiap 30 detik saat landing terbuka */
let JUMLAH_RUMAH = null, jumlahTampil = 0;
async function muatJumlahRumah(){
  if(!sb) return;
  try{
    /* jumlah kunjungan halaman utama: dihitung sekali per sesi browser (fungsi catat_kunjungan di Supabase) */
    let baru = true; try{ baru = !sessionStorage.getItem('igarin:dikunjungi'); sessionStorage.setItem('igarin:dikunjungi', '1'); }catch(e){}
    const { data, error } = await sb.rpc('catat_kunjungan', {p_baru: baru}); if(error) throw error;
    const n = Number(data); if(!Number.isFinite(n)) return;
    JUMLAH_RUMAH = n; paintJumlah();
  }catch(e){}
}
function paintJumlah(){
  const el = document.getElementById('live-rumah'); if(!el || JUMLAH_RUMAH==null) return;
  const num = el.querySelector('b'), dari = jumlahTampil, ke = JUMLAH_RUMAH;
  el.hidden = false; jumlahTampil = ke;
  if(dari===ke || reduceMotion){ num.textContent = nf0.format(ke); return; }
  const t0 = performance.now(), dur = 1100;
  const step = now => {
    const p = Math.min(1, (now-t0)/dur), e = 1 - Math.pow(1-p, 3);
    num.textContent = nf0.format(Math.round(dari + (ke-dari)*e));
    if(p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
setInterval(()=>{ if(S.route==='landing' && !document.hidden) muatJumlahRumah(); }, 30000);
function landHead(judul, sub, kembali='landing'){
  return `<header class="tbar" style="padding-top:0"><button class="icb" data-a="go" data-v="${kembali}" aria-label="Kembali">${ic('left')}</button><span class="sp"></span></header>
    <h1 style="font-size:2rem;font-weight:800;letter-spacing:-.03em">${judul}</h1>
    <p class="muted" style="margin:6px 0 20px">${sub}</p>`;
}
function vAktivasi(){
  return `<div class="land">${landHead('Aktivasi rumah','Masukkan kode 9 digit yang kamu terima.',S.aktivasiAsal==='masuk'? 'masuk' : 'landing')}
    <div class="card">
      <label class="f"><span>Kode aktivasi</span><input id="kode" class="in code-in" inputmode="numeric" maxlength="9" placeholder="000000000" autocomplete="off"></label>
      <label class="f"><span>Nama rumah / kost</span><input id="nama" class="in" placeholder="Rumah Masisir Hay Asyir"></label>
      <label class="f"><span>Nomor WhatsApp</span><input id="kontak" class="in" inputmode="tel" placeholder="+20 10 1234 5678"></label>
      <label class="f"><span>Username rumah</span><input id="user" class="in" autocapitalize="none" autocomplete="username" placeholder="hayasyir7"></label>
      <label class="f"><span>Password · minimal 6 karakter</span><input id="pass" class="in" type="password" autocomplete="new-password"></label>
      <label class="f"><span>Ulangi password</span><input id="pass2" class="in" type="password" autocomplete="new-password"></label>
      <div id="err-f" class="err" hidden></div>
      <button class="btn block" data-a="aktivasi">Aktifkan rumah</button>
    </div></div>`;
}
function vMasuk(){
  return `<div class="land">${landHead('Masuk','Satu akun dipakai bersama seluruh penghuni rumah.')}
    <div class="card">
      <label class="f"><span>Username rumah</span><input id="user" class="in" autocapitalize="none" autocomplete="username"></label>
      <label class="f"><span>Password</span><input id="pass" class="in" type="password" autocomplete="current-password"></label>
      <div id="err-f" class="err" hidden></div>
      <button class="btn block" data-a="masuk">Masuk</button>
      <button class="btn line block mt-s kode-btn login-kode" data-a="go" data-v="aktivasi" aria-label="Saya sudah punya kode aktivasi"><span class="kode-label">Punya kode</span><span class="kode-chevron" aria-hidden="true">${ic('right')}</span></button>
      <p class="center muted" style="margin-top:16px">Belum punya akun? <button class="link" data-a="sheet" data-v="checkout">Beli akun rumah</button></p>
    </div></div>`;
}

/* ---------- identitas pemakai: akun dipakai bersama, tiap HP simpan "aku siapa" ---------- */
/* "aku" disimpan PER RUMAH. Dulu satu kunci global dipakai semua rumah,
   sehingga nama yang dipilih di rumah lain (atau di rumah contoh) ikut
   terbawa ke rumah berikutnya — padahal orangnya bukan penghuni di situ. */
const ME_KEY = 'igarin:aku';
const meKey = () => { const h = house(); return h ? ME_KEY + ':' + h.id : ME_KEY; };
function getMe(){ try{ return sessionStore.getItem(meKey()) || S.me || ''; }catch(e){ return S.me || ''; } }
function setMe(n){ S.me = n; try{ n ? sessionStore.setItem(meKey(), n) : sessionStore.removeItem(meKey()); }catch(e){} }
/* PIN pribadi 4 angka: dicek saat memilih nama, supaya orang lain tidak memakai nama kita.
   Disimpan sebagai hash di profil penghuni (tanpa tabel baru). Penangkal iseng, bukan pengaman bank. */
async function hashPin(h, pin){
  const teks = 'igarin-pin:' + h.id + ':' + pin;
  try{
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(teks));
    return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
  }catch(e){   // browser tanpa crypto.subtle (mis. file lokal lama): hash sederhana
    let x = 2166136261; for(const c of teks){ x ^= c.charCodeAt(0); x = Math.imul(x, 16777619) >>> 0; } return 'f' + x.toString(16);
  }
}
const PIN_OK = pin => /^\d{4}$/.test(pin);
/* PIN 4 kotak (layar pilih nama): input asli transparan di atas 4 kotak; kotak terisi titik sesuai jumlah angka */
function catPinKotak(inp){
  const k = inp.parentNode.querySelector('.pin-kotak'); if(!k) return;
  const bersih = inp.value.replace(/\D/g, '').slice(0, 4); if(bersih!==inp.value) inp.value = bersih;
  [...k.children].forEach((el, i)=>{ el.classList.toggle('isi', i < bersih.length); el.classList.toggle('aktif', i===Math.min(bersih.length, 3)); });
}
document.addEventListener('input', ev=>{ if(ev.target.matches && ev.target.matches('.pin-slot .pin-in')) catPinKotak(ev.target); });
/* layar siapa/PIN: input PIN transparan, jadi browser tidak menggulir ke tombol Masuk di bawahnya — keyboard menutupinya. Gulirkan sendiri setelah keyboard naik. */
document.addEventListener('focusin', ev=>{
  const t = ev.target; if(!(t.matches && t.matches('.siapa-pg .siapa-in'))) return;
  setTimeout(()=>{ if(document.activeElement!==t) return; const b = t.closest('.siapa-step') && t.closest('.siapa-step').querySelector('.btn.block'); if(b) b.scrollIntoView({block:'end', behavior:'smooth'}); }, 350);
});
function pakaiNama(nama){
  S.pinFor = null; S.akuStep = null; S.akuNama = ''; S.akuDraft = ''; setMe(nama);
  if(S.route==='siapa'){ S.route = 'app'; S.tab = 'beranda'; maybePopup(); }
  S.sheet = S.afterAku && S.form ? {name:'catat'} : null; S.afterAku = false;
  render(); toast('Halo, '+nama+'.');
}
/* layar "kamu siapa" dibuat seperti slide: satu pertanyaan per layar, titik langkah di atas */
const siapaDots = i => `<div class="siapa-dots" aria-hidden="true"><i class="${i===0?'on':'done'}"></i><i class="${i===1?'on':''}"></i></div>`;
function pinBody(){
  const kunci = S.pinKunci && S.pinKunci > Date.now();
  const m = house().members.find(x=>x.nama===S.pinFor) || {nama:S.pinFor, profil:{}};
  return `<div class="siapa-step">${siapaDots(1)}
    <div class="siapa-nama">${avatar(m)}<b translate="no">${esc(S.pinFor)}</b></div>
    <h2 class="siapa-j">Masukkan PIN</h2>
    <p class="siapa-sub">PIN pribadi 4 angka milikmu.</p>
    <div class="pin-slot"><input id="pin-in" class="in pin-in siapa-in" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" enterkeyhint="done" aria-label="PIN" ${kunci?'disabled':''}><div class="pin-kotak" aria-hidden="true"><i class="aktif"></i><i></i><i></i><i></i></div></div>
    <div id="err-f" class="err" ${kunci?'':'hidden'}>${kunci?'Terlalu banyak salah. Coba lagi sebentar lagi.':''}</div>
    <button class="btn block" data-a="pin-cek" ${kunci?'disabled':''}>Masuk</button>
    <button class="link siapa-alt" data-a="pin-batal">Pilih nama lain</button>
    <p class="tiny center siapa-lupa">Lupa PIN? Minta penghuni lain membuka profilmu di tab Iuran lalu tekan <b>Reset PIN</b>.</p>
  </div>`;
}
function pickMeBody(){
  if(S.pinFor) return pinBody();
  const h = house(), ms = aktif(h), me = getMe(), baru = S.akuStep==='baru' || !ms.length;
  if(baru && S.akuNama) return `<div class="siapa-step">${siapaDots(1)}
    <div class="siapa-nama">${avatarRaw(null, S.akuNama, '', null)}<b translate="no">${esc(S.akuNama)}</b></div>
    <h2 class="siapa-j">Buat PIN</h2>
    <p class="siapa-sub">4 angka, dipakai tiap kali memilih namamu.</p>
    <div class="pin-slot"><input id="aku-pin" class="in pin-in siapa-in" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="new-password" enterkeyhint="done" aria-label="PIN 4 angka"><div class="pin-kotak" aria-hidden="true"><i class="aktif"></i><i></i><i></i><i></i></div></div>
    <div id="err-f" class="err" hidden></div>
    <button class="btn block" data-a="aku-simpan">Masuk</button>
    <button class="link siapa-alt" data-a="aku-mode" data-v="baru">Ganti nama</button>
  </div>`;
  if(baru) return `<div class="siapa-step">${siapaDots(0)}
    <h2 class="siapa-j">Siapa namamu?</h2>
    <p class="siapa-sub">Nama panggilan di rumah ini.</p>
    <input id="aku-baru" class="in siapa-in" placeholder="Nama panggilan" value="${esc(S.akuDraft||'')}" autocomplete="off" enterkeyhint="next" aria-label="Nama">
    <div id="err-f" class="err" hidden></div>
    <button class="btn block" data-a="aku-lanjut">Lanjut</button>
    ${ms.length? `<button class="link siapa-alt" data-a="aku-mode" data-v="">Pilih dari daftar</button>` : ''}
  </div>`;
  return `<div class="siapa-step">${siapaDots(0)}
    <h2 class="siapa-j">Kamu siapa?</h2>
    <p class="siapa-sub">Ketuk namamu.</p>
    <div class="siapa-list">${ms.map(m=>`<button class="siapa-orang ${me===m.nama?'on':''}" data-a="aku" data-v="${esc(m.nama)}" ${me===m.nama?'aria-current="true"':''}>
      ${avatar(m, 'lg')}<b translate="no">${esc(m.nama)}</b><span class="siapa-radio" ${me===m.nama?'aria-label="Sedang dipakai di HP ini"':'aria-hidden="true"'}>${me===m.nama? ic('check') : ''}</span></button>`).join('')}</div>
    <button class="link siapa-alt" data-a="aku-mode" data-v="baru">${ic('plus')} Namaku belum ada</button>
  </div>`;
}
function vSiapa(){
  return `<div class="land siapa-pg">${DEMO? `<div class="coba-pill"><span>Mode coba · data tidak disimpan</span><button data-a="demo-beli">Beli akses</button></div>` : ''}${pickMeBody()}</div>`;
}
