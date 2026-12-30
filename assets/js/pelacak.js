/* Igarin · pelacak.js — Pelacak pengunjung + panel pemilik: pengunjung
   (dipecah dari index.html; isi kode tidak diubah. Urutan muat di index.html PENTING.) */
/* ---------- pelacak pengunjung (tabel jejak, 07_pelacak.sql) ----------
   Mencatat langkah pengunjung yang belum masuk ke rumah asli: dari mana datang, layar yang dibuka,
   tombol yang ditekan, error, sampai aktivasi. Hasilnya hanya terlihat di Panel pemilik → Pengunjung.
   Penghuni rumah asli yang sudah masuk tidak dilacak. */
const LACAK = (()=>{
  const ambil = k=>{ try{ return localStorage.getItem(k); }catch(e){ return null; } };
  const simpan = (k,v)=>{ try{ v==null? localStorage.removeItem(k) : localStorage.setItem(k, v); }catch(e){} };
  const acak = ()=> Math.random().toString(36).slice(2,10) + Date.now().toString(36).slice(-5);
  let sesi = null; try{ sesi = sessionStorage.getItem('igarin:sesi'); }catch(e){}
  const sesiBaru = !sesi;
  if(!sesi){ sesi = acak(); try{ sessionStorage.setItem('igarin:sesi', sesi); }catch(e){} }
  let org = ambil('igarin:org'); const orgLama = !!org;
  if(!org){ org = acak(); simpan('igarin:org', org); }
  let antre = [], tm = null, layarAkhir = '', mulai = false;
  let aktifSejak = Date.now(), detik = 0;
  /* klik yang terlalu sering / tidak bermakna tidak dicatat */
  const BISING = /^(key|amt-add|sl-dot|sl-prev|avp-geser|per|lb|fk|rj|fstat|range|f-date|f-kat|co-lain|cicil-isi|mf-|su-|tf-|kal-|own|owner|jj-)/;
  const mati = ()=> true;   /* salinan offline: pelacak dimatikan */
  const aktif = ()=> mulai && !mati() && S.route!=='owner' && !(house() && !DEMO);
  function kirim(keep){
    if(!antre.length) return;
    if(mati()){ antre = []; return; }
    const rows = antre.splice(0, 40);
    try{
      fetch(SUPABASE_URL+'/rest/v1/rpc/catat_jejak', {method:'POST', keepalive:!!keep,
        headers:{'Content-Type':'application/json', apikey:SUPABASE_ANON_KEY, Authorization:'Bearer '+SUPABASE_ANON_KEY},
        body:JSON.stringify({p_sesi:sesi, p_org:org, p_rows:rows})}).catch(()=>{});
    }catch(e){}
    if(antre.length) kirim(keep);
  }
  function catat(ev, v, x, paksa){
    if(!(paksa? mulai && !mati() : aktif())) return;
    antre.push({ev, v:v==null? '' : String(v).slice(0,150), x:x||null, d:Date.now()});
    clearTimeout(tm); tm = setTimeout(kirim, 2500);
  }
  function sumber(){
    const q = new URLSearchParams(location.search), ua = navigator.userAgent, r = document.referrer || '';
    let s = (q.get('utm_source')||'').toLowerCase(), ref = '';
    if(!s && q.get('fbclid')) s = 'facebook';
    if(r){ try{ ref = new URL(r).hostname.replace(/^www\.|^m\.|^l\.|^lm\./,''); }catch(e){} }
    if(ref === location.hostname.replace(/^www\./,'')) ref = '';
    if(!s && ref) s = /facebook|fb\.com/.test(ref)? 'facebook' : /instagram/.test(ref)? 'instagram' : /whatsapp|wa\.me/.test(ref)? 'whatsapp'
      : /google/.test(ref)? 'google' : /tiktok/.test(ref)? 'tiktok' : /t\.co$|twitter|x\.com/.test(ref)? 'x' : /t\.me|telegram/.test(ref)? 'telegram' : ref;
    const app = /FBAN|FBAV|FB_IAB|FBIOS/.test(ua)? 'fb' : /Instagram/.test(ua)? 'ig' : /WhatsApp/.test(ua)? 'wa' : /TikTok|musical_ly|BytedanceWebview/.test(ua)? 'tiktok' : '';
    if(!s && app) s = {fb:'facebook', ig:'instagram', wa:'whatsapp', tiktok:'tiktok'}[app];
    return {s: s || 'langsung', k: q.get('utm_campaign')||'', c: q.get('utm_content')||'', ref,
      hp: /Mobi|Android|iPhone|iPad/.test(ua)? 1 : 0, app, lang: (navigator.language||'').slice(0,5), w: innerWidth, lama: orgLama? 1 : 0};
  }
  /* landing sekarang slide geser (tidak digulir): persen & bagian harga dicatat dari deckPaint(), tiap slide dicatat sekali lewat catat('slide') */
  document.addEventListener('visibilitychange', ()=>{
    if(document.hidden){ detik += (Date.now()-aktifSejak)/1000; catat('pergi', Math.round(detik)); kirim(true); }
    else { aktifSejak = Date.now(); catat('balik'); }
  });
  addEventListener('pagehide', ()=> kirim(true));
  return {
    mulai(){ mulai = true; if(sesiBaru) catat('buka', location.pathname, sumber()); },
    catat,
    klik(a, v, el){
      if(!a || BISING.test(a) || (a==='go' && v==='owner')) return;
      if(a==='close' || a==='close-scrim'){ a = 'close'; v = S.sheet? S.sheet.name : ''; }
      const teks = el? (el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g,' ').trim().slice(0,50) : '';
      catat('klik', a + (v? ':'+v : ''), {teks, demo: DEMO? 1 : 0});
    },
    layar(){
      if(!aktif()) return;
      const k = (DEMO? 'demo ' : '') + (S.route==='app'? 'app/'+(S.page||S.tab) : S.route) + (S.sheet? ' +'+S.sheet.name : '') + (S.rulesPopup? ' +aturan' : '');
      if(k !== layarAkhir){ layarAkhir = k; catat('layar', k); }
    },
    mati, setMati(b){ simpan('igarin:nolacak', b? '1' : null); if(b) antre = []; }
  };
})();

/* ---------- panel pemilik: pengunjung ---------- */
const JJ_KLIK = {
  demo:'Klik "Coba gratis"',
  'demo-mulai': w=>'Masuk rumah contoh '+(w==='isi'? '(sudah berisi)' : '(kosong)'),
  'demo-beli':'Klik beli dari rumah contoh',
  sheet: w=>({checkout:'Buka "Beli akses rumah"', 'demo-pilih':'Buka pilihan rumah contoh', saran:'Buka form pesan'}[w] || 'Buka lembar '+w),
  'co-nom': w=>'Pilih nominal '+idr(w), 'co-step': w=>'Checkout ke langkah '+w,
  'co-wa':'Kirim konfirmasi bayar lewat WhatsApp', 'salin-rek':'Salin nomor rekening', 'salin-dana':'Salin nomor DANA', 'salin-nom':'Salin nominal',
  go: w=>({aktivasi:'Buka "Punya kode"', masuk:'Buka "Login"', landing:'Kembali ke halaman utama'}[w] || 'Buka '+w),
  'ajak-ketua':'Kirim ke ketua rumah (WhatsApp)', kontak: w=>'Buka form '+(w==='Pertanyaan'? '"Tanya dulu"' : '"'+w+'"'),
  'saran-kirim': w=>'Kirim pesan lewat '+(w==='ig'? 'Instagram' : 'WhatsApp'), masuk:'Tekan tombol Masuk', aktivasi:'Tekan tombol Aktifkan rumah',
  tab: w=>'Buka tab '+w, page: w=>'Buka halaman '+w, catat:'Buka form catat', edit:'Buka catatan', 'f-simpan':'Simpan catatan pengeluaran',
  'bayar-toggle':'Tandai iuran', 'sv-bayar':'Simpan pembayaran iuran', 'tugas-done':'Centang tugas selesai', 'sv-member':'Simpan penghuni',
  'q-anggota':'Tambah penghuni', 'sv-setup':'Simpan pengaturan awal', tur:'Mulai tur panduan', close: w=>'Tutup '+(w? 'lembar '+w : 'lembar'),
  'pasang-go':'Tekan "Pasang sekarang"', 'pasang-chrome':'Tekan "Buka di Chrome"',
  'pwa-pop':'Tekan "Pasang" di popup', 'pwa-tutup':'Tutup popup pasang',
  'deck-next':'Tekan tombol "Lihat selengkapnya" di landing', 'deck-ke': w=>'Loncat ke slide '+(+w+1)+' · '+(JJ_SLIDE[+w] || ''),
  'aku-lanjut':'Isi nama → Lanjut', 'aku-mode': w=>w? 'Tekan "Namaku belum ada"' : 'Kembali ke daftar nama', 'pin-cek':'Masukkan PIN',
  'set-musim': w=>'Ganti musim ke '+(w==='dingin'? 'dingin' : 'panas'), 'set-huruf': w=>'Ganti ukuran huruf ke '+w, 'set-font': w=>'Ganti jenis huruf ke '+w,
  keluar:'Keluar', aku:'Pilih nama', 'aku-simpan':'Simpan nama', 'set-bahasa': w=>'Ganti bahasa ke '+w, 'lap-kirim':'Kirim laporan PDF', rules:'Buka tata tertib'
};
const JJ_SLIDE = ['Pembuka (Coba gratis / Login)', 'Sebelum vs sesudah', 'Screenshot app', 'Daftar fitur', '1 akun banyak penghuni', 'Harga', 'Ajak ketua rumah'];
const JJ_LAYAR = {landing:'Halaman utama', aktivasi:'Punya kode', masuk:'Masuk ke rumah', siapa:'Pilih nama', owner:'Panel pemilik'};
const JJ_LEMBAR = {tampilan:'Tampilan (musim, huruf, bahasa)', pasang:'Pasang aplikasi', checkout:'Beli akses', 'demo-pilih':'Pilihan rumah contoh', saran:'Form pesan', aku:'Isi nama', aturan:'Tata tertib'};
function jjLayar(k){
  k = String(k||'');
  const demo = k.startsWith('demo '), [dasar, ...lembar] = (demo? k.slice(5) : k).split(' +');
  const d = dasar.startsWith('app/')? 'Aplikasi · '+dasar.slice(4) : (JJ_LAYAR[dasar] || dasar);
  return (demo? 'Demo · ' : '') + d + lembar.map(s=>' › '+(JJ_LEMBAR[s] || s)).join('');
}
function jjLabel(e){
  const v = e.v || '', x = e.x || {};
  switch(e.ev){
    case 'buka': return 'Buka website' + (x.lama? ' (pernah datang sebelumnya)' : '');
    case 'gulir': return 'Geser slide landing sampai '+v+'%';
    case 'slide': { const [k] = String(v).split('/'); return 'Lihat slide '+v+' · '+(JJ_SLIDE[+k-1] || ''); }
    case 'harga': return 'Melihat bagian harga';
    case 'pergi': return 'Menutup / pindah tab (total aktif '+jjDur(+v)+')';
    case 'balik': return 'Kembali ke tab Igarin';
    case 'error': return 'Error: '+v;
    case 'aktivasi-ok': return 'Aktivasi rumah berhasil'+(v? ' · '+v : '');
    case 'masuk-ok': return 'Berhasil masuk ke rumah';
    case 'pasang-muncul': return 'Muncul tawaran pasang aplikasi ('+({popup:'popup kecil', tombol:'tombol Pasang', ios:'langkah iPhone', manual:'langkah manual'}[v] || 'dari dalam '+v)+')';
    case 'pwa-terpasang': return 'Aplikasi terpasang ke HP';
    case 'layar': return jjLayar(v);
    case 'klik': {
      const [a, ...r] = v.split(':'), w = r.join(':'), f = JJ_KLIK[a];
      const s = typeof f==='function'? f(w) : f || ('Tekan '+(x.teks? '"'+x.teks+'"' : a+(w? ' ('+w+')' : '')));
      return (x.demo? 'Demo · ' : '') + s;
    }
  }
  return e.ev + (v? ': '+v : '');
}
function jjDur(d){ d = Math.max(0, Math.round(d||0)); return d < 60? d+' dtk' : Math.floor(d/60)+' mnt '+(d%60? d%60+' dtk' : ''); }
const jjKlik = (e, re)=> e.ev==='klik' && re.test(e.v||'');
/* tahap corong: dihitung "berapa sesi yang pernah sampai sini" */
const JJ_TAHAP = [
  ['Buka website', ()=>true],
  ['Geser slide sampai setengah', e=> (e.ev==='gulir' && +e.v>=50) || (e.ev==='slide' && parseInt(e.v)>=3)],
  ['Melihat bagian harga', e=> e.ev==='harga'],
  ['Klik "Coba gratis"', e=> jjKlik(e, /^demo(:|$)|^demo-mulai/)],
  ['Masuk rumah contoh', e=> jjKlik(e, /^demo-mulai/)],
  ['Mencoba fitur di rumah contoh', e=> e.ev==='klik' && e.x && e.x.demo && /^(f-simpan|sv-bayar|bayar-toggle|tugas-done|sv-member|q-anggota|sv-setup|lap-kirim|csv|sv-peraturan|q-rule)/.test(e.v||'')],
  ['Buka "Beli akses rumah"', e=> jjKlik(e, /^sheet:checkout|^demo-beli/) || (e.ev==='layar' && /\+checkout/.test(e.v||'')), 'uang'],
  ['Lanjut ke langkah bayar', e=> jjKlik(e, /^co-step:[23]/), 'uang'],
  ['Kirim konfirmasi bayar (WA)', e=> jjKlik(e, /^co-wa/), 'uang'],
  ['Aktivasi rumah berhasil', e=> e.ev==='aktivasi-ok', 'uang']
];
const JJ_LAIN = [
  ['Buka "Punya kode"', e=> jjKlik(e, /^go:aktivasi/)],
  ['Buka "Login"', e=> jjKlik(e, /^go:masuk/)],
  ['Kirim ke ketua rumah', e=> jjKlik(e, /^ajak-ketua/)],
  ['Buka form "Tanya dulu" / saran', e=> jjKlik(e, /^kontak/)],
  ['Kirim pertanyaan / saran', e=> jjKlik(e, /^saran-kirim/)],
  ['Sampai slide terakhir (Ajak ketua)', e=> e.ev==='slide' && /^(\d+)\/\1$/.test(e.v||'')],
  ['Loncat lewat titik slide', e=> jjKlik(e, /^deck-ke/)],
  ['Ganti tampilan (musim / huruf)', e=> jjKlik(e, /^set-(musim|huruf)/)],
  ['Melihat tawaran pasang aplikasi', e=> e.ev==='pasang-muncul'],
  ['Tekan "Pasang" di popup', e=> jjKlik(e, /^pwa-pop/)],
  ['Tutup popup pasang', e=> jjKlik(e, /^pwa-tutup/)],
  ['Tekan "Pasang sekarang"', e=> jjKlik(e, /^pasang-go/)],
  ['Aplikasi terpasang ke HP', e=> e.ev==='pwa-terpasang']
];
const JJ_SUMBER = {facebook:'Facebook', instagram:'Instagram', whatsapp:'WhatsApp', google:'Google', tiktok:'TikTok', x:'X / Twitter', telegram:'Telegram', langsung:'Langsung / tidak diketahui'};
function jjOlah(rows){
  const peta = new Map();
  for(const [id, org, t, ev, v, x, u] of rows){
    let s = peta.get(id);
    if(!s){ s = {id, org, t0:t, t1:t, ev:[], info:null}; peta.set(id, s); }
    s.t0 = Math.min(s.t0, t); s.t1 = Math.max(s.t1, t);
    s.ev.push({t, u: u || t*1000, ev, v, x});
    if(ev==='buka' && x) s.info = x;
  }
  return [...peta.values()].map(s=>{
    s.ev.sort((a,b)=> a.u-b.u);
    s.dur = Math.max(0, Math.round((s.ev[s.ev.length-1].u - s.ev[0].u)/1000));
    s.sumber = s.info? s.info.s : '?';
    s.tahap = JJ_TAHAP.map(([, f])=> s.ev.some(f));
    const ly = s.ev.filter(e=>e.ev==='layar'); s.akhir = ly.length? ly[ly.length-1].v : 'landing';
    return s;
  }).sort((a,b)=> b.t0-a.t0);
}
function jjWaktu(t){ return new Date(t*1000).toLocaleString('id-ID', {day:'numeric', month:'short', hour:'2-digit', minute:'2-digit'}); }
function jjPct(a, b){ return b? Math.round(a/b*100) : 0; }
function jjTop(map, n){ return [...map.entries()].sort((a,b)=> b[1]-a[1]).slice(0, n); }
function jjGrafik(L, hari, polos){
  const jam = hari===1, now = new Date(), B = [];
  let n = jam? 24 : hari || 0;
  if(!n){ const awal = Math.min(...L.map(s=>s.t0))*1000; n = Math.min(60, Math.max(1, Math.ceil((now - new Date(awal).setHours(0,0,0,0))/864e5))); }
  for(let i=n-1; i>=0; i--){
    const d = new Date(now);
    if(jam){ d.setMinutes(0,0,0); d.setHours(d.getHours()-i); } else { d.setHours(0,0,0,0); d.setDate(d.getDate()-i); }
    B.push({t:+d, sesi:0, coba:0, lbl: jam? String(d.getHours()).padStart(2,'0') : d.getDate()+'/'+(d.getMonth()+1)});
  }
  const lebar = jam? 36e5 : 864e5;
  for(const s of L){ const ms = s.t0*1000; const b = B.find(b=> ms>=b.t && ms<b.t+lebar); if(b){ b.sesi++; if(s.tahap[3]) b.coba++; } }
  const max = Math.max(1, ...B.map(b=>b.sesi)), tiap = Math.ceil(B.length/10);
  return `<div class="${polos? 'jj-polos' : 'card mt-s'}"><div class="jj-chart">${B.map(b=>`<div class="c" title="${b.lbl}: ${b.sesi} sesi, ${b.coba} klik coba">
      ${B.length<=31 && b.sesi? `<em>${b.sesi}</em>` : ''}<i style="height:${b.sesi/max*100}%"><u style="height:${b.sesi? b.coba/b.sesi*100 : 0}%"></u></i></div>`).join('')}</div>
    <div class="jj-axis">${B.map((b,i)=>`<span>${i%tiap===0 || i===B.length-1? b.lbl : ''}</span>`).join('')}</div>
    <div class="jj-leg"><span><i></i>Pengunjung</span><span><i class="g"></i>Klik coba</span></div></div>`;
}
function vJejak(){
  const j = S.jj || (S.jj = {hari:7});
  const per = `<div class="seg soft">${[[1,'24 jam'],[7,'7 hari'],[30,'30 hari'],[0,'Semua']].map(([k,l])=>
    `<button class="${j.hari===k?'on':''}" data-a="jj-hari" data-v="${k}">${l}</button>`).join('')}</div>`;
  const nol = LACAK.mati();
  const kaki = `<div class="card mt own-tools"><div class="row"><div class="sp"><b>Perangkat ini ${nol? 'tidak dihitung' : 'ikut dihitung'}</b>
      <small>${nol? 'Kunjunganmu sendiri dari HP/laptop ini tidak masuk statistik.' : 'Matikan supaya tes-tesmu sendiri tidak ikut terhitung.'}</small></div>
      <button class="btn line sm" data-a="jj-nolacak">${nol? 'Hitung lagi' : 'Jangan hitung'}</button></div>
    <button class="btn soft sm block mt-s" data-a="jj-muat">${ic('clock')} Muat ulang data</button></div>`;
  if(j.err) return per + `<div class="card mt"><div class="empty">${esc(j.err)}</div></div>` + kaki;
  if(!j.rows || j.loading) return per + `<div class="card mt"><div class="empty">Memuat data pengunjung…</div></div>` + kaki;
  const L = jjOlah(j.rows);
  if(!L.length) return per + `<div class="card mt"><div class="empty">Belum ada kunjungan tercatat di periode ini.<br>Data mulai terkumpul sejak versi ${APP_VERSION} di-upload.</div></div>` + kaki;

  const N = L.length, org = new Set(L.map(s=>s.org)).size;
  const durs = L.map(s=>s.dur).sort((a,b)=>a-b), median = durs[Math.floor(durs.length/2)];
  const cnt = JJ_TAHAP.map((_, i)=> L.filter(s=>s.tahap[i]).length);
  const PER = {1:'24 jam terakhir', 7:'7 hari terakhir', 30:'30 hari terakhir', 0:'semua waktu'}[j.hari];
  const stat = `<div class="own-hero mt">
      <span class="oh-lbl">Pengunjung · ${PER}</span><b class="oh-big">${nf0.format(N)}</b>
      <small class="oh-sub">${nf0.format(org)} perangkat · rata-rata ${jjDur(median)} di web</small>
      ${jjGrafik(L, j.hari, true)}
      <div class="oh-row">
        <div><b>${jjPct(cnt[3], N)}%</b><small>klik coba</small></div>
        <div><b>${jjPct(cnt[6], N)}%</b><small>buka beli</small></div>
        <div><b>${cnt[8]}</b><small>bayar WA</small></div>
        <div class="${cnt[9]?'ok':''}"><b>${cnt[9]}</b><small>aktivasi</small></div>
      </div>
    </div>`;

  /* corong ringkas: 6 langkah penting, angka besar, persentase lanjut di antaranya */
  const KUNCI = [0, 2, 3, 6, 8, 9];
  const corong = `<div class="sec"><h2>Corong pembelian</h2><span class="tiny">dari ${N} sesi</span></div>
    <div class="card jj-tangga">${KUNCI.map((i, k)=>{
      const c = cnt[i], lalu = k? cnt[KUNCI[k-1]] : 0, lolos = Math.min(100, jjPct(c, lalu));   // urutan boleh loncat, jadi bisa >100%
      return (k? `<div class="jj-lolos ${lalu && lolos < 30? 'rendah' : ''}"><span>↓ ${lalu? lolos+'% lanjut' : '—'}</span></div>` : '')
        + `<div class="jj-anak ${JJ_TAHAP[i][2]||''}"><span class="ja-n">${c}</span><span class="ja-t"><b>${JJ_TAHAP[i][0]}</b>
            <span class="jj-track"><i style="width:${jjPct(c, N)}%"></i></span></span><span class="ja-p">${jjPct(c, N)}%</span></div>`;
    }).join('')}</div>
    <details class="lipat mt-s"><summary><span>Semua 10 langkah</span>${ic('right')}</summary>
    <div class="card jj-funnel">${JJ_TAHAP.map(([nama,, kls], i)=>{
      const c = cnt[i], turun = i? 100 - jjPct(c, cnt[i-1]) : 0;
      return `<div class="jj-step ${kls||''}"><div class="jj-top"><b>${i+1}. ${nama}</b><span><strong>${c}</strong> · ${jjPct(c, N)}%</span></div>
        <div class="jj-track"><i style="width:${jjPct(c, N)}%"></i></div>
        ${i && cnt[i-1] && turun>0? `<span class="jj-drop ${turun>=70?'besar':''}">${turun}% hilang dari langkah sebelumnya</span>` : ''}</div>`;
    }).join('')}
    <p class="tiny" style="margin:0">Angka = jumlah sesi yang pernah sampai langkah itu (urutannya boleh loncat).</p></div></details>`;

  const lain = `<div class="card list mt-s">${JJ_LAIN.map(([nama, f])=>{ const c = L.filter(s=>s.ev.some(f)).length;
    return `<div class="jj-rank"><span>${nama}</span><b>${c}</b><small class="tiny">${jjPct(c, N)}%</small></div>`; }).join('')}</div>`;

  const grup = (kunci)=>{ const m = new Map(); for(const s of L){ const k = kunci(s); const g = m.get(k) || {n:0, coba:0, beli:0, wa:0, ok:0, dur:[]};
    g.n++; g.coba += s.tahap[3]; g.beli += s.tahap[6]; g.wa += s.tahap[8]; g.ok += s.tahap[9]; g.dur.push(s.dur); m.set(k, g); }
    return [...m.entries()].sort((a,b)=> b[1].n-a[1].n); };
  const tabel = (judul, baris)=>{ const max = Math.max(1, ...baris.map(([, g])=>g.n));
    return `<div class="card list mt-s">${judul? `<div class="jj-sub">${judul}</div>` : ''}${baris.map(([k, g])=>
      `<div class="jj-bar"><div class="jb-top"><span>${k}</span><b>${g.n}</b></div><span class="jj-track"><i style="width:${g.n/max*100}%"></i></span>
        <small>${jjPct(g.coba, g.n)}% coba · ${g.beli} buka beli · ${g.ok} aktif</small></div>`).join('')}</div>`; };
  const sumber = tabel('', grup(s=> s.sumber==='?'? 'Tidak diketahui' : esc((JJ_SUMBER[s.sumber] || s.sumber) + (s.info && s.info.k? ' · '+s.info.k : ''))));
  const alat = tabel('Jenis perangkat', grup(s=> !s.info? 'Tidak diketahui' : (s.info.hp? 'HP' : 'Komputer') + ({fb:' · dalam app Facebook', ig:' · dalam app Instagram', wa:' · dalam WhatsApp', tiktok:' · dalam TikTok'}[s.info.app] || ' · browser biasa')));
  const baruLama = tabel('Baru atau kembali', grup(s=> !s.info? 'Tidak diketahui' : s.info.lama? 'Pernah datang sebelumnya' : 'Pertama kali'));

  const akhir = new Map(); for(const s of L){ const k = jjLayar(s.akhir); akhir.set(k, (akhir.get(k)||0)+1); }
  const tombol = new Map(); for(const s of L){ new Set(s.ev.filter(e=>e.ev==='klik').map(jjLabel)).forEach(k=> tombol.set(k, (tombol.get(k)||0)+1)); }
  const err = new Map(); for(const s of L) s.ev.filter(e=>e.ev==='error').forEach(e=> err.set(e.v, (err.get(e.v)||0)+1));
  const daftar = (m, n, kosong)=> `<div class="card list mt-s">${jjTop(m, n).map(([k, c])=>
    `<div class="jj-rank"><span>${esc(k)}</span><b>${c}</b><small class="tiny">${jjPct(c, N)}%</small></div>`).join('') || `<div class="empty">${kosong}</div>`}</div>`;

  const buka = j.buka, tampil = L.slice(0, j.lagi? 200 : 12);
  const sesi = `<div class="card list mt-s">${tampil.map(s=>{
    const info = s.info || {}, tg = [];
    tg.push(`<span class="tag">${esc(s.sumber==='?'? 'sumber ?' : JJ_SUMBER[s.sumber] || s.sumber)}</span>`);
    if(s.info) tg.push(`<span class="tag">${info.hp? 'HP' : 'Komputer'}${info.app? ' · app '+info.app.toUpperCase() : ''}</span>`);
    if(info.lama) tg.push('<span class="tag">Kembali</span>');
    if(s.tahap[3]) tg.push('<span class="tag ok">Coba gratis</span>');
    if(s.tahap[6]) tg.push('<span class="tag gold">Buka beli</span>');
    if(s.tahap[8]) tg.push('<span class="tag gold">Bayar WA</span>');
    if(s.tahap[9]) tg.push(`<span class="tag ok">${ic('check')} Aktif</span>`);
    if(s.ev.some(e=>e.ev==='error')) tg.push('<span class="tag red">Error</span>');
    const t0 = s.ev[0].u;
    return `<button class="jj-sesi" data-a="jj-sesi" data-v="${esc(s.id)}"><div class="jj-top"><b>${jjWaktu(s.t0)}</b><span>${jjDur(s.dur)} · ${s.ev.length} langkah</span></div>
        <span class="own-tags">${tg.join('')}</span></button>
      ${buka===s.id? `<ol class="jj-tl">${s.ev.map(e=>{ const d = Math.round((e.u-t0)/1000);
        const kls = e.ev==='layar'? 'lyr' : e.ev==='error'? 'err' : /aktivasi-ok|masuk-ok/.test(e.ev)? 'ok' : JJ_TAHAP.slice(6).some(([, f])=>f(e))? 'uang' : '';
        return `<li class="${kls}"><time>+${Math.floor(d/60)}:${String(d%60).padStart(2,'0')}</time><span>${esc(jjLabel(e))}</span></li>`; }).join('')}</ol>` : ''}`;
  }).join('')}
    ${L.length > tampil.length? `<button class="btn soft sm block" style="margin:10px 14px 14px;width:calc(100% - 28px)" data-a="jj-lagi">Tampilkan ${Math.min(200, L.length) - tampil.length} sesi lagi</button>` : ''}</div>`;

  const lipat = (judul, isi, n)=> `<details class="lipat mt"><summary><span>${judul}</span>${n? `<span class="lp-n">${n}</span>` : ''}${ic('right')}</summary>${isi}</details>`;
  const nErr = [...err.values()].reduce((a, b)=>a + b, 0);
  return per + stat + corong
    + `<div class="sec"><h2>Dari mana datang</h2></div>` + sumber
    + lipat('Perangkat', alat + baruLama)
    + lipat('Aksi lain', lain)
    + lipat('Layar terakhir sebelum pergi', daftar(akhir, 10, '—'))
    + lipat('Tombol yang ditekan', daftar(tombol, 20, 'Belum ada klik.'))
    + lipat('Error yang muncul', daftar(err, 10, 'Tidak ada error.'), nErr)
    + lipat('Sesi terbaru', sesi, L.length)
    + kaki;
}
/* data pengunjung datang belakangan: kalau ada lembar terbuka, gambar panelnya saja supaya isian & keyboard-nya tidak diganggu */
function segarOwner(){
  if(S.route!=='owner') return;
  if(S.sheet) document.getElementById('app').innerHTML = vOwner(); else render();
}
async function muatJejak(){
  const j = S.jj || (S.jj = {hari:7});
  j.loading = true; j.err = ''; segarOwner();
  try{
    const { data, error } = await sb.rpc('owner_jejak', {p_passcode:S.ownerPass, p_hari:j.hari});
    if(error) throw error; j.rows = data || [];
  }catch(e){
    const m = e && e.message || '';
    j.err = /owner_jejak|function|does not exist|schema cache/i.test(m)? 'Fungsi owner_jejak belum ada. Jalankan 07_pelacak.sql di Supabase → SQL Editor.' : (m || 'Gagal memuat data.');
  }
  j.loading = false; segarOwner();
}

/* Panel pemilik tidak ditampilkan ke pengunjung: logo landing diketuk 5x (dalam 3 detik) atau alamat #pemilik */
let ketukLogo = [];
document.addEventListener('click', ev=>{
  if(S.route!=='landing' || !ev.target.closest || !ev.target.closest('[data-pemilik]')) return;
  const t = Date.now(); ketukLogo = ketukLogo.filter(x=>t - x < 3000).concat(t);
  if(ketukLogo.length >= 5){ ketukLogo = []; go('owner'); }
});
function cekHashPemilik(){ if(location.hash==='#pemilik' && S.route!=='owner'){ history.replaceState(null, '', location.pathname + location.search); go('owner'); } }
addEventListener('hashchange', cekHashPemilik);

/* panel pemilik tetap terbuka setelah reload: kata sandi diingat di HP/laptop ini 30 hari (hapus lewat tombol Keluar di panel) */
const OWN_KEY = 'igarin:pemilik';
function ownIngat(pass){ try{ localStorage.setItem(OWN_KEY, JSON.stringify({p:pass, s:Date.now() + 30*864e5})); }catch(e){} }
function ownLupa(){ try{ localStorage.removeItem(OWN_KEY); }catch(e){} }
async function ownPulih(){
  let x = null; try{ x = JSON.parse(localStorage.getItem(OWN_KEY) || 'null'); }catch(e){}
  if(!x || !x.p || !(x.s > Date.now()) || !sb) return false;
  try{
    const { data, error } = await sb.rpc('owner_bundle', {p_passcode:x.p}); if(error || !data) throw error;
    S.owner = data; S.ownerPass = x.p; S.route = 'owner'; S.ownTab = S.ownTab || 'minggu'; ownIngat(x.p); return true;
  }catch(e){ ownLupa(); return false; }
}
let ownDiPanel = false; try{ ownDiPanel = sessionStorage.getItem('igarin:di-panel')==='1'; }catch(e){}

