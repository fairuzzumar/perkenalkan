/* Igarin · router.js — Router, parallax, landing geser, motion landing, tombol kembali
   (dipecah dari index.html; isi kode tidak diubah. Urutan muat di index.html PENTING.) */
/* =====================================================================
   ROUTER + PARALLAX
   ===================================================================== */
let viewKey = '';
/* posisi gulir tiap tampilan: kembali dari halaman turunan (mis. Rumah → Nuqtos → kembali) mendarat di posisi semula */
let gulirAsal = null;   // {key, y}: tab asal sebelum membuka halaman turunan
function render(){
  if(!house() || DEMO) statusJaringan(false);
  if(typeof tutupPwaPop==='function' && document.getElementById('pwa-pop') && !halamanUtama()) tutupPwaPop();   // tawaran pasang hanya di halaman utama
  const app = document.getElementById('app');
  const act = document.activeElement;
  const keep = (act && act.id && (act.tagName==='INPUT'||act.tagName==='TEXTAREA') && app.contains(act)) ? {id:act.id, s:act.selectionStart, e:act.selectionEnd} : null;
  const sy = window.scrollY;
  const key = [S.route, S.tab, S.page].join('/');
  const pindah = key !== viewKey;
  let gulirKe = pindah ? 0 : sy;
  if(pindah){
    if(S.page && viewKey.endsWith('/')) gulirAsal = {key:viewKey, y:sy};          // tab → halaman turunan: simpan posisi tab
    else if(!S.page){ if(gulirAsal && gulirAsal.key===key) gulirKe = gulirAsal.y; gulirAsal = null; }   // kembali ke tab asal
  }
  viewKey = key;
  /* baris chip yang bisa digeser menyamping: posisi gulirnya dipertahankan saat digambar ulang */
  const chipX = pindah ? [] : [...app.querySelectorAll('.chips')].map(c=>c.scrollLeft);
  document.body.classList.toggle('anim', pindah);

  if(S.route==='app' && !house()) S.route = 'landing';
  /* rumah baru: pengaturan awal wajib sebelum yang lain */
  if((S.route==='app' || S.route==='siapa') && needsSetup(house())){
    S.route = 'app'; S.page = null;
    /* tawaran bawa data rumah percobaan dijawab dulu: "ya" mengisi rumah, "tidak" lanjut ke pengaturan awal */
    if(!(S.sheet && (S.sheet.name==='setup' || S.sheet.name==='bawa-demo'))) openSetup();
  }
  if(S.route==='landing') app.innerHTML = vLanding();
  else if(S.route==='aktivasi') app.innerHTML = vAktivasi();
  else if(S.route==='masuk') app.innerHTML = vMasuk();
  else if(S.route==='owner'){ app.innerHTML = vOwner(); try{ S.owner && sessionStorage.setItem('igarin:di-panel', '1'); }catch(e){} }
  else if(S.route==='siapa') app.innerHTML = vSiapa();
  else {
    const pages = {riwayat:vRiwayat, laporan:vLaporan, kategori:vKategori, peraturan:vPeraturan, log:vLog, setting:vSetting, nuqtos:vNuqtos, poin:vPoin, cadangan:vCadangan, atur:vAtur};
    const tabs = {beranda:vBeranda, iuran:vIuran, riwayat:vRiwayat, tugas:vTugas, rumah:vRumah};
    const view = (S.page && pages[S.page]) || tabs[S.tab] || vBeranda;
    CH = null;
    app.innerHTML = `<div class="app">${view()}</div>${navBar()}`;
    if(CH) paintTip(CH.idx);
    gulirSaldo(pindah);
    geserInd();
  }
  cekNaikLevel();
  renderLayer();
  if(keep){
    const el = document.getElementById(keep.id);
    if(el && el !== document.activeElement){ el.focus({preventScroll:true}); try{ el.setSelectionRange(keep.s, keep.e); }catch(e){} }
  }
  window.scrollTo({top: gulirKe, behavior:'auto'});
  app.querySelectorAll('.chips').forEach((c, i)=>{
    if(chipX[i]!=null) c.scrollLeft = chipX[i];
    const on = c.querySelector('.chip.on'); if(!on) return;
    const kiri = on.offsetLeft - c.offsetLeft, kanan = kiri + on.offsetWidth;
    if(kiri < c.scrollLeft + 18) c.scrollLeft = kiri - 18;
    else if(kanan > c.scrollLeft + c.clientWidth - 18) c.scrollLeft = kanan - c.clientWidth + 18;
  });
  pxScan();
  if(S.route==='landing') gerakLanding(pindah);
}
/* pil emas di navigasi meluncur dari tab lama ke tab baru (nav digambar ulang, jadi posisi lama diingat) */
let navPos = null;
function geserInd(){
  const nav = document.querySelector('#app .nav'); if(!nav){ return; }
  const ind = nav.querySelector('.ind'), on = nav.querySelector('button.on');
  if(!ind) return;
  if(!on){ ind.style.opacity = '0'; if(navPos){ ind.style.transition = 'none'; ind.style.width = navPos.w+'px'; ind.style.transform = `translateX(${navPos.x}px)`; } return; }
  const x = on.offsetLeft, w = on.offsetWidth;
  if(navPos && navPos.x !== x && !reduceMotion){
    ind.style.transition = 'none'; ind.style.width = w+'px'; ind.style.transform = `translateX(${navPos.x}px)`; ind.style.opacity = '1';
    void ind.offsetWidth; ind.style.transition = '';
  } else {
    /* posisi sama (mis. setelah geser "sudah bayar"): nav digambar ulang, jadi pil dipasang langsung tanpa transisi supaya tidak berkedip */
    ind.style.transition = 'none'; ind.style.width = w+'px'; ind.style.transform = `translateX(${x}px)`; ind.style.opacity = '1';
    void ind.offsetWidth; ind.style.transition = '';
  }
  ind.style.width = w+'px'; ind.style.transform = `translateX(${x}px)`; ind.style.opacity = '1';
  navPos = {x, w};
}
/* landing: koreografi masuk sekali saat halaman dibuka, lalu reveal saat digulir.
   Digambar ulang (ganti tema/bahasa) -> tanpa animasi, semua langsung tampil. */
let landRv = [];
function hitungAngka(el, dari, ke, dur, tunda, fmt){
  if(!el) return;
  const t0 = performance.now() + tunda;
  el.textContent = fmt(dari);
  const step = now => {
    if(!el.isConnected) return;
    const p = Math.max(0, Math.min(1, (now - t0) / dur)), e = 1 - Math.pow(1 - p, 3);
    el.textContent = fmt(dari + (ke - dari) * e);
    if(p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
/* ---------- landing geser ---------- */
const deckGulir = new Set(); let deckHarga = false;
const deckTrack = () => document.querySelector('#app .deck-track');
/* slide landing yang sudah dilihat di sesi ini (pelacak) */
const deckLihat = new Set();
function deckPaint(){
  const tr = deckTrack(); if(!tr) return;
  const n = tr.children.length, i = Math.min(n - 1, Math.round(Math.abs(tr.scrollLeft) / Math.max(1, tr.clientWidth)));
  const sj = document.querySelector('#app .salju'); if(sj) sj.style.setProperty('--geser', Math.abs(tr.scrollLeft).toFixed(0));   // salju ikut tertiup saat digeser
  const pindah = S.deckI!==i;
  if(S.deckI!=null && pindah){ getar('ringan'); tandaiGeser(); }
  S.deckI = i;
  document.querySelectorAll('#app .deck-prog button').forEach((b, k)=>{ b.classList.toggle('done', k < i); b.classList.toggle('on', k===i); b.setAttribute('aria-current', k===i? 'step' : 'false'); });
  const akhir = i===n-1, bar = document.querySelector('#app .deck-bar');
  if(bar){ bar.classList.toggle('akhir', akhir); bar.querySelector('.deck-hint').inert = akhir; bar.querySelector('.deck-akhir').inert = !akhir; }
  /* pelacak: dulu persen gulir halaman, sekarang persen slide yang sudah dilihat */
  const pct = (i+1) / n * 100;
  for(const b of [25,50,75,100]) if(pct >= b-2 && !deckGulir.has(b)){ deckGulir.add(b); LACAK.catat('gulir', b); }
  if(tr.children[i].querySelector('#harga')){
    if(pindah || !deckHarga) muatStatBeli();
    if(!deckHarga){ deckHarga = true; LACAK.catat('harga'); }
  }
  if(!deckLihat.has(i)){ deckLihat.add(i); LACAK.catat('slide', (i+1)+'/'+n); }
  landFx(tr, i); rombonganKe(i);
  cekReveal();
}
function deckKe(i, halus=true){
  const tr = deckTrack(); if(!tr) return;
  i = Math.max(0, Math.min(tr.children.length - 1, i));
  const rtl = getComputedStyle(tr).direction==='rtl';
  tr.scrollTo({left:(rtl? -1 : 1) * i * tr.clientWidth, behavior:halus && !reduceMotion? 'smooth' : 'auto'});
}
/* petunjuk geser: setelah pengunjung sekali berpindah slide, panah berhenti berdenyut & slide tidak mengintip lagi (per sesi) */
function sudahGeser(){ try{ return sessionStorage.getItem('igarin:sudah-geser')==='1'; }catch(e){ return false; } }
function tandaiGeser(){
  try{ sessionStorage.setItem('igarin:sudah-geser', '1'); }catch(e){}
  const bar = document.querySelector('#app .deck-bar'); if(bar) bar.classList.add('tenang');
  hentikanIntip();
}
var intipT = [];
function hentikanIntip(){
  intipT.forEach(clearTimeout); intipT = [];
  const tr = deckTrack(); if(tr) [...tr.children].forEach(sl=>sl.getAnimations().forEach(x=>x.cancel()));
}
/* slide pertama bergeser 44px ke arah slide berikutnya lalu kembali, 2 kali (mulai setelah barisan avatar rapi): menunjukkan halaman ini bisa digeser */
function intipDeck(){
  hentikanIntip();
  if(reduceMotion || sudahGeser()) return;
  const sekali = () => {
    const tr = deckTrack(); if(!tr || S.route!=='landing' || S.deckI || S.sheet || sudahGeser()) return;
    const x = getComputedStyle(tr).direction==='rtl'? 44 : -44;
    [...tr.children].forEach(sl=>sl.animate([{transform:'translateX(0)'}, {transform:`translateX(${x}px)`, offset:.45}, {transform:'translateX(0)'}],
      {duration:1100, easing:'cubic-bezier(0.77, 0, 0.175, 1)'}));
  };
  intipT = [setTimeout(sekali, 2400), setTimeout(sekali, 5600)];   // setelah avatar selesai berbaris (±1,5 detik)
}
function initDeck(pindah){
  const tr = deckTrack(); if(!tr) return;
  let raf = 0;
  tr.addEventListener('scroll', ()=>{ if(!raf) raf = requestAnimationFrame(()=>{ raf = 0; deckPaint(); }); }, {passive:true});
  tr.addEventListener('pointerdown', hentikanIntip, {passive:true});
  if(pindah) S.deckI = 0;
  if(S.deckI) deckKe(S.deckI, false);
  deckPaint();
  if(!S.deckI) intipDeck();
}
addEventListener('keydown', ev=>{
  if(S.route!=='landing' || S.sheet || /INPUT|TEXTAREA|SELECT/.test((ev.target && ev.target.tagName)||'')) return;
  const maju = document.documentElement.dir==='rtl'? 'ArrowLeft' : 'ArrowRight', mundur = maju==='ArrowLeft'? 'ArrowRight' : 'ArrowLeft';
  if(ev.key===maju) deckKe((S.deckI||0) + 1); else if(ev.key===mundur) deckKe((S.deckI||0) - 1);
});
addEventListener('resize', ()=>{ if(S.route==='landing') deckKe(S.deckI||0, false); });
/* avatar landing "baris jalan": masuk satu per satu dari kiri layar, meluncur lurus dan melambat halus
   sampai berbaris rapi di tengah (±1,5 detik), tanpa dorong-dorongan. Hanya avatar yang bergerak, teks di sekitarnya diam.
   Diputar lagi setiap slide pertama dibuka kembali; mati kalau "kurangi gerakan". */
const RIBUT = {raf:0};
function mulaiRibut(){
  cancelAnimationFrame(RIBUT.raf);
  const box = document.querySelector('#app .hf-av'); if(!box || RIBUT.habis) return;
  const imgs = [...box.querySelectorAll('img')]; if(!imgs.length) return;
  imgs.forEach(el=>{ el.style.animation = 'none'; });
  if(reduceMotion) return;
  const n = imgs.length, JEDA = 120, DUR = 1000, TOTAL = (n - 1) * JEDA + DUR;
  const easeOut = x=> 1 - Math.pow(1 - x, 4);   // melambat halus di akhir, tanpa mental
  let mulai = 0, putar = true, slideTadi = S.deckI||0;
  const kiriLayar = el=> el.getBoundingClientRect().left - (parseFloat(el.dataset.gx)||0);
  const pasang = (el, x, y, rot, sx, sy)=>{ el.dataset.gx = x; el.style.transform = x||y||rot||sx!==1||sy!==1 ? `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) rotate(${rot.toFixed(2)}deg) scale(${sx.toFixed(3)},${sy.toFixed(3)})` : ''; };
  /* posisi awal: semua di luar layar sebelah kiri, berbaris sesuai urutan */
  const awal = imgs.map(el=>{ const w = el.offsetWidth; return -(kiriLayar(el) + w + 16); });
  imgs.forEach((el, i)=>{ pasang(el, awal[i], 0, 0, 1, 1); el.style.opacity = '0'; });
  const langkah = now=>{
    if(!box.isConnected) return;
    RIBUT.raf = requestAnimationFrame(langkah);
    const di = S.deckI||0;
    if(di!==0){ slideTadi = di; return; }
    if(slideTadi!==0){ slideTadi = 0; putar = true; mulai = 0; imgs.forEach((el, i)=>{ pasang(el, awal[i], 0, 0, 1, 1); el.style.opacity = '0'; }); }   // kembali ke slide 1: ulangi
    if(!putar) return;
    if(!mulai) mulai = now;
    const t = now - mulai;
    imgs.forEach((el, i)=>{
      /* yang paling kanan (depan barisan) masuk duluan, lalu berikutnya menyusul; semua meluncur lurus & melambat halus */
      const urut = n - 1 - i, t0 = urut * JEDA;
      const p = Math.max(0, Math.min(1, (t - t0) / DUR));
      if(p<=0){ pasang(el, awal[i], 0, 0, 1, 1); el.style.opacity = '0'; return; }
      const e = easeOut(p);
      pasang(el, awal[i] * (1 - e), 0, 0, 1, 1);
      el.style.opacity = Math.min(1, p * 4).toFixed(2);
    });
    if(t >= TOTAL){ putar = false; imgs.forEach(el=>{ pasang(el, 0, 0, 0, 1, 1); el.style.opacity = ''; }); }
  };
  RIBUT.raf = requestAnimationFrame(langkah);
}
/* tekan "Coba gratis" / "Login" di slide 1: avatar antre masuk ke tombolnya sambil dorong-dorongan (lebih cepat, ±1 detik),
   pil "menelan" tiap avatar, lalu lembar pilihan rumah contoh terbuka. Avatar muncul lagi pelan di tempatnya. */
function avatarMasukPil(pil, selesai, daftar, cepat){
  const box = document.querySelector('#app .hf-av'), imgs = daftar || (box? [...box.querySelectorAll('img')] : []);
  if(!imgs.length || reduceMotion || RIBUT.masuk || (!daftar && RIBUT.habis)){ selesai(); return; }
  cancelAnimationFrame(RIBUT.raf); RIBUT.masuk = true; hentikanIntip();
  /* avatar lewat DI ATAS tombol lain, tapi masuk ke BALIK tombol tujuan */
  const zLama = [pil.style.position, pil.style.zIndex];
  if(getComputedStyle(pil).position==='static') pil.style.position = 'relative';
  pil.style.zIndex = 4; imgs.forEach(el=>{ el.style.zIndex = 3; if(getComputedStyle(el).position==='static') el.style.position = 'relative'; });
  /* rombongan mini (di baris titik slide) harus melintas di atas kartu slide tapi di bawah tombol tujuan */
  const lapis = [[imgs[0].closest('.deck-prog'), 5], [pil.closest('.deck-bar'), 6]].filter(x=>x[0]);
  lapis.forEach(([e, z])=>{ e.dataset.z = e.style.zIndex; e.style.zIndex = z; if(getComputedStyle(e).position==='static') e.style.position = 'relative'; });
  imgs.forEach(el=>{ el.style.transform = ''; el.dataset.gx = 0; });
  /* kereta avatar: satu avatar (paling kanan) jalan duluan ke pil, empat lainnya terikat "tali" di belakangnya:
     diam dulu sampai talinya tegang, lalu ikut tertarik satu per satu. Tiap avatar mengecil & hilang saat masuk pil. */
  const rp = pil.getBoundingClientRect(), n = imgs.length, TALI = cepat? 22 : 34, JALAN = cepat? 300 : 620, BATAS = cepat? 1100 : 3000;
  const T = {x: rp.left + rp.width / 2, y: rp.top + rp.height / 2};
  const awal = imgs.map(el=>{ const b = el.getBoundingClientRect(); return {x: b.left + b.width / 2, y: b.top + b.height / 2}; });
  const pos = awal.map(a=>({x: a.x, y: a.y})), rot = imgs.map(()=>0);
  const urutan = imgs.map((_, i)=>n - 1 - i);          // 0 = kepala (paling kanan), lalu ke kiri
  const IO = x=> x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  /* pil "menelan" seperti cairan kental: tiap avatar masuk, goyangan jeli dimulai ulang sedikit lebih dalam lalu meredam pelan */
  let jeli = null, dalam = 0;
  const telan = ()=>{ if(jeli) return;
    dalam = 1; const a = .03;
    try{
      if(jeli) jeli.cancel();
      jeli = pil.animate([
        {transform:'scale(1,1)', borderRadius:'99px'},
        {transform:`scale(${1 + a},${1 - a * 1.4})`, borderRadius:'46% / 60%', offset:.3},
        {transform:`scale(${1 - a * .4},${1 + a * .6})`, borderRadius:'99px', offset:.65},
        {transform:'scale(1,1)', borderRadius:'99px'}], {duration:cepat? 480 : 820, easing:'cubic-bezier(.45,0,.25,1)'});
    }catch(e){}
  };
  const masuk = new Set();
  let mulai = 0, tadi = 0, tarik = 0;
  const langkah = now=>{
    if(!mulai){ mulai = now; tadi = now; }
    const t = now - mulai, f = Math.min(3, (now - tadi) / 16.7); tadi = now;
    urutan.forEach((idx, r)=>{
      const el = imgs[idx], a = awal[idx], p = pos[idx], lx = p.x;
      if(masuk.has(idx)) return;
      if(r===0){   // kepala: jalur melengkung ke pil, ease-in-out
        const q = Math.min(1, t / JALAN), e = IO(q);
        p.x = a.x + (T.x - a.x) * e; p.y = a.y + (T.y - a.y) * e - Math.sin(Math.PI * q) * 22;
      } else {       // gerbong: diam sampai kepala masuk pil, lalu yang terdepan ditarik ke pil & sisanya terseret talinya
        if(!masuk.has(urutan[0])) return;
        if(!tarik) tarik = now;
        const depan = urutan[r - 1], keDepan = masuk.has(depan) || r===1;
        const tuju = keDepan ? T : pos[depan], tali = keDepan ? 0 : TALI;
        const dx = tuju.x - p.x, dy = tuju.y - p.y, d = Math.hypot(dx, dy);
        const kuat = cepat? .12 + .2 * Math.min(1, (now - tarik) / 180) : .03 + .09 * Math.min(1, (now - tarik) / 450);   // tarikan makin kuat, jadi terasa "ditarik"
        if(d > tali){ const k = Math.min(1, (keDepan ? kuat : cepat? .7 : .5) * f), m = (d - tali) * k / d; p.x += dx * m; p.y += dy * m; }
      }
      rot[idx] += (Math.max(-14, Math.min(14, (p.x - lx) * 1.4)) - rot[idx]) * Math.min(1, .25 * f);   // condong ke arah jalan
      const sisa = Math.hypot(T.x - p.x, T.y - p.y), sk = Math.max(.5, Math.min(1, sisa / 46));
      el.style.transform = `translate(${(p.x - a.x).toFixed(1)}px,${(p.y - a.y).toFixed(1)}px) rotate(${rot[idx].toFixed(1)}deg) scale(${sk.toFixed(3)})`;
      el.style.opacity = sisa < 22 ? (sisa / 22).toFixed(2) : '';
      if(sisa < 6 || (r===0 && t >= JALAN)){ masuk.add(idx); el.style.opacity = '0'; telan(); }
    });
    if(masuk.size < n && t < BATAS){ RIBUT.raf = requestAnimationFrame(langkah); return; }
    RIBUT.masuk = false;
    pil.style.position = zLama[0]; pil.style.zIndex = zLama[1]; imgs.forEach(el=>{ el.style.zIndex = ''; });
    lapis.forEach(([e])=>{ e.style.zIndex = e.dataset.z || ''; });
    selesai();   // langsung buka pilihan, tanpa menunggu
    /* avatar kembali ke barisan, muncul pelan (terlihat lagi saat lembar ditutup) */
    if(!daftar){ RIBUT.habis = true; return; }   // slide 1: avatar sudah masuk pil, tidak muncul lagi
    setTimeout(()=>imgs.forEach((el, i)=>{ if(!el.isConnected) return; el.style.transform = ''; el.style.opacity = '';
      try{ el.animate([{opacity:0, transform:'scale(.6)'}, {opacity:1, transform:'scale(1)'}], {duration:360, delay:i * 60, easing:'cubic-bezier(.23,1,.32,1)', fill:'backwards'}); }catch(e){} }), 350);
  };
  RIBUT.raf = requestAnimationFrame(langkah);
}
/* Motion pada tombol, terinspirasi Ripple Button Animate UI dan tactile press Motion.
   Animasi dimainkan SEBELUM router mengganti DOM, sehingga tap terlihat di HP. */
function motionAktivasi(btn, selesai, ev){
  if(btn.classList.contains('kode-opening')) return;
  hentikanIntip();
  const asal=S.route, rect=btn.getBoundingClientRect();
  const pointer=ev && ev.detail>0 && Number.isFinite(ev.clientX) && Number.isFinite(ev.clientY);
  const x=pointer? Math.max(0,Math.min(rect.width,ev.clientX-rect.left)) : rect.width/2;
  const y=pointer? Math.max(0,Math.min(rect.height,ev.clientY-rect.top)) : rect.height/2;
  const diameter=Math.ceil(2*Math.hypot(Math.max(x,rect.width-x),Math.max(y,rect.height-y)));
  btn.style.setProperty('--kode-x',x+'px');
  btn.style.setProperty('--kode-y',y+'px');
  btn.style.setProperty('--kode-size',Math.max(1,diameter)+'px');
  btn.classList.add('kode-opening');
  btn.setAttribute('aria-disabled','true');
  let selesaiSekali=false, timer;
  const bersih=()=>{
    btn.classList.remove('kode-opening');
    btn.removeAttribute('aria-disabled');
    ['--kode-x','--kode-y','--kode-size'].forEach(k=>btn.style.removeProperty(k));
    btn.removeEventListener('animationend',ended);
  };
  const lanjut=()=>{
    if(selesaiSekali) return;
    selesaiSekali=true; clearTimeout(timer);
    bersih();
    if(S.route!==asal) return;
    selesai();
  };
  const ended=ev=>{
    if(ev.target===btn && ev.animationName===(reduceMotion?'kodeWarnaLembut':'kodeTap')) lanjut();
  };
  btn.addEventListener('animationend',ended);
  // Fallback bila animationend tidak datang (misalnya tampilan digambar ulang).
  timer=setTimeout(lanjut,reduceMotion?185:510);
}
/* ================= motion landing per slide =================
   Diputar sekali saat slide pertama kali dilihat (per tampilan halaman). Semua mati kalau "kurangi gerakan".
   slide 2: screenshot "hidup"  · slide 3: fitur dicentang  · slide 4: harga dicoret + koin ke 5 avatar */
const FX_OUT = 'cubic-bezier(.23,1,.32,1)', FX_IO = 'cubic-bezier(.77,0,.175,1)', FX_PEGAS = 'cubic-bezier(.34,1.56,.64,1)';
const avSrc = () => AV_LANDING.map(id=>AVATAR[id] && AVATAR[id].src).filter(Boolean);
const relatif = (el, ke) => { const a = el.getBoundingClientRect(), b = ke.getBoundingClientRect(); return {x:a.left - b.left + a.width / 2, y:a.top - b.top + a.height / 2}; };
function landFx(tr, i){
  if(reduceMotion) return;
  const sl = tr.children[i]; if(!sl || sl.dataset.fx) return;
  sl.dataset.fx = '1';
  const f = sl.querySelector('.sbs')? fxSebelum : sl.querySelector('.kf-wrap')? fxLayar : sl.querySelector('.feat')? fxFitur
    : sl.querySelector('.akn')? fxAkun : sl.querySelector('#harga')? fxHarga : null;
  if(f) f(sl);
}
/* slide 2: saldo menghitung di atas HP tengah, lalu satu belanja masuk dan saldo turun */
function fxLayar(sl){
  const w = sl.querySelector('.kf-wrap'); if(!w) return;
  const fmt = n=>nf.format(Math.round(n * 10) / 10);
  const saldo = document.createElement('div'); saldo.className = 'kf-hidup kf-saldo';
  saldo.innerHTML = '<small>'+t('Sisa saldo kas')+'</small><b>0</b><span>EGP</span>';
  const tx = document.createElement('div'); tx.className = 'kf-hidup kf-tx';
  tx.innerHTML = '<span class="kt-ic">'+ic('bag')+'</span><span class="sp"><b translate="no">Beras & minyak</b><small>Dapur · Dimas</small></span><b class="kt-n">−120</b>';
  w.append(saldo, tx);
  const angka = saldo.querySelector('b');
  saldo.animate([{opacity:0, transform:'translate(-50%,14px) scale(.85)'}, {opacity:1, transform:'translate(-50%,0) scale(1)'}], {duration:420, delay:250, easing:FX_PEGAS, fill:'both'});
  hitungAngka(angka, 0, 1262.5, 900, 350, fmt);
  tx.animate([{opacity:0, transform:'translate(-50%,0) translateX(120%) rotate(6deg)'}, {opacity:1, transform:'translate(-50%,0) translateX(0) rotate(0)'}], {duration:520, delay:1500, easing:FX_PEGAS, fill:'both'});
  setTimeout(()=>{ if(!angka.isConnected) return; hitungAngka(angka, 1262.5, 1142.5, 600, 0, fmt);
    saldo.animate([{transform:'translate(-50%,0) scale(1)'}, {transform:'translate(-50%,0) scale(1.08)', background:'#FBE5DF'}, {transform:'translate(-50%,0) scale(1)'}], {duration:500, easing:FX_OUT}); }, 1950);
}
/* slide 3: titik hijau melompat ke tiap ikon fitur, lalu ikon dicentang */
function fxFitur(sl){
  const card = sl.querySelector('.feat'); if(!card) return;
  const tis = [...card.querySelectorAll('.pt .ti')]; if(!tis.length) return;
  const jari = document.createElement('i'); jari.className = 'fx-jari'; card.appendChild(jari);
  let tadi = null;
  tis.forEach((ti, k)=>{
    setTimeout(()=>{
      if(!ti.isConnected) return;
      const p = relatif(ti, card);
      const dari = tadi || {x:p.x + 40, y:p.y + 60};
      jari.animate([{transform:`translate(${dari.x}px,${dari.y}px) scale(1)`, opacity:k? 1 : 0}, {transform:`translate(${(dari.x + p.x) / 2}px,${Math.min(dari.y, p.y) - 26}px) scale(1.1)`, opacity:1, offset:.5},
        {transform:`translate(${p.x}px,${p.y}px) scale(1)`, opacity:1}], {duration:300, easing:FX_IO, fill:'forwards'});
      tadi = p;
      setTimeout(()=>{
        jari.animate([{transform:`translate(${p.x}px,${p.y}px) scale(1)`}, {transform:`translate(${p.x}px,${p.y}px) scale(.6)`}, {transform:`translate(${p.x}px,${p.y}px) scale(1)`}], {duration:180});
        const ck = document.createElement('span'); ck.className = 'fx-ck';
        ck.innerHTML = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'; ti.appendChild(ck);
        ck.animate([{transform:'scale(0)'}, {transform:'scale(1)'}], {duration:360, easing:FX_PEGAS, fill:'both'});
        ti.animate([{transform:'scale(1)'}, {transform:'scale(1.15) rotate(-6deg)'}, {transform:'scale(1)'}], {duration:360, easing:FX_OUT});
      }, 300);
    }, 450 + k * 420);
  });
  setTimeout(()=>jari.animate([{opacity:1}, {opacity:0}], {duration:250, fill:'forwards'}), 450 + tis.length * 420 + 200);
}
/* slide 4: harga lama dicoret, harga promo jatuh & memantul, "≈ .../orang" pecah jadi 5 koin ke 5 avatar */
/* Slide harga tanpa promo: harga dibagi ke lima penghuni. */
function fxHargaTetap(sl){
  const kartu = sl.querySelector('#harga'); if(!kartu) return;
  const harga = kartu.querySelector('.price-now'), r1 = kartu.querySelector('.hr-row.r1');
  if(!harga || !r1) return;
  if(reduceMotion){ r1.classList.add('on'); return; }
  const OUT = 'cubic-bezier(.23,1,.32,1)', IO = 'cubic-bezier(.77,0,.175,1)';
  harga.animate([{opacity:0, transform:'translateY(-40px) scale(.92)'}, {opacity:1, transform:'translateY(5px) scale(1.03)', offset:.6}, {opacity:1, transform:'none'}],
    {duration:650, delay:250, easing:'ease-out', fill:'both'});
  /* 5 avatar penghuni di bawah harga */
  let baris = kartu.querySelector('.hc-rombongan');
  if(!baris){ baris = document.createElement('div'); baris.className = 'hc-rombongan'; baris.setAttribute('aria-hidden', 'true');
    baris.innerHTML = avSrc().map(src=>'<img src="'+src+'" alt="">').join(''); kartu.querySelector('.harga-inti').after(baris); }
  const imgs = [...baris.querySelectorAll('img')];
  imgs.forEach(i=>i.classList.remove('dapat'));
  baris.animate([{opacity:0, transform:'translateY(6px)'}, {opacity:1, transform:'none'}], {duration:320, delay:950, easing:OUT, fill:'both'});
  r1.classList.remove('on');
  setTimeout(()=>{
    if(!harga.isConnected) return;
    /* salinan harga dipotong 5 bagian sama lebar, tiap potong terbang ke satu penghuni */
    const hb = relatif(harga, kartu), w = harga.offsetWidth, h = harga.offsetHeight;
    imgs.forEach((img, k)=>{
      const p = harga.cloneNode(true); p.removeAttribute('data-harga'); p.className = 'price-now hr-potong'; p.setAttribute('aria-hidden', 'true');
      Object.assign(p.style, {position:'absolute', left:(hb.x - w / 2)+'px', top:(hb.y - h / 2)+'px', width:w+'px', margin:0,
        clipPath:`inset(0 ${100 - (k + 1) * 20}% 0 ${k * 20}%)`});
      kartu.appendChild(p);
      const b = relatif(img, kartu), cx = hb.x - w / 2 + w * (k * .2 + .1);
      p.animate([{transform:'none', opacity:1}, {transform:`translate(${(b.x - cx) * .5}px,${(b.y - hb.y) * .3 - 18}px) rotate(${(k - 2) * 6}deg) scale(.8)`, opacity:1, offset:.5},
        {transform:`translate(${b.x - cx}px,${b.y - hb.y}px) scale(.25)`, opacity:0}], {duration:560, delay:k * 70, easing:IO, fill:'both'})
        .onfinish = ()=>{ p.remove(); img.classList.add('dapat');
          img.animate([{transform:'scale(1)'}, {transform:'scale(1.3) translateY(-4px)'}, {transform:'scale(1)'}], {duration:360, easing:'cubic-bezier(.34,1.56,.64,1)'}); };
    });
    harga.animate([{opacity:1}, {opacity:.35}, {opacity:1}], {duration:900, easing:'ease-in-out'});
  }, 1350);
  /* baris 1: patungan 5 orang, angka menghitung dari harga penuh ke per orang */
  setTimeout(()=>{ if(!r1.isConnected) return; r1.classList.add('on');
    hitungAngka(r1.querySelector('[data-orang]'), HARGA_IDR, HARGA_ORANG, 650, 0, n=>idr(Math.round(n/1000)*1000)); }, 1950);
}
function fxHarga(sl){
  if(!ADA_PROMO) return fxHargaTetap(sl);
  const promo = sl.querySelector('#harga'); if(!promo) return;
  const coret = promo.querySelector('.strike'), harga = promo.querySelector('.price-now'), chip = promo.querySelector('.hc-org');
  if(coret){ coret.classList.add('fx'); setTimeout(()=>coret.classList.add('on'), 250); }
  if(harga) harga.animate([{opacity:0, transform:'translateY(-46px) scale(.9)'}, {opacity:1, transform:'translateY(6px) scale(1.04)', offset:.55},
    {opacity:1, transform:'translateY(-3px) scale(1)', offset:.78}, {opacity:1, transform:'none'}], {duration:700, delay:700, easing:'ease-out', fill:'both'});
  if(!chip) return;
  const baris = document.createElement('div'); baris.className = 'hc-rombongan'; baris.setAttribute('aria-hidden', 'true');
  baris.innerHTML = avSrc().map(src=>'<img src="'+src+'" alt="">').join('');
  chip.closest('.harga-chip').after(baris);
  const imgs = [...baris.querySelectorAll('img')];
  baris.animate([{opacity:0}, {opacity:1}], {duration:300, delay:1200, fill:'both'});
  setTimeout(()=>{
    if(!chip.isConnected) return;
    chip.animate([{transform:'scale(1)'}, {transform:'scale(.9)'}, {transform:'scale(1)'}], {duration:300, easing:FX_OUT});
    const a = relatif(chip, promo);
    imgs.forEach((img, k)=>{
      const b = relatif(img, promo), koin = document.createElement('i'); koin.className = 'fx-koin'; promo.appendChild(koin);
      koin.animate([{transform:`translate(${a.x}px,${a.y}px) scale(.5)`, opacity:0}, {transform:`translate(${(a.x + b.x) / 2}px,${Math.min(a.y, b.y) - 34}px) scale(1.05)`, opacity:1, offset:.45},
        {transform:`translate(${b.x}px,${b.y}px) scale(.7)`, opacity:1}], {duration:640, delay:k * 110, easing:FX_IO, fill:'both'})
        .onfinish = ()=>{ koin.remove(); img.classList.add('dapat'); img.animate([{transform:'scale(1)'}, {transform:'scale(1.3) translateY(-4px)'}, {transform:'scale(1)'}], {duration:360, easing:FX_PEGAS}); };
    });
  }, 1550);
  /* harga terasa kecil: setelah koin sampai, Rp30.000/orang dibagi lagi 12 bulan dan angkanya "menyusut" ke ±Rp2.500 */
  const bln = promo.querySelector('.hc-bulan'), nb = bln && bln.querySelector('[data-bulan]');
  if(bln && !reduceMotion){
    bln.animate([{opacity:0, transform:'translateY(10px)', filter:'blur(4px)'}, {opacity:1, transform:'none', filter:'blur(0)'}], {duration:420, delay:2500, easing:FX_OUT, fill:'both'});
    hitungAngka(nb, HARGA_ORANG, HARGA_BULAN, 1100, 2650, n=>idr(Math.round(n/100)*100));
    setTimeout(()=>{ if(!bln.isConnected) return; bln.classList.add('on');
      nb.animate([{transform:'scale(1)'}, {transform:'scale(1.18)'}, {transform:'scale(1)'}], {duration:420, easing:FX_PEGAS}); }, 3750);
    /* harga besar ikut "mengempis" sedikit, seolah bebannya berkurang */
    if(harga) harga.animate([{transform:'scale(1)'}, {transform:'scale(.94)'}, {transform:'scale(1)'}], {duration:520, delay:2650, easing:'cubic-bezier(.34,1.56,.64,1)'});
  } else if(bln) bln.classList.add('on');
}
/* rombongan: 5 avatar kecil di bawah titik slide, ikut melompat ke slide yang aktif */
function rombonganKe(i){
  const prog = document.querySelector('#app .deck-prog'); if(!prog) return;
  let rb = prog.querySelector('.rombongan');
  if(!rb){ rb = document.createElement('div'); rb.className = 'rombongan'; rb.setAttribute('aria-hidden', 'true');
    rb.innerHTML = avSrc().map(src=>'<img src="'+src+'" alt="">').join(''); prog.appendChild(rb); }
  const dot = prog.querySelectorAll('button')[i]; if(!dot) return;
  const x = relatif(dot, prog).x - rb.offsetWidth / 2;
  const tadi = rb.dataset.i;
  rb.style.transform = `translateX(${x}px)`;
  rb.classList.toggle('on', i > 0);
  if(tadi!==undefined && +tadi!==i && !reduceMotion)
    [...rb.children].forEach((img, k)=>img.animate([{transform:'translateY(0)'}, {transform:'translateY(-8px) rotate(-8deg)'}, {transform:'translateY(0)'}, {transform:'translateY(-4px) rotate(6deg)'}, {transform:'translateY(0)'}],
      {duration:520, delay:k * 45, easing:'ease-in-out'}));
  rb.dataset.i = i;
}
/* slide 5: gelembung pesan terbang (terkirim) & centang jadi biru sebelum WhatsApp dibuka */
/* "Kirim ke ketua" setelah diklik: pil miring jadi jajaran genjang lalu meluncur ke kanan (1 dtk), baru buka WhatsApp */
function pilMeluncur(btn){
  if(reduceMotion || !btn.animate) return false;
  getar('sedang');
  btn.style.pointerEvents = 'none';
  btn.animate([
    {transform:'translateX(0) skewX(0)', opacity:1},
    {transform:'translateX(-14px) skewX(12deg) scaleX(.97)', opacity:1, offset:.22},
    {transform:'translateX(8px) skewX(-22deg)', opacity:1, offset:.42},
    {transform:'translateX(115%) skewX(-26deg)', opacity:0}], {duration:1000, easing:'cubic-bezier(.65,0,.35,1)', fill:'forwards'})
    .onfinish = a=>setTimeout(()=>{ btn.getAnimations().forEach(x=>x.cancel()); btn.style.pointerEvents = '';
      btn.animate([{opacity:0, transform:'scale(.94)'}, {opacity:1, transform:'none'}], {duration:360, easing:FX_OUT}); }, 700);
  return true;
}
function pesanTerkirim(btn){
  const kotak = btn.closest('.promo-ajak'); if(!kotak || reduceMotion) return false;
  const b = kotak.querySelector('.ac-kirim'), cek = kotak.querySelector('.ac-cek'); if(!b) return false;
  const rc = b.getBoundingClientRect(), k = b.cloneNode(true);
  k.classList.add('ac-terbang'); Object.assign(k.style, {left:rc.left+'px', top:rc.top+'px', width:rc.width+'px'});
  document.body.appendChild(k);
  k.animate([{transform:'none', opacity:1}, {transform:'translateY(-30px) scale(1.04)', opacity:1, offset:.3}, {transform:'translate(40px,-220px) rotate(-8deg) scale(.4)', opacity:0}],
    {duration:460, easing:FX_IO, fill:'forwards'}).onfinish = ()=>k.remove();
  if(cek){ cek.style.animation = 'none'; cek.style.color = '#53BDEB'; }
  btn.animate([{transform:'scale(1)'}, {transform:'scale(.95)'}, {transform:'scale(1)'}], {duration:260, easing:FX_OUT});
  return true;
}
/* tombol "Beli akses rumah" di landing: atap & pintu muncul di tombol, 5 avatar jalan masuk rumah, pintu menutup, lembar beli terbuka */
/* baris 5 avatar (yang dapat koin) di slide Harga, kalau tombolnya ada di slide itu */
function barisHarga(btn){
  const promo = btn.closest('#harga'); if(!promo) return [];
  const imgs = [...promo.querySelectorAll('.hc-rombongan img')];
  return imgs.filter(img=>img.getBoundingClientRect().width > 0);
}
/* avatar yang sudah ada di layar berjalan (lompat-lompat, saling dorong) ke tengah target, mengecil & hilang di sana */
function barisMasuk(imgs, target, mulai, jeda, dur){
  const t = target.getBoundingClientRect(), tx = t.left + t.width / 2, ty = t.top + t.height / 2;
  imgs.forEach((img, k)=>{
    const b = img.getBoundingClientRect(), dx = tx - (b.left + b.width / 2), dy = ty - (b.top + b.height / 2), arah = k % 2? 1 : -1;
    img.style.position = 'relative'; img.style.zIndex = 5;
    img.animate([
      {transform:'translate(0,0) rotate(0) scale(1)', opacity:1},
      {transform:`translate(${dx * .25 + arah * 6}px,${dy * .25 - 14}px) rotate(${arah * -10}deg) scale(1.05)`, opacity:1, offset:.25},
      {transform:`translate(${dx * .55 - arah * 5}px,${dy * .55 - 6}px) rotate(${arah * 8}deg) scale(1)`, opacity:1, offset:.5},
      {transform:`translate(${dx * .85 + arah * 3}px,${dy * .85 - 8}px) rotate(${arah * -5}deg) scale(.9)`, opacity:1, offset:.78},
      {transform:`translate(${dx}px,${dy}px) rotate(0) scale(.3)`, opacity:0}], {duration:dur, delay:mulai + k * jeda, easing:'ease-in-out', fill:'both'});
  });
}
function pulihBaris(imgs){
  imgs.forEach((img, k)=>{ if(!img.isConnected) return; img.getAnimations().forEach(a=>a.cancel()); img.style.zIndex = ''; img.style.position = '';
    try{ img.animate([{opacity:0, transform:'scale(.5)'}, {opacity:1, transform:'scale(1)'}], {duration:360, delay:k * 60, easing:FX_PEGAS, fill:'backwards'}); }catch(e){} });
}
/* checkout: pindah langkah dengan isi lembar bergeser; "Sudah transfer" dapat centang hijau + koin berhamburan */
function langkahBeli(btn, ke){
  const sh = document.querySelector('#layer .sheet.beli');
  const isiDari = el=>[...el.children].filter(c=>!c.classList.contains('grab') && !c.classList.contains('sh-hd'));
  const isi = sh? isiDari(sh) : [], maju = ke > (S.step||1), GESER = 14;
  const HALUS = 'cubic-bezier(.4,0,.2,1)', MASUK = 'cubic-bezier(.22,1,.36,1)';
  const ganti = ()=>{
    const h0 = sh? sh.offsetHeight : 0;
    S.step = ke; renderLayer();
    const baru = document.querySelector('#layer .sheet.beli'); if(!baru) return;
    baru.scrollTop = 0;
    if(reduceMotion) return;
    const h1 = baru.offsetHeight;
    if(h0 && Math.abs(h1 - h0) > 2){ baru.style.overflow = 'hidden';
      baru.animate([{height:h0+'px'}, {height:h1+'px'}], {duration:420, easing:MASUK}).onfinish = ()=>{ baru.style.overflow = ''; }; }
    isiDari(baru).forEach((c, k)=>c.animate([{opacity:0, transform:`translateX(${maju? GESER : -GESER}px)`}, {opacity:1, transform:'none'}],
      {duration:420, delay:60 + k * 30, easing:MASUK, fill:'backwards'}));
  };
  if(reduceMotion || !isi.length){ ganti(); return; }
  let tunda = 0;
  if(ke===2){   // "Lanjut bayar": tombol tertekan lembut, panah meluncur keluar (tanpa hentakan)
    btn.animate([{transform:'scale(1)'}, {transform:'scale(.98)'}, {transform:'scale(1)'}], {duration:280, easing:HALUS});
    const p = btn.querySelector('svg'); if(p) p.animate([{transform:'translateX(0)', opacity:1}, {transform:'translateX(22px)', opacity:0}], {duration:260, easing:HALUS, fill:'forwards'});
    tunda = 120;
  } else if(ke===3){   // "Sudah transfer": tombol jadi centang hijau, koin berhamburan
    btn.classList.add('transfer-ok'); btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
    btn.animate([{transform:'scale(1)'}, {transform:'scale(.97)'}, {transform:'scale(1)'}], {duration:360, easing:HALUS});
    const bb = btn.getBoundingClientRect(), cx = bb.left + bb.width / 2, cy = bb.top + bb.height / 2;
    for(let k=0; k<10; k++){
      const koin = document.createElement('i'); koin.className = 'fx-koin lepas'; document.body.appendChild(koin);
      const sud = -Math.PI / 2 + (k - 4.5) * .3, jauh = 70 + (k % 3) * 22;
      koin.animate([{transform:`translate(${cx}px,${cy}px) scale(.4)`, opacity:1}, {transform:`translate(${cx + Math.cos(sud) * jauh}px,${cy + Math.sin(sud) * jauh}px) scale(1)`, opacity:1, offset:.55},
        {transform:`translate(${cx + Math.cos(sud) * jauh * 1.1}px,${cy + Math.sin(sud) * jauh + 50}px) scale(.8)`, opacity:0}], {duration:700, delay:k * 20, easing:MASUK, fill:'both'}).onfinish = ()=>koin.remove();
    }
    tunda = 620;
  }
  setTimeout(()=>{
    isi.forEach(c=>{ if(c.isConnected) c.animate([{opacity:1, transform:'none'}, {opacity:0, transform:`translateX(${maju? -GESER : GESER}px)`}], {duration:200, easing:HALUS, fill:'forwards'}); });
    setTimeout(ganti, 200);
  }, tunda);
}
/* tombol jadi centang hijau & koin emas berhamburan (kirim bukti transfer) */
function koinTombol(btn){
  btn.classList.add('transfer-ok'); const asli = btn.innerHTML;
  btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  btn.animate([{transform:'scale(1)'}, {transform:'scale(.97)'}, {transform:'scale(1)'}], {duration:360, easing:'cubic-bezier(.4,0,.2,1)'});
  const bb = btn.getBoundingClientRect(), cx = bb.left + bb.width / 2, cy = bb.top + bb.height / 2;
  for(let k=0; k<10; k++){
    const koin = document.createElement('i'); koin.className = 'fx-koin lepas'; document.body.appendChild(koin);
    const sud = -Math.PI / 2 + (k - 4.5) * .3, jauh = 70 + (k % 3) * 22;
    koin.animate([{transform:`translate(${cx}px,${cy}px) scale(.4)`, opacity:1}, {transform:`translate(${cx + Math.cos(sud) * jauh}px,${cy + Math.sin(sud) * jauh}px) scale(1)`, opacity:1, offset:.55},
      {transform:`translate(${cx + Math.cos(sud) * jauh * 1.1}px,${cy + Math.sin(sud) * jauh + 50}px) scale(.8)`, opacity:0}], {duration:700, delay:k * 20, easing:'cubic-bezier(.22,1,.36,1)', fill:'both'}).onfinish = ()=>koin.remove();
  }
  setTimeout(()=>{ if(btn.isConnected){ btn.classList.remove('transfer-ok'); btn.innerHTML = asli; } }, 2200);   // kalau kembali dari WhatsApp, tombol normal lagi
}
/* tombol salin: teks → "✓ Tersalin" hijau dengan pop, kembali setelah 1,4 detik */
function salinFx(btn){
  if(btn.dataset.asli==null) btn.dataset.asli = btn.innerHTML;
  clearTimeout(btn._salin);
  btn.classList.add('tersalin'); btn.innerHTML = ic('check') + ' ' + t('Tersalin');
  getar('sukses');
  if(!reduceMotion) btn.animate([{transform:'scale(1)'}, {transform:'scale(.9)'}, {transform:'scale(1.08)'}, {transform:'scale(1)'}], {duration:380, easing:'cubic-bezier(.34,1.56,.64,1)'});
  btn._salin = setTimeout(()=>{ if(!btn.isConnected) return; btn.classList.remove('tersalin'); btn.innerHTML = btn.dataset.asli; delete btn.dataset.asli; }, 1400);
}
function rumahMasuk(btn, selesai, k = 1){
  if(reduceMotion || btn.querySelector('.rumah')){ selesai(); return; }
  hentikanIntip();
  const pos = btn.style.position; if(getComputedStyle(btn).position==='static') btn.style.position = 'relative';
  const el = document.createElement('span'); el.className = 'rumah'; el.setAttribute('aria-hidden', 'true');
  const baris = barisHarga(btn);   // avatar yang sudah ada di atas tombol → merekalah yang masuk rumah
  el.innerHTML = '<i class="atap"></i><i class="dalam"></i><i class="daun-r"></i>' + (baris.length? '' : avSrc().map(src=>'<img src="'+src+'" alt="">').join(''));
  btn.appendChild(el);
  const $ = q=>el.querySelector(q), warna = btn.style.color;
  btn.animate([{color:getComputedStyle(btn).color}, {color:'transparent'}], {duration:160*k, fill:'forwards'});
  $('.atap').animate([{transform:'translateX(-50%) scaleY(0)'}, {transform:'translateX(-50%) scaleY(1)'}], {duration:360*k, easing:FX_PEGAS, fill:'both'});
  $('.dalam').animate([{transform:'translateX(-50%) scale(0)'}, {transform:'translateX(-50%) scale(1)'}], {duration:260*k, delay:120*k, easing:FX_PEGAS, fill:'both'});
  $('.daun-r').animate([{transform:'translateX(-50%) scale(0)'}, {transform:'translateX(-50%) scale(1)'}], {duration:260*k, delay:120*k, easing:FX_PEGAS, fill:'both'});
  $('.daun-r').animate([{transform:'translateX(-50%) perspective(120px) rotateY(0)'}, {transform:'translateX(-50%) perspective(120px) rotateY(-105deg)'}], {duration:280*k, delay:400*k, easing:FX_IO, fill:'forwards'});
  if(baris.length) barisMasuk(baris, $('.dalam'), 520*k, 90*k, 560*k);
  const lebar = btn.clientWidth;
  [...el.querySelectorAll('img')].forEach((img, j)=>{
    const dari = -lebar / 2 - 24 - j * 22;
    img.animate([{transform:`translateX(${dari}px) translateY(0)`, opacity:0}, {transform:`translateX(${dari * .6}px) translateY(-7px) rotate(-8deg)`, opacity:1, offset:.25},
      {transform:`translateX(${dari * .3}px) translateY(0) rotate(6deg)`, opacity:1, offset:.5}, {transform:'translateX(-6px) translateY(-5px) rotate(-4deg)', opacity:1, offset:.8},
      {transform:'translateX(0) translateY(0) scale(.3)', opacity:0}], {duration:560*k, delay:(520 + j * 90)*k, easing:'ease-in-out', fill:'both'});
  });
  const tutup = (520 + 4 * 90 + 560) * k;
  $('.daun-r').animate([{transform:'translateX(-50%) perspective(120px) rotateY(-105deg)'}, {transform:'translateX(-50%) perspective(120px) rotateY(0)'}], {duration:200*k, delay:tutup, easing:FX_IO, fill:'forwards'});
  setTimeout(()=>getar('kuat'), tutup + 180*k);
  setTimeout(()=>{ selesai(); setTimeout(()=>{ el.remove(); btn.getAnimations().forEach(a=>a.cancel()); btn.style.color = warna; btn.style.position = pos; pulihBaris(baris); }, 450); }, tutup + 320*k);
}
function gerakLanding(pindah){
  landRv = [];
  const land = document.querySelector('#app .land'); if(!land) return;
  initDeck(pindah);
  mulaiRibut();
  const rv = [...land.querySelectorAll('[data-rv]')];
  if(!pindah || reduceMotion){ rv.forEach(el=>el.classList.add('in')); return; }
  land.classList.add('gerak');
  land.querySelectorAll('.mock .kbar span').forEach((el, i)=>el.style.setProperty('--i', i));
  land.querySelectorAll('.feat .pt').forEach((el, i)=>el.style.setProperty('--i', i));
  const dsp = land.querySelector('.mock [data-count]');
  if(dsp) hitungAngka(dsp, 0, +dsp.dataset.count, 1100, 950, n=>nf0.format(Math.round(n)));
  landRv = rv; cekReveal();
}
/* cek posisi saat digulir (tidak bergantung IntersectionObserver, jadi konten tidak pernah tertahan tersembunyi) */
function cekReveal(){
  if(!landRv.length) return;
  const batas = innerHeight * 0.9;
  landRv = landRv.filter(el=>{
    if(!el.isConnected) return false;
    const r = el.getBoundingClientRect();
    if(r.top > batas || r.left > innerWidth/2 || r.right < innerWidth/2) return true;   // slide lain (geser) belum tampil
    el.classList.add('in');
    setTimeout(()=>el.classList.add('selesai'), 1500);   // setelah reveal, hover tidak lagi menunggu delay stagger
    if(el.id==='harga' && ADA_PROMO) hitungAngka(el.querySelector('[data-harga]'), HARGA_NORMAL, HARGA_IDR, 1200, 350, n=>idr(Math.round(n/1000)*1000));
    return false;
  });
}
addEventListener('scroll', cekReveal, {passive:true});
addEventListener('resize', cekReveal, {passive:true});
/* parallax ringan: elemen [data-px] bergeser pelan relatif ke posisi induknya di layar */
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
let pxEls = [], pxRaf = 0;
function pxScan(){ if(reduceMotion) return; pxEls = [...document.querySelectorAll('#app [data-px]')]; pxFrame(); }
function pxFrame(){
  pxRaf = 0;
  const vh = window.innerHeight;
  for(const el of pxEls){
    const host = el.parentElement; if(!host) continue;
    const r = host.getBoundingClientRect();
    if(r.bottom < -80 || r.top > vh + 80) continue;
    const off = Math.max(-22, Math.min(22, (r.top + r.height/2 - vh/2) * -(+el.dataset.px)));
    el.style.transform = `translate3d(0,${off.toFixed(1)}px,0)`;
  }
}
window.addEventListener('scroll', ()=>{ if(!pxRaf && pxEls.length) pxRaf = requestAnimationFrame(pxFrame); }, {passive:true});
window.addEventListener('resize', ()=>{ if(pxEls.length) pxFrame(); if(CH) paintTip(CH.idx); }, {passive:true});

/* angka sisa saldo bergulir dari nilai lama ke nilai baru (feedback: toggle bayar / catat langsung terasa) */
let saldoTampil = null, saldoRaf = 0;
function gulirSaldo(pindah){
  const el = document.querySelector('#app .hero-saldo .big'), h = house();
  if(!el || !h){ return; }
  const baru = r2(saldo(h)), lama = saldoTampil;
  saldoTampil = baru;
  if(pindah || lama===null || lama===baru || reduceMotion) return;
  cancelAnimationFrame(saldoRaf);
  const t0 = performance.now(), dur = 420, ease = x => 1 - Math.pow(1 - x, 3);
  const tulis = v => { el.classList.toggle('minus', v<0); el.innerHTML = (v<0?'−':'') + bigMoney(Math.abs(v)); };
  el.classList.remove('tick'); void el.offsetWidth; el.classList.add('tick');
  const step = now => { const k = Math.min(1, (now - t0) / dur), v = Math.round(lama + (baru - lama) * ease(k));
    tulis(k<1 ? v : baru); if(k<1) saldoRaf = requestAnimationFrame(step); };
  tulis(lama); saldoRaf = requestAnimationFrame(step);
  /* jaga-jaga: kalau frame animasi tertahan (tab di latar), angka akhir tetap tertulis */
  setTimeout(()=>{ if(saldoTampil===baru && el.isConnected){ cancelAnimationFrame(saldoRaf); tulis(baru); } }, dur + 80);
}
/* baris yang baru dicatat meluncur masuk sekali saja (tidak diulang saat data dimuat ulang dari server) */
const barisDianimasi = new Set();
function kelasBaru(e){
  if(!e.created || Date.now() - Date.parse(e.created) > 4000) return '';
  const k = [e.tanggal, e.nominal, e.deskripsi||e.memberId].join('|');
  if(barisDianimasi.has(k)) return '';
  barisDianimasi.add(k); return ' baru';
}
/* meninggalkan landing (Punya kode / Login / rumah contoh) mengingat slide asalnya; kembali ke landing mendarat di slide itu lagi */
function go(route){
  if(route==='aktivasi' && S.route!=='aktivasi') S.aktivasiAsal = S.route==='masuk'? 'masuk' : 'landing';
  else if(S.route==='aktivasi' && route!=='aktivasi') S.aktivasiAsal = null;
  if(S.route==='landing' && route!=='landing') S.deckKembali = S.deckI || 0;
  if(route!=='owner'){ try{ sessionStorage.removeItem('igarin:di-panel'); }catch(e){} }
  S.route = route; S.page = null; S.sheet = null; S.rulesPopup = false; S.levelUp = null; render();
  if(route==='landing' && S.deckKembali){ const i = S.deckKembali; S.deckKembali = 0; hentikanIntip(); deckKe(i, false); S.deckI = i; deckPaint(); }
}
function openTab(tab){
  if(S.page==='atur' && S.aform){
    if(!bolehKeluarAtur()) return;
    S.aform = null;
  }
  if(tab!==S.tab) S.prevTab = S.page? 'rumah' : S.tab;
  S.tab = tab; S.page = null; S.sheet = null; S.period = null; S.fk = ''; S.q = ''; render();
}
/* simpan isian lembar buka akun sebelum lembar digambar ulang */
function ownSync(){
  const fm = S.ownForm; if(!fm) return;
  if(document.getElementById('o-nama')) fm.nama = val('o-nama');
  if(document.getElementById('o-kontak')) fm.kontak = val('o-kontak');
  if(document.getElementById('o-nom')) fm.nom = val('o-nom');
}
let PM_KONFETI_HTML = '';
function closeSheet(){
  if(bayarSibuk && S.sheet?.name==='bayar') return;
  if(S.sheet?.name==='catat' && S.form?.sibuk) return;
  if(S.sheet && S.sheet.name==='setup' && needsSetup(house())) return;   // pengaturan awal tidak bisa ditutup
  if(S.wajibGanti) return;                                               // wajib ganti password sementara tidak bisa ditutup
  S.sheet = null; S.rulesPopup = false; S.levelUp = null; renderLayer();
}
/* ---------- tombol kembali (back) HP/browser ----------
   Satu entri "penjaga" di riwayat browser: tiap kali back ditekan, penjaga terambil, app mundur SATU langkah
   (tutup lembar → halaman induk → tab Beranda → slide sebelumnya → halaman utama), lalu penjaga dipasang lagi.
   Kalau sudah di paling awal, muncul konfirmasi "Keluar dari Igarin?". Penjaga dipasang setelah sentuhan pertama
   supaya browser menghormatinya (Chrome mengabaikan riwayat yang dibuat tanpa interaksi). */
let KELUAR_OK = false;
function pasangPenjaga(){
  if(KELUAR_OK || (history.state && history.state.igarin)) return;
  try{ history.pushState({igarin:1}, ''); }catch(e){}
}
addEventListener('pointerdown', pasangPenjaga, {capture:true, passive:true});
addEventListener('keydown', pasangPenjaga, {capture:true});
function kembaliSatu(){
  if(bayarSibuk && S.sheet?.name==='bayar') return true;
  if(S.sheet?.name==='catat' && S.form?.sibuk) return true;
  if(TOUR){ selesaiTur(); return true; }
  if(document.getElementById('pwa-pop')){ tutupPwaPop(); return true; }
  if(S.sheet?.name==='setup'){ suKembali(); return true; }
  if(S.wajibGanti) return true;   // lembar "Buat password baru" tidak bisa ditutup dengan tombol kembali
  if(S.sheet || S.rulesPopup || S.levelUp){ S.sheet = null; S.rulesPopup = false; S.levelUp = null; renderLayer(); return true; }
  if(S.route==='app'){
    if(S.page==='atur'){ kembaliAtur(); return true; }
    if(S.page){ openTab(S.from || 'rumah'); return true; }
    if(S.tab!=='beranda'){ openTab(S.tab==='iuran' && S.prevTab==='rumah'? 'rumah' : 'beranda'); return true; }
    return false;
  }
  if(S.route==='siapa'){
    if(S.pinFor){ S.pinFor = null; render(); return true; }
    if(S.akuNama || S.akuStep){ S.akuNama = ''; S.akuStep = null; render(); return true; }
    if(DEMO){ doKeluarDemo(); return true; }
    return false;
  }
  if(S.route==='aktivasi'){ go(S.aktivasiAsal==='masuk'? 'masuk' : 'landing'); return true; }
  if(S.route==='masuk' || S.route==='owner'){ go('landing'); return true; }
  if(S.route==='landing' && (S.deckI||0) > 0){ deckKe(S.deckI - 1); return true; }
  return false;
}
addEventListener('popstate', ev=>{
  if(KELUAR_OK || (ev.state && ev.state.igarin)) return;
  if(!kembaliSatu()){ S.sheet = {name:'keluar'}; renderLayer(); }
  try{ history.pushState({igarin:1}, ''); }catch(e){}
});
function keluarWeb(){
  KELUAR_OK = true; S.sheet = null; renderLayer();
  history.back(); setTimeout(()=>history.back(), 80);   // lepas penjaga, lalu kembali ke halaman sebelum Igarin
  setTimeout(()=>{ try{ window.close(); }catch(e){} }, 150);
  /* dibuka langsung (tidak ada halaman sebelumnya) / aplikasi terpasang: back sekali lagi menutup */
  setTimeout(()=>{ if(!document.hidden){ KELUAR_OK = false; toast('Tekan kembali sekali lagi untuk keluar.'); KELUAR_OK = true;
    setTimeout(()=>{ KELUAR_OK = false; }, 3000); } }, 450);
}
function vKeluar(){
  const demo = DEMO && S.route!=='landing';
  return `<div class="scrim center" data-a="close-scrim"><div class="sheet keluar-kartu" role="alertdialog" aria-modal="true" aria-labelledby="keluar-j">
    <div class="keluar-ic">${ic('logout')}</div>
    <h2 id="keluar-j">Keluar dari Igarin?</h2>
    ${demo? '<p class="muted">Data rumah contoh akan hilang.</p>' : ''}
    <div class="keluar-act"><button class="btn line" data-a="close">Tetap di sini</button><button class="btn" data-a="keluar-web">Keluar</button></div>
  </div></div>`;
}
/* menutup tab/jendela saat mencoba rumah contoh: data di memori hilang → peringatan bawaan browser */
addEventListener('beforeunload', ev=>{
  if(KELUAR_OK || !DEMO || S.route==='landing') return;
  ev.preventDefault(); ev.returnValue = '';
});
function ferr(msg){ LACAK.catat('error', msg); getar('gagal'); const e = document.querySelector('#layer #err-f') || document.getElementById('err-f'); if(e){ e.textContent = msg; e.hidden = false; } else toast(msg); }
const val = id => { const el = document.querySelector('#layer #'+id) || document.getElementById(id); return el? el.value.trim() : ''; };
const chk = id => { const el = document.getElementById(id); return !!(el && el.checked); };
function maybePopup(){
  const h = house(); if(!h || needsSetup(h)) return;
  const f = h.setting.popupFreq;
  if(!h.rules.some(r=>r.aktif) || f==='mati') return;
  if(f==='harian' && sessionStore.getItem('igarin:rules:'+h.id)===today()) return;
  sessionStore.setItem('igarin:rules:'+h.id, today());
  S.rulesPopup = true; S.slide = 0;
}
function afterLogin(){
  if(!DEMO) setTimeout(()=>cadanganOtomatis('Harian'), 4000);   // salinan harian di HP, di belakang layar
  S.me = getMe();
  if(!S.me){ S.route = 'siapa'; return; }
  S.route = 'app'; S.tab = 'beranda'; maybePopup();
}
/* akun rumah yang baru direset pemilik membawa tanda wajib_ganti: login pertama dipaksa membuat password baru.
   Dibaca dari server (getUser), jadi kalau penghuni lain sudah menggantinya lebih dulu, tanda ini sudah hilang. */
async function cekWajibGanti(){
  if(DEMO || !sb) return;
  try{
    const { data:{ user } } = await sb.auth.getUser();
    if(user && user.user_metadata && user.user_metadata.wajib_ganti === true){ S.wajibGanti = true; renderLayer(); }
  }catch(e){}
}
function unduh(nama, teks, type){
  try{
    const a = document.createElement('a'), json = type==='json';
    a.href = URL.createObjectURL(new Blob(json? [teks] : ['﻿'+teks], {type: json? 'application/json' : 'text/csv;charset=utf-8'})); a.download = nama;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href), 4000); toast('Berkas diunduh.');
    return true;
  }catch(e){ toast('Unduhan diblokir peramban.'); return false; }
}
const csvText = rows => rows.map(r=>r.map(x=>`"${String(x==null?'':x).replace(/"/g,'""')}"`).join(',')).join('\n');

