/* Igarin · pwa.js — Pasang ke layar utama (PWA) + daftar service worker
   (dipecah dari index.html. Urutan muat di index.html PENTING.) */
/* PWA: pasang ke layar utama.
   Status terpasang dicek otomatis tiap app dibuka / kembali ke depan:
   - dibuka sebagai app (display-mode standalone / iOS navigator.standalone) → pasti terpasang
   - Chrome Android: navigator.getInstalledRelatedApps() (manifest related_applications 'webapp')
   - event appinstalled → terpasang; beforeinstallprompt → belum terpasang (mis. sudah dihapus lagi) */
const PWA_KEY = 'igarin:pwa-terpasang', PWA_TAWAR_KEY = 'igarin:tawar-pasang', PWA_JEDA = 3*86400000;   // tawar ulang 3 hari sesudah ditutup
const modeApp = () => matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true;
let PWA_PROMPT = null, PWA_TERPASANG = modeApp() || (()=>{ try{ return localStorage.getItem(PWA_KEY)==='1'; }catch(e){ return false; } })();
function tandaiTerpasang(v){
  const beda = PWA_TERPASANG !== v; PWA_TERPASANG = v;
  try{ v? localStorage.setItem(PWA_KEY, '1') : localStorage.removeItem(PWA_KEY); }catch(e){}
  if(v) tutupPwaPop();
  if(beda && typeof render==='function' && S.route==='app' && S.tab==='rumah' && !S.page) render();   // baris "Pasang Igarin ke HP" di tab Rumah
}
async function cekTerpasang(){
  if(modeApp()) return tandaiTerpasang(true);
  try{
    if(navigator.getInstalledRelatedApps){ const apps = await navigator.getInstalledRelatedApps(); if(apps && apps.length) return tandaiTerpasang(true); }
  }catch(e){}
}
if(modeApp()) try{ localStorage.setItem(PWA_KEY, '1'); }catch(e){}
cekTerpasang();
document.addEventListener('visibilitychange', ()=>{ if(document.visibilityState==='visible') cekTerpasang(); });
try{ matchMedia('(display-mode: standalone)').addEventListener('change', e=>{ if(e.matches) tandaiTerpasang(true); }); }catch(e){}
addEventListener('beforeinstallprompt', ev=>{ ev.preventDefault(); PWA_PROMPT = ev; if(!modeApp()) tandaiTerpasang(false); if(S.sheet && S.sheet.name==='pasang') renderLayer(); });
addEventListener('appinstalled', ()=>{ PWA_PROMPT = null; tandaiTerpasang(true); LACAK.catat('pwa-terpasang', '', null, true); });
/* browser di dalam aplikasi (Facebook, Instagram, TikTok, LINE) tidak bisa memasang PWA: pengguna diarahkan ke Chrome/Safari */
const inAppBrowser = () => { const ua = navigator.userAgent;
  return /FBAN|FBAV|FB_IAB|FBIOS/.test(ua)? 'Facebook' : /Instagram/.test(ua)? 'Instagram' : /TikTok|musical_ly|BytedanceWebview/.test(ua)? 'TikTok' : /\bLine\//.test(ua)? 'LINE' : ''; };
const diHP = () => /Android|iPhone|iPad|iPod/.test(navigator.userAgent);
/* tawaran pasang hanya di halaman utama: landing (pengunjung) atau Beranda (penghuni),
   tidak saat aktivasi / login / pilih nama / pengaturan awal rumah. Sekali per sesi; setelah ditutup, ditawarkan lagi 3 hari kemudian. */
const halamanUtama = () => S.route==='landing'
  || (S.route==='app' && S.tab==='beranda' && !S.page && !!house() && !needsSetup(house()));
function tawarPasang(){
  if(PWA_TERPASANG || modeApp() || !diHP() || tawarPasang.sesi) return;
  let terakhir = 0; try{ terakhir = +localStorage.getItem(PWA_TAWAR_KEY) || 0; }catch(e){}
  if(Date.now() - terakhir < PWA_JEDA) return;
  /* belum di halaman utama, atau ada lembar/tur/tata tertib terbuka: tunggu, cek lagi nanti */
  if(!halamanUtama() || S.sheet || S.rulesPopup || TOUR || S.route==='owner'){ clearTimeout(tawarPasang.t); tawarPasang.t = setTimeout(tawarPasang, 5000); return; }
  tawarPasang.sesi = true;
  try{ localStorage.setItem(PWA_TAWAR_KEY, String(Date.now())); }catch(e){}
  tampilPwaPop();
  LACAK.catat('pasang-muncul', 'popup', null, true);
}
/* popup kecil: logo + "Pasang Igarin" + tombol. Di landing muncul di atas (tombol slide ada di bawah), di app di atas menu bawah.
   Detail langkah (iPhone / dalam app FB-IG) ada di lembar 'pasang' */
function tampilPwaPop(){
  if(document.getElementById('pwa-pop')) return;
  const el = document.createElement('div'); el.id = 'pwa-pop'; el.className = 'pwa-pop' + (S.route==='landing'? ' atas' : ' di-app'); el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', t('Pasang Igarin'));
  el.innerHTML = `<span class="pp-ic">${LOGO}</span><span class="sp"><b>${t('Pasang Igarin')}</b><small>${t('Buka dari layar utama')}</small></span>
    <button class="btn gold sm" data-a="pwa-pop">${t('Pasang')}</button><button class="x" data-a="pwa-tutup" aria-label="${t('Tutup')}">${ic('x')}</button>`;
  document.body.appendChild(el);
  requestAnimationFrame(()=>requestAnimationFrame(()=>el.classList.add('on')));
  clearTimeout(tampilPwaPop.t); tampilPwaPop.t = setTimeout(tutupPwaPop, 15000);
}
function tutupPwaPop(){
  const el = document.getElementById('pwa-pop'); if(!el) return;
  el.classList.remove('on'); setTimeout(()=>el.remove(), 320);
}
if('serviceWorker' in navigator){ addEventListener('load', ()=>{ navigator.serviceWorker.register('sw.js').catch(()=>{}); }); }
