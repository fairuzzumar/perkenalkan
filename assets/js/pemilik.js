/* Igarin · pemilik.js — Panel pemilik (penjualan, stok kode, client)
   (dipecah dari index.html; isi kode tidak diubah. Urutan muat di index.html PENTING.) */
/* ---------- panel pemilik ---------- */
function vOwner(){
  if(!S.owner) return `<div class="land">${landHead('Panel pemilik','Khusus penjual Igarin: stok kode dan rekap penjualan.')}
    <div class="card"><label class="f"><span>Kata sandi pemilik</span><input id="ownpass" class="in" type="password"></label>
      <div id="err-f" class="err" hidden></div><button class="btn block" data-a="owner-unlock">Buka panel</button></div></div>`;
  const tab = ['minggu','jejak','client','kode'].includes(S.ownTab)? S.ownTab : 'minggu';
  const o = S.owner, st = ownStok(o);
  const NAV = [['minggu','Ringkasan','home'],['jejak','Pengunjung','globe'],['client','Client','user'],['kode','Stok kode','key']];
  const nav = NAV.map(([k, l, i])=>`<button class="o2-nv${tab===k?' on':''}" data-a="own-tab" data-v="${k}"${tab===k?' aria-current="page"':''}>${ic(i)}<span>${l}</span>
      ${k==='client' && st.terkirim.length? `<em>${st.terkirim.length}</em>` : ''}</button>`).join('');
  const isi = tab==='jejak'? `<h1 class="o2-h">Pengunjung</h1>${vJejak()}`
    : tab==='client'? ownClient(st) : tab==='kode'? ownKode(st) : ownMinggu(o, st);
  return `<div class="own2">
    <aside class="o2-side">
      <div class="o2-logo">igarin<span>.</span></div>
      <span class="o2-grp">Umum</span>
      <nav class="o2-nav" aria-label="Panel pemilik">${nav}</nav>
      <span class="o2-grp">Alat</span>
      <button class="o2-nv" data-a="own-csv">${ic('download')}<span>Unduh CSV</span></button>
      <button class="o2-nv" data-a="own-batch">${ic('plus')}<span>Tambah 100 kode</span></button>
      <button class="o2-nv o2-out" data-a="own-keluar">${ic('logout')}<span>Keluar</span></button>
    </aside>
    <main class="o2-main">
      <header class="o2-top"><span class="o2-logo">igarin<span>.</span></span><span class="sp"></span>
        <button class="o2-ic" data-a="own-new" aria-label="Buka akun client baru">${ic('plus')}</button>
        <button class="o2-ic" data-a="own-keluar" aria-label="Keluar dari panel">${ic('logout')}</button></header>
      ${isi}
    </main>
    <nav class="o2-pil" aria-label="Panel pemilik">${nav}</nav>
  </div>`;
}
/* tanggal lokal YYYY-MM-DD dari detik unix (untuk mengelompokkan sesi pengunjung per hari) */
const ownTgl = t => iso(new Date(t*1000));
const ownHariNama = d => ['Min','Sen','Sel','Rab','Kam','Jum','Sab'][new Date(d+'T00:00:00').getDay()];
/* "Ringkasan": rentang (hari ini / 7 / 30 hari) → 4 angka, daftar "Perlu tindakan", lalu satu umpan aktivitas
   yang dikelompokkan per tanggal (terbaru di atas). Tanggal bisa dipilih untuk melihat satu hari saja. */
function ownMinggu(o, st){
  const R = [1,7,30].includes(S.ownRentang)? S.ownRentang : 7;
  const H = []; for(let i=0; i<R; i++) H.push(dShift(today(), -i));             // terbaru dulu
  const pilih = S.ownTgl && S.ownTgl <= today()? S.ownTgl : null;
  const hari = pilih? [pilih] : H;
  const j = S.jj || {}, L = j.rows && !j.loading? jjOlah(j.rows) : null, cukup = L && (j.hari===0 || (pilih? pilih >= dShift(today(), -(j.hari - 1)) : j.hari >= R));
  const sesi = {}; if(L) L.forEach(s=>{ const d = ownTgl(s.t0); (sesi[d] || (sesi[d] = [])).push(s); });
  const jual = st.sales.filter(x=>hari.includes(x.tanggal) && +x.nominal>0), uang = jual.reduce((t, x)=>t + (+x.nominal||0), 0);
  const nSesi = hari.reduce((t, d)=>t + (sesi[d]||[]).length, 0), nCoba = hari.reduce((t, d)=>t + (sesi[d]||[]).filter(s=>s.tahap[3]).length, 0);
  const nAktif = st.aktif.filter(c=>hari.includes(String(c.tgl_terpakai||'').slice(0,10))).length;
  const tunggu = st.sales.filter(x=>{ const c = st.byKode[x.kode]; return !(c && c.status==='terpakai'); })
    .sort((a, b)=>String(a.tanggal).localeCompare(String(b.tanggal)));
  const lama = d=>{ const n = Math.round((new Date(today()) - new Date(d)) / 864e5); return n<=0? 'hari ini' : n===1? 'kemarin' : n+' hari lalu'; };
  const judulTgl = d=> d===today()? 'Hari ini' : d===dShift(today(), -1)? 'Kemarin' : ownHariNama(d)+', '+dLabel(d).replace(/ \d{4}$/, '');
  const baris = (warna, ikon, utama, sub, kanan)=> `<div class="o2-row"><span class="o2-bul ${warna}">${ikon}</span>
      <span class="bd"><b>${utama}</b>${sub? `<small>${sub}</small>` : ''}</span>${kanan? `<span class="o2-kanan">${kanan}</span>` : ''}</div>`;
  const umpan = hari.map(d=>{
    const r = [], ss = sesi[d] || [];
    st.sales.filter(x=>x.tanggal===d).forEach(x=>{ const c = st.byKode[x.kode], on = c && c.status==='terpakai';
      r.push(baris('y', 'Rp', esc(x.nama)+' beli akses', on? 'Sudah aktif' : 'Kode '+fmtKode(x.kode)+' belum dipakai', +x.nominal>0? idr(x.nominal) : 'Gratis')); });
    st.aktif.filter(c=>String(c.tgl_terpakai||'').slice(0,10)===d).forEach(c=>{ const s = st.saleByKode[c.kode];
      r.push(baris('m', ic('check'), esc(c.nama_rumah||'Rumah baru')+' aktif', s? 'Client: '+esc(s.nama) : '')); });
    const wa = ss.filter(s=>s.tahap[8]).length;
    if(wa) r.push(baris('bl', ic('wa'), wa+' orang kirim bukti bayar', 'Cek chat WhatsApp'));
    if(ss.length){ const src = new Map(); ss.forEach(s=>src.set(s.sumber, (src.get(s.sumber)||0) + 1)); const [top] = jjTop(src, 1);
      r.push(baris('b', ic('globe'), ss.length+' pengunjung', ss.filter(s=>s.tahap[3]).length+' klik coba'+(top && top[0]!=='?'? ' · terbanyak '+esc(JJ_SUMBER[top[0]] || top[0]) : ''))); }
    const er = ss.flatMap(s=>s.ev.filter(e=>e.ev==='error'));
    if(er.length) r.push(baris('pk', ic('alert'), er.length+' error', esc(String(er[0].v||'').slice(0,60))));
    return r.length? `<div class="o2-grup"><h3>${judulTgl(d)}</h3><div class="o2-list">${r.join('')}</div></div>` : '';
  }).join('');
  const rentangLbl = pilih? judulTgl(pilih) : R===1? 'Hari ini' : R+' hari terakhir';
  return `<div class="o2-hd"><div class="sp"><h1 class="o2-h">Ringkasan</h1><p class="o2-sub">${rentangLbl}</p></div>
      <button class="btn o2-baru" data-a="own-new">${ic('plus')} Akun client baru</button></div>
    <div class="o2-alat">
      <div class="o2-seg" role="tablist">${[[1,'Hari ini'],[7,'7 hari'],[30,'30 hari']].map(([k, l])=>
        `<button role="tab" aria-selected="${!pilih && R===k}" class="${!pilih && R===k?'on':''}" data-a="own-rentang" data-v="${k}">${l}</button>`).join('')}</div>
      <label class="o2-tgl${pilih?' on':''}">${ic('clock')}<span>${pilih? judulTgl(pilih) : 'Pilih tanggal'}</span>
        <input type="date" data-a="own-tgl" max="${today()}" value="${pilih||''}" aria-label="Pilih tanggal"></label>
      ${pilih? `<button class="o2-hapus" data-a="own-tgl-x" aria-label="Kembali ke rentang">${ic('x')}</button>` : ''}
    </div>
    <div class="o2-stat">
      <div class="g"><b>${idr(uang)}</b><small>Pendapatan</small></div>
      <div><b>${cukup? nSesi : '…'}</b><small>${cukup? 'Pengunjung · '+jjPct(nCoba, nSesi)+'% klik coba' : 'Pengunjung · memuat'}</small></div>
      <div><b>${nAktif}</b><small>Rumah baru aktif</small></div>
      <div class="${tunggu.length?'merah':''}"><b>${tunggu.length}</b><small>Belum aktivasi</small></div>
    </div>
    <div class="o2-dua">
      <section>${tunggu.length? `<h2 class="o2-h2">Perlu tindakan <em>${tunggu.length}</em></h2>
        <div class="o2-list">${tunggu.map(x=>`<div class="o2-row"><span class="o2-bul tunggu">${ic('key')}</span>
          <span class="bd"><b>${esc(x.nama)}</b><small>Kode dikirim ${lama(x.tanggal)} · belum dipakai</small></span>
          <a class="o2-kirim" href="${ownWa(x.nama, x.kontak, x.kode)}" target="_blank" rel="noopener" data-a="own-wa" data-v="${esc(x.kode)}">Kirim ulang</a></div>`).join('')}</div>`
        : `<h2 class="o2-h2">Perlu tindakan</h2><div class="o2-list"><div class="o2-row"><span class="o2-bul m">${ic('check')}</span><span class="bd"><b>Semua client sudah aktif</b><small>Tidak ada yang perlu dikirim ulang</small></span></div></div>`}</section>
      <section><h2 class="o2-h2">Aktivitas</h2>${umpan || `<div class="o2-kosong">Belum ada aktivitas ${pilih? 'di tanggal ini' : 'di rentang ini'}.</div>`}
        ${j.err? `<p class="tiny o2-cat">Data pengunjung belum bisa dimuat: ${esc(j.err)}</p>` : ''}</section>
    </div>`;
}
/* daftar client: filter Semua / Belum aktif / Aktif, kartu berwarna seperti di "Minggu ini" */
function ownClient(st){
  const f = ['semua','tunggu','aktif'].includes(S.ownCl)? S.ownCl : 'semua';
  const aktif = x=>{ const c = st.byKode[x.kode]; return c && c.status==='terpakai'; };
  const urut = st.sales.slice().sort((a, b)=> (aktif(a) - aktif(b)) || String(b.tanggal).localeCompare(String(a.tanggal)));
  const daftar = urut.filter(x=> f==='semua' || (f==='aktif') === aktif(x));
  const nA = st.sales.filter(aktif).length;
  return `<div class="o2-hd"><h1 class="o2-h">Client</h1><button class="btn o2-baru" data-a="own-new">${ic('plus')} Akun client baru</button></div>
    <div class="o2-chip">${[['semua','Semua',st.sales.length],['tunggu','Belum aktif',st.sales.length - nA],['aktif','Aktif',nA]].map(([k, l, n])=>
      `<button class="${f===k?'on':''}" data-a="own-cl" data-v="${k}">${l} <em>${n}</em></button>`).join('')}</div>
    <div class="o2-grid">${daftar.map(x=>{ const c = st.byKode[x.kode];
      return aktif(x)
        ? `<div class="o2-cd m"><span class="o2-t"><i>${ic('check')}</i>Aktif</span><b>${esc(x.nama)} · ${esc(c.nama_rumah||'—')}</b>
            <small>${+x.nominal>0? idr(x.nominal) : 'Gratis'} · aktif ${dLabel(String(c.tgl_terpakai||'').slice(0,10))}</small>
            <button class="o2-act pk" data-a="own-reset" data-v="${esc(x.kode)}">${ic('lock')} Reset password</button></div>`
        : `<div class="o2-cd b"><span class="o2-t"><i>${ic('key')}</i>Belum aktivasi</span><b>${esc(x.nama)}</b>
            <small><span translate="no">${fmtKode(x.kode)}</span> · ${+x.nominal>0? idr(x.nominal) : 'Gratis'} · ${dLabel(x.tanggal)}</small>
            <a class="o2-act" href="${ownWa(x.nama, x.kontak, x.kode)}" target="_blank" rel="noopener" data-a="own-wa" data-v="${esc(x.kode)}">Kirim ulang WA</a></div>`;
    }).join('') || '<div class="o2-kosong">Belum ada client di sini.</div>'}</div>`;
}
/* stok kode: daftar per status + alat (tambah 100, unduh CSV) */
function ownKode(st){
  const f = ['siap','terkirim','aktif'].includes(S.filter)? S.filter : 'siap';
  const daftarKode = {siap:st.siap, terkirim:st.terkirim, aktif:st.aktif}[f], stokTipis = st.siap.length < 30;
  return `<div class="o2-hd"><h1 class="o2-h">Stok kode</h1></div>
    <div class="o2-stat tiga">
      <div class="${stokTipis?'merah':'g'}"><b>${st.siap.length}</b><small>Siap kirim</small></div>
      <div><b>${st.terkirim.length}</b><small>Terkirim, belum dipakai</small></div>
      <div><b>${st.aktif.length}</b><small>Sudah aktif</small></div>
    </div>
    <div class="o2-chip">${[['siap','Siap kirim',st.siap.length],['terkirim','Terkirim',st.terkirim.length],['aktif','Aktif',st.aktif.length]]
      .map(([k, l, n])=>`<button class="${f===k?'on':''}" data-a="own-filter" data-v="${k}">${l} <em>${n}</em></button>`).join('')}</div>
    <p class="tiny o2-cat">${{siap:'Belum pernah dikirim ke siapa pun. Kode berikutnya diambil dari sini.', terkirim:'Sudah dikirim ke client, tapi belum dimasukkan di aplikasi.', aktif:'Sudah dipakai client untuk mengaktifkan rumah.'}[f]}</p>
    <div class="card list">${daftarKode.slice(0,40).map(k=>{
      const sale = st.saleByKode[k.kode];
      return `<div class="tx"><span class="bd"><b translate="no" class="own-kode">${fmtKode(k.kode)}</b>
        <small>${f==='siap'? 'Batch '+k.batch : f==='terkirim'? 'Ke '+esc(sale? sale.nama : '—')+' · '+dLabel(sale&&sale.tanggal) : esc(k.nama_rumah||'—')+' · '+dLabel(String(k.tgl_terpakai||'').slice(0,10))}</small></span></div>`;
    }).join('') || '<div class="empty">Kosong.</div>'}
      ${daftarKode.length>40? `<p class="tiny center" style="padding:10px 0 12px">+${daftarKode.length-40} kode lain · lihat lengkap di CSV</p>` : ''}</div>
    <div class="card mt own-tools">
      <div class="row"><div class="sp"><b>Tambah stok kode</b><small>${stokTipis? '<span class="own-low">Stok siap kirim tinggal '+st.siap.length+'.</span> ' : ''}Membuat 100 kode acak baru. Perlu hanya kalau stok siap kirim hampir habis.</small></div>
        <button class="btn ${stokTipis?'':'line'} sm" data-a="own-batch">+100</button></div>
      <button class="btn soft sm block mt-s" data-a="own-csv">${ic('download')} Unduh semua kode (CSV)</button>
    </div>`;
}
/* status kode dari sudut pandang pemilik:
   siap = belum pernah dikirim · terkirim = sudah tercatat ke client tapi belum diaktifkan · aktif = sudah dipakai */
function ownStok(o){
  const codes = (o&&o.codes)||[], sales = (o&&o.sales)||[];
  const saleByKode = {}; sales.forEach(x=>{ if(x.kode && !saleByKode[x.kode]) saleByKode[x.kode] = x; });
  const byKode = {}; codes.forEach(c=>{ byKode[c.kode] = c; });
  const siap = [], terkirim = [], aktif = [];
  codes.forEach(c=>{
    if(c.status==='terpakai') aktif.push(c);
    else if(c.status==='tersedia') (saleByKode[c.kode]? terkirim : siap).push(c);
  });
  siap.sort((a,b)=> (a.batch-b.batch) || a.kode.localeCompare(b.kode));
  return {codes, sales, byKode, saleByKode, siap, terkirim, aktif, total:codes.length};
}
const fmtKode = k => String(k||'').replace(/^(\d{3})(\d{3})(\d{3})$/, '$1 $2 $3');
/* nomor WA: yang sudah pakai kode negara (+…, 00…) dipakai apa adanya (hanya 0 nyangkut sesudah 62/20 dibuang);
   yang ditulis lokal (08…/8… Indonesia, 01…/1… Mesir) ditambah kode negaranya. Angka Arab ikut dibaca. */
function ownNomor(kontak){
  const s = String(kontak||'').replace(/[٠-٩۰-۹]/g, c=>c.charCodeAt(0) & 15);
  const intl = /^(\+|00)/.test(s.replace(/[^\d+]/g,''));
  let d = s.replace(/\D/g,'').replace(/^00/,'');
  if(/^08/.test(d)) d = '62'+d.slice(1);
  else if(/^01\d{9}$/.test(d)) d = '20'+d.slice(1);
  else if(!intl && /^8\d{8,11}$/.test(d)) d = '62'+d;
  else if(!intl && /^1[0125]\d{8}$/.test(d)) d = '20'+d;
  d = d.replace(/^(62|20)0/, '$1');
  return d.length>=10 ? d : '';
}
/* jumlah angka jelas salah (HP Mesir = 12 angka dgn 20, Indonesia = 10–14 dgn 62); negara lain tidak dinilai */
function ownSalahNomor(kontak){
  if(!kontak) return '';
  const d = ownNomor(kontak);
  if(!d) return 'Nomor WhatsApp kurang angka. Cek lagi.';
  const salah = (/^201/.test(d) && d.length!==12) || (/^628/.test(d) && d.length>14) || d.length>15;
  return salah? 'Nomor WhatsApp +'+d+' jumlah angkanya salah. Cek lagi.' : '';
}
/* pesan WhatsApp untuk client beta tester */
function ownWa(nama, kontak, kode){
  const teks = [
    'Syukroon sudah order IGARIN',
    'Ini kode aktivasi untuk rumah kamu:',
    '🔑 KODE: "' + kode + '"',
    'Cara mengaktifkannya gampang:',
    '',
    '1. Buka Igarin.app',
    '2. Pilih Punya kode (di sebelah tombol Beli akses rumah)',
    '3. Masukkan kode di atas',
    '4. Tambahkan penghuni dan data rumah',
    '',
    '🏠 1 kode = 1 rumah, setiap User ada PIN',
    '',
    '♾️ Sekali diaktifkan, aksesnya berlaku selamanya.',
    'Silakan langsung digunakan untuk mengatur kas, iuran, pengeluaran, tugas rumah, dan data penghuni. Semoga membantu! 🙌'
  ].join('\n');
  return `https://wa.me/${ownNomor(kontak)}?text=${encodeURIComponent(teks)}`;
}
/* pesan WhatsApp berisi password sementara (hasil reset oleh pemilik) */
function ownWaReset(nama, kontak, username, sandi){
  const teks = [
    'Assalamu’alaikum, ini password sementara Igarin untuk rumah kamu:',
    '',
    '👤 Username: ' + username,
    '🔑 Password sementara: ' + sandi,
    '',
    'Buka Igarin.app → Masuk. Setelah masuk, kamu langsung diminta membuat password baru.',
    'Cukup satu penghuni yang membuatnya, lalu kabari penghuni lain password barunya. 🙏'
  ].join('\n');
  return `https://wa.me/${ownNomor(kontak)}?text=${encodeURIComponent(teks)}`;
}
/* salin kode ke clipboard; dipanggil sebelum WhatsApp terbuka supaya halaman masih fokus */
function salinKode(kode){
  const cadangan = ()=>{
    const t = document.createElement('textarea'); t.value = kode; t.setAttribute('readonly',''); t.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(t); t.select(); try{ document.execCommand('copy'); }catch(e){} t.remove();
  };
  try{ navigator.clipboard.writeText(kode).catch(cadangan); }catch(e){ cadangan(); }
}
