/* Igarin · aksi.js — Semua aksi tombol (switch data-a), ketik, keyboard, geser
   (dipecah dari index.html; isi kode tidak diubah. Urutan muat di index.html PENTING.) */
/* =====================================================================
   AKSI
   ===================================================================== */
/* tombol mata di semua kolom kata sandi (bukan PIN): lihat / sembunyikan. Dipasang otomatis tiap layar digambar */
const MATA = {buka:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  tutup:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.9 17.9A10.4 10.4 0 0 1 12 19c-6.4 0-10-7-10-7a18.5 18.5 0 0 1 5.1-5.9M9.9 5.2A9.7 9.7 0 0 1 12 5c6.4 0 10 7 10 7a18.6 18.6 0 0 1-2.2 3.2M14.1 14.1a3 3 0 1 1-4.2-4.2"/><path d="M2 2l20 20"/></svg>'};
function pasangMata(root){
  (root||document).querySelectorAll('input[type="password"].in:not(.pin-in):not(.su-pin):not([data-mata])').forEach(i=>{
    i.dataset.mata = '1';
    const w = document.createElement('span'); w.className = 'pw-wrap'; i.parentNode.insertBefore(w, i); w.appendChild(i);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'pw-mata'; b.setAttribute('aria-label', 'Lihat kata sandi'); b.innerHTML = MATA.buka; w.appendChild(b);
  });
}
new MutationObserver(()=>pasangMata()).observe(document.documentElement, {childList:true, subtree:true});
document.addEventListener('click', ev=>{
  const b = ev.target.closest('.pw-mata'); if(!b) return;
  ev.preventDefault(); ev.stopPropagation();
  const i = b.parentNode.querySelector('input'), lihat = i.type==='password';
  i.type = lihat? 'text' : 'password'; b.innerHTML = lihat? MATA.tutup : MATA.buka; b.classList.toggle('on', lihat);
  b.setAttribute('aria-label', lihat? 'Sembunyikan kata sandi' : 'Lihat kata sandi');
  const n = i.value.length; i.focus(); try{ i.setSelectionRange(n, n); }catch(e){}
}, true);
document.addEventListener('click', async (ev)=>{
  const el = ev.target.closest('[data-a]'); if(!el) return;
  if(el.tagName==='SELECT' || (el.tagName==='INPUT' && el.type!=='checkbox')) return;
  const a = el.dataset.a, v = el.dataset.v, id = el.dataset.id, h = house();
  if(bayarSibuk && (S.sheet?.name==='bayar' || ['bayar-toggle','sv-bayar','keluar','ganti-aku','del-bayar','lain-hapus','f-hapus','f-simpan'].includes(a))) return toast(t('Memeriksa dan menyimpan transaksi…'));
  if(S.sheet?.name==='setup' && S.setup?.sibuk) return;
  if(S.sheet?.name==='catat' && S.form?.sibuk) return;
  if(a==='close-scrim' && ev.target !== el) return;
  const me = getMe();
  LACAK.klik(a, v, el);

  switch(a){
    /* ---- navigasi ---- */
    case 'go': if(v==='aktivasi' && el.classList.contains('kode-btn') && (S.route==='landing' || S.route==='masuk')) return motionAktivasi(el, ()=>go('aktivasi'), ev);   // feedback tombol sebelum transisi
            return go(v);
    case 'tab': return openTab(v);
    case 'set-ulangi': return simpanSetelan(el.closest('label').querySelector('input'), h);
    case 'page': S.from = S.page? S.from : S.tab; S.page = v; S.sheet = null; S.period = null; if(v==='cadangan'){ S.snaps = null; muatSnap(); } return render();

    /* ---- cadangan & pulihkan ---- */
    case 'cad-unduh': case 'cad-bagikan': {
      const teks = el.innerHTML; el.disabled = true; el.textContent = 'Menyiapkan…';
      try{
        const c = await buatCadangan();
        if(a==='cad-bagikan'){
          const file = new File([JSON.stringify(c)], namaFileCadangan(c), {type:'application/json'});
          if(navigator.canShare && navigator.canShare({files:[file]})){
            try{ await navigator.share({files:[file], title:'Cadangan Igarin'}); try{ sessionStore.setItem(UNDUH_KEY(h), new Date().toISOString()); }catch(e){} toast('Cadangan dibagikan.'); }
            catch(e){ if(e && e.name!=='AbortError') unduhCadangan(c); }
          } else unduhCadangan(c);
        } else unduhCadangan(c);
        if(!DEMO) simpanSnap(c, 'Saat diunduh').catch(()=>{});
      }catch(err){ toast('Gagal membuat cadangan: '+(err.message||err)); }
      if(el.isConnected){ el.disabled = false; el.innerHTML = teks; }
      render();
      return;
    }
    case 'cad-buat': {
      el.disabled = true;
      try{ await simpanSnap(await buatCadangan(), 'Manual'); toast('Salinan disimpan di HP ini.'); }
      catch(err){ toast('Gagal menyimpan salinan: '+(err.message||err)); }
      if(el.isConnected) el.disabled = false;
      return;
    }
    case 'cad-hp-unduh': case 'cad-hp-pulih': {
      let rec = null; try{ rec = await IDB.get(v); }catch(e){}
      if(!rec || !rec.isi) return toast('Salinan tidak ditemukan.');
      if(a==='cad-hp-unduh') return unduhCadangan(rec.isi);
      const err = cekCadangan(rec.isi); if(err) return toast(err);
      S.pulih = {c:rec.isi, sumber:'salinan di HP'}; S.sheet = {name:'pulihkan'}; return renderLayer();
    }
    case 'pl-go': {
      if(val('pl-word')!=='PULIHKAN') return ferr('Ketik PULIHKAN dengan huruf besar.');
      const c = S.pulih && S.pulih.c; if(!c) return closeSheet();
      el.disabled = true; el.textContent = 'Menyimpan salinan data sekarang…';
      /* pengaman: data sekarang disalin dulu. Gagal simpan di HP -> diunduh sebagai file. Gagal dibaca dari server -> batal. */
      let kini;
      try{ kini = await buatCadangan(); }
      catch(err){ el.disabled = false; el.textContent = 'Coba lagi'; return ferr('Data sekarang tidak terbaca dari server, pemulihan dibatalkan supaya aman. '+(err.message||'')); }
      try{ if(!DEMO) await simpanSnap(kini, 'Sebelum pulihkan'); }
      catch(e){ unduhCadangan(kini); }
      el.textContent = 'Memulihkan…';
      try{ await pulihkanCadangan(h, c); }
      catch(err){ el.disabled = false; el.textContent = 'Coba lagi';
        return ferr('Pemulihan terhenti: '+(err.message||err)+'. Data sebelum pemulihan ada di "Salinan otomatis di HP ini".'); }
      S.sheet = null; S.pulih = null; S.page = null; S.tab = 'beranda';
      if(!aktif(house()).some(m=>m.nama===getMe())) setMe('');
      if(!getMe()) S.route = 'siapa';
      render(); toast('Data berhasil dipulihkan.');
      return;
    }
    case 'page-from-sheet':
      if(S.page==='atur' && !bolehKeluarAtur()) return;
      S.from = S.page? S.from : S.tab; S.sheet = null; S.rulesPopup = false; S.levelUp = null; S.page = v; return render();
    case 'lb': S.lb = v; return render();
    case 'per': S.period = pShift(S.period||thisPeriod(), +v); return render();
    case 'per-kini': S.period = null; return render();
    case 'range': S.range = v; return render();
    case 'fk': S.fk = v; return render();
    case 'rj': S.rj = v; return render();
    case 'fstat': S.fstat = v; return render();
    /* centang tugas: kotak langsung tercentang (feedback), data & poin menyusul, gambar ulang setelah transisi selesai */
    /* pengunjung yang bukan ketua rumah: kirim pesan siap pakai + link ke ketua rumah lewat WhatsApp */
    case 'ajak-ketua': {
      const link = 'www.igarin.app';
      const teks = ['Assalamu\'alaikum 👋','',
        'Aku nemu app buat ngatur rumah kita: Igarin.',
        '• Catat pengeluaran & sisa kas rumah',
        '• Hitung iuran tiap orang',
        '• Bagi tugas rumah + laporan bulanan PDF','',
        'Sekali bayar '+idr(HARGA_IDR)+' untuk 1 rumah, kalau dibagi 5 orang cuma ≈'+idr(Math.ceil(HARGA_IDR/5/1000)*1000)+'/orang.',
        'Bisa dicoba gratis dulu tanpa daftar:', link].join('\n');
      const bukaWa = ()=>window.open('https://wa.me/?text=' + encodeURIComponent(teks), '_blank', 'noopener');
      if(pilMeluncur(el)) setTimeout(()=>{ if(!bukaWa()) location.href = 'https://wa.me/?text=' + encodeURIComponent(teks); }, 1000); else bukaWa();   // 1 dtk masih dalam izin klik browser; kalau popup diblok, pindah langsung
      return toast('Pilih ketua rumahmu di WhatsApp untuk mengirim pesannya.');
    }
    case 'tugas-wa': {
      const teks = pesanTugasGrup(h);
      window.open('https://wa.me/?text=' + encodeURIComponent(teks), '_blank', 'noopener');
      if(me) catatLog(me, 'Kirim pengingat tugas ke grup', 'task_done');
      return toast('Pilih grup WhatsApp rumah untuk mengirim pengingat.');
    }
    case 'bawa-demo-ya': {
      const c = S.pulihDemo; if(!c) return closeSheet();
      el.disabled = true; el.textContent = 'Menyalin data…';
      try{ await pulihkanCadangan(h, c); }
      catch(err){ el.disabled = false; el.textContent = 'Coba lagi'; return ferr('Gagal menyalin data: '+(err.message||err)); }
      try{ localStorage.removeItem(DEMO_BAWA_KEY); }catch(e){}
      S.pulihDemo = null; S.sheet = null; S.route = 'siapa'; render(); toast('Data rumah percobaan sudah dipindahkan ke sini.');
      return;
    }
    case 'keluar-web': return keluarWeb();
    case 'pwa-tutup': return tutupPwaPop();
    case 'bersih-tutup': try{ localStorage.setItem(BERSIH_KEY(v), String(Date.now())); }catch(e){} return render();
    case 'pwa-pop': {
      tutupPwaPop();
      if(PWA_PROMPT && !inAppBrowser()){
        PWA_PROMPT.prompt();
        const { outcome } = await PWA_PROMPT.userChoice; PWA_PROMPT = null;
        if(outcome==='accepted') toast('Igarin sedang dipasang…');
        return;
      }
      S.sheet = {name:'pasang', auto:true}; return renderLayer();   // iPhone / browser dalam app: tampilkan langkahnya
    }
    case 'pasang-go': {
      if(!PWA_PROMPT) return;
      PWA_PROMPT.prompt();
      const { outcome } = await PWA_PROMPT.userChoice; PWA_PROMPT = null;
      if(outcome==='accepted'){ closeSheet(); toast('Igarin sedang dipasang…'); } else render();
      return;
    }
    case 'bawa-demo-tidak': try{ localStorage.removeItem(DEMO_BAWA_KEY); }catch(e){} S.pulihDemo = null; S.sheet = null; return render();   // render: rumah kosong -> pengaturan awal terbuka
    case 'tugas-ics': if(butuhNama()) return; S.kal = null; S.sheet = {name:'kalender'}; return renderLayer();
    case 'kal-hari': kalSync().hari = +v; return renderLayer();
    case 'tugas-ics-unduh': {
      const o = kalSync();
      try{ sessionStore.setItem(JAM_KEY, o.jam); sessionStore.setItem(KAL_KEY, JSON.stringify({jam:o.jam, hari:o.hari, tgl:o.tgl})); }catch(e){}
      const nama = getMe(), teks = buatIcs(h, nama, o);
      try{
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([teks], {type:'text/calendar;charset=utf-8'}));
        a.download = 'igarin-tugas-' + nama.toLowerCase().replace(/[^a-z0-9]+/g,'-') + '.ics';
        document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href), 4000);
      }catch(e){ return toast('Unduhan diblokir peramban.'); }
      S.sheet = null; renderLayer();
      return toast('File kalender diunduh. Buka filenya untuk menambahkan tugas ke Kalender HP.');
    }
    case 'gl-edit': {
      const g = h.tarif.giliran.find(x=>x.id===v), td = today();
      S.gform = g? {id:g.id, t:g.t, pola:g.pola, hari:g.hari.slice(), tgl:g.tgl.slice()}
        : {id:null, t:'', pola:'pekan', hari:[hariDari(td)], tgl:[+td.slice(8,10)]};
      S.sheet = {name:'giliran'}; return renderLayer();
    }
    case 'gf-pola': syncGForm(); S.gform.pola = v; return renderLayer();
    case 'gf-hari': case 'gf-tgl': {
      syncGForm(); const k = a==='gf-hari'? 'hari' : 'tgl', n = +v, f = S.gform;
      f[k] = f[k].includes(n)? f[k].filter(x=>x!==n) : f[k].concat(n).sort((x,y)=>x-y);
      return renderLayer();
    }
    case 'gf-simpan': case 'gf-hapus': {
      syncGForm(); const f = S.gform, t = (f.t||'').trim();
      if(!h.hasProfil) return ferr('Jalankan migrasi SQL profil dulu.');
      let list = h.tarif.giliran.map(x=>({...x}));
      if(a==='gf-hapus'){ list = list.filter(x=>x.id!==f.id); }
      else {
        if(!t) return ferr('Isi nama tugas.');
        if(f.pola==='pekan' && !f.hari.length) return ferr('Pilih minimal satu hari.');
        if(f.pola==='bulan' && !f.tgl.length) return ferr('Pilih minimal satu tanggal.');
        if(list.some(x=>x.id!==f.id && x.t.toLowerCase()===t.toLowerCase())) return ferr('Sudah ada tugas bergilir dengan nama itu.');
        const g = {id:f.id || newId(), t, pola:f.pola, hari:f.pola==='pekan'? f.hari.slice() : [], tgl:f.pola==='bulan'? f.tgl.slice() : []};
        const i = list.findIndex(x=>x.id===g.id); if(i<0) list.push(g); else list[i] = g;
      }
      const ok = await doAction(async()=>{
        await updateRow('houses', h.id, tarifPatch(h, {giliran:list}));
        await catatLog(me, (a==='gf-hapus'? 'Hapus tugas bergilir: ' : f.id? 'Ubah tugas bergilir: ' : 'Tambah tugas bergilir: ') + (t || f.t), 'houses');
      });
      if(ok){ S.gform = null; S.sheet = null; render(); toast(a==='gf-hapus'? 'Jadwal rumah dihapus.' : 'Jadwal rumah disimpan.'); }
      return;
    }
    case 'giliran-done': {
      if(!EXTRA.doneOk) return toast('Centang tugas belum aktif. Jalankan supabase-chat-poin.sql di Supabase.');
      const g = h.tarif.giliran.find(x=>x.id===v); if(!g) return;
      if(!jadwalKena(g, today())) return toast('Bukan jadwalnya hari ini.');
      if(!me){ S.sheet = {name:'aku'}; renderLayer(); return toast('Pilih dulu namamu.'); }
      const row = giliranSelesai(g);
      if(row && row.nama!==me) return toast(t('Hanya ')+row.nama+t(' yang bisa membatalkan tugasnya.'));
      return centangTugas(el, h, me, row, row? row.nama : me, g.t);
    }
    case 'tugas-done': {
      if(!EXTRA.doneOk) return toast('Centang tugas belum aktif. Jalankan supabase-chat-poin.sql di Supabase.');
      const m = h.members.find(x=>x.id===id), tg = m && m.profil.tugas[+v]; if(!tg) return;   // jangan pakai nama t: menimpa fungsi terjemahan t()
      if(!me){ S.sheet = {name:'aku'}; renderLayer(); return toast('Pilih dulu namamu.'); }
      if(m.nama!==me) return toast(t('Hanya ')+m.nama+t(' yang bisa mencentang tugasnya sendiri.'));
      return centangTugas(el, h, me, tugasSelesai(m.nama, tg), m.nama, tg.t);
    }
    case 'del-infaq': {
      const rec = EXTRA.infaq.find(x=>x.id===id), pm = rec && h.members.find(x=>String(x.id)===rec.memberId); if(!rec) return;
      if(!me){ S.sheet = {name:'aku'}; renderLayer(); return toast('Pilih dulu namamu.'); }
      if(!confirm(t(`Hapus infaq ${pm? pm.nama+' ' : ''}${egp(rec.nominal)}?`))) return;
      EXTRA.infaq = EXTRA.infaq.filter(x=>x!==rec); bumpCalc(); render();
      try{ await deleteRow('infaq', rec.id); await catatLog(me||'—', `Hapus infaq ${pm? pm.nama : ''} ${pShort(rec.period)} ${nf.format(rec.nominal)} EGP`, 'infaq'); }
      catch(e){ EXTRA.infaq.push(rec); bumpCalc(); render(); toast('Gagal menghapus — coba lagi.'); }
      return;
    }
    case 'lain-hapus': {   // pemasukan lain (catatan lama): hanya bisa dihapus pencatatnya
      const old = (h.pemasukan||[]).find(x=>String(x.id)===String(id)); if(!old) return;
      if(!me){ S.sheet = {name:'aku'}; renderLayer(); return toast('Pilih dulu namamu.'); }
      if(old.dicatatOleh && old.dicatatOleh!=='—' && old.dicatatOleh!==me) return toast(t('Hanya ')+old.dicatatOleh+t(' yang bisa menghapus catatan ini.'));
      if(!confirm(t(`Hapus pemasukan "${old.deskripsi}" ${egp(old.nominal)}? Saldo kas berkurang ${egp(old.nominal)}.`))) return;
      return ubahKas(
        async()=>{ await deleteRow('expenses', old.id); await catatLog(me, `Hapus pemasukan lain ${old.deskripsi} ${nf.format(old.nominal)} EGP`, 'expenses'); },
        `Pemasukan dihapus · saldo −${egp(old.nominal)}`);
    }
    /* ---- obrolan ---- */
    case 'sheet':
      if(v==='member'){
        openMember(id);
        if(el.closest('.tg-kosong,.tg-atur')){
          const input = document.getElementById('m-task-new');
          if(input){
            input.closest('.mp-sec').scrollIntoView({block:'start'});
            if(!S.mform.tugas.length) input.focus({preventScroll:true});
          }
        }
        return;
      }
      if(v==='tarif') return openTarif();
      if(v==='checkout') S.step = 1;
      if(v==='checkout' && S.route==='landing' && el.closest('#app .land') && !el.closest('.sheet'))
        return rumahMasuk(el, ()=>{ S.sheet = {name:'checkout', id:null, kat:''}; S.rulesPopup = false; renderLayer(); });
      S.sheet = {name:v, id:id||null, kat:el.dataset.kat||''}; S.rulesPopup = false;
      return renderLayer();
    case 'nq-paket': S.nq = v; return render();
    case 'kontak': S.saranJenis = v; S.saranIsi = ''; S.sheet = {name:'saran'}; return renderLayer();
    case 'saran-jenis': S.saranIsi = val('saran-isi'); S.saranJenis = v; return renderLayer();
    case 'saran-kirim': {
      const isi = val('saran-isi'), jenis = S.saranJenis || 'Saran';
      if(isi.length < 5) return ferr('Tulis masukanmu dulu, minimal satu kalimat.');
      const hh = house();
      const teks = `[Igarin · ${jenis}]\n\n${isi}\n\n— ${hh? (getMe()||'Penghuni')+' · '+hh.nama : 'Pengunjung'} · Igarin ${APP_VERSION}`;
      S.saranIsi = ''; S.saranJenis = null;
      /* Instagram tidak bisa diisi otomatis: pesan disalin dulu, lalu DM dibuka */
      if(v==='ig'){
        try{ navigator.clipboard.writeText(teks).catch(()=>{}); }catch(e){}
        window.open('https://ig.me/m/igarin.app', '_blank', 'noopener');
        closeSheet(); return toast('Pesan disalin. Tempel di DM Instagram.');
      }
      window.open(`https://wa.me/${BAYAR.wa}?text=${encodeURIComponent(teks)}`, '_blank', 'noopener');
      closeSheet(); toast('Terima kasih! Pesanmu dikirim lewat WhatsApp.');
      return;
    }
    case 'close': case 'close-scrim': return closeSheet();
    case 'tur': return mulaiTur();
    case 'reset-kas': clearTimeout(qTimer); S.q=''; S.fk=''; return render();
    case 'awal-lewati': {
      const data=awalMilikku(h);
      if(data?.fase!=='aktif' || !['anggota','tugas'].includes(v)) return;
      simpanAwal(h,{...data,lewati:{...data.lewati,[v]:true}}); return render();
    }
    case 'rules': S.sheet = null; S.rulesPopup = true; S.slide = 0; return renderLayer();
    case 'sl-dot': return slideTo(+v);
    case 'sl-prev': return slideTo(S.slide-1);
    case 'sl-next': {
      const box = document.getElementById('rslides');
      if(!box || S.slide >= box.children.length-1) return closeSheet();
      return slideTo(S.slide+1);
    }
    case 'co-lain': { const n = document.getElementById('co-nom-in'); if(n) n.focus(); return; }
    case 'co-nom': S.coNom = +v; return renderLayer();
    case 'co-step': {
      if(+v>=2 && !(+S.coNom>0)) return ferr('Pilih atau ketik nominal yang ingin kamu bayar.');
      return langkahBeli(el, +v);
    }
    case 'salin-nom': { const n = String(S.coNom||''); try{ await navigator.clipboard.writeText(n); salinFx(el); }catch(e){ toast('Nominal: '+idr(n)); } return; }
    case 'co-wa': {
      if(!reduceMotion && S.sheet && S.sheet.name==='checkout' && !el.classList.contains('transfer-ok')) koinTombol(el);
      window.open('https://wa.me/'+BAYAR.wa+'?text='+encodeURIComponent(S.pesanBeli()), '_blank', 'noopener');
      return;
    }
    case 'salin-rek': try{ await navigator.clipboard.writeText(BAYAR.rekening); salinFx(el); }catch(e){ toast('Nomor: '+BAYAR.rekening); } return;

    /* ---- masuk, aktivasi, contoh, keluar ---- */
    case 'demo': {
      const buka = ()=>{ S.sheet = {name:'demo-pilih'}; renderLayer(); };
      /* pil berubah jadi rumah, sama seperti tombol Beli akses rumah */
      /* langsung buka pilihan (tanpa animasi pil/avatar) supaya terasa instan dan mulus */
      return buka();
    }
    case 'deck-next': return deckKe((S.deckI||0) + 1);
    case 'deck-ke': return deckKe(+v);
    case 'demo-mulai': drafSesi.clear(); S.deckKembali = S.deckI || 0; S.sheet = null; renderLayer(); DEMO = v==='isi'? demoIsi() : demoKosong(); await reloadHouse(); setMe(''); S.demoTur = false; S.route = 'siapa'; return render();
    case 'demo-beli': {
      S.sheet = null; if(TOUR) selesaiTur();
      let bawa = null;
      if(DEMO && DEMO.members && DEMO.members.length){ try{ bawa = await buatCadangan(); }catch(e){} }
      await doKeluarDemo();   // ini menghapus snapshot lama, jadi snapshot baru disimpan sesudahnya
      if(bawa){ try{ localStorage.setItem(DEMO_BAWA_KEY, JSON.stringify(bawa)); }catch(e){} }
      S.step = 1; S.sheet = {name:'checkout'}; return renderLayer();
    }
    case 'masuk': {
      if(!sb) return ferr('Tidak bisa terhubung ke server.');
      try{
        const { error } = await sb.auth.signInWithPassword({ email:emailFor(val('user')), password:val('pass') });
        if(error) throw error;
        LACAK.catat('masuk-ok', '', null, true);
        await reloadHouse(); afterLogin(); render(); cekWajibGanti();
      }catch(err){ ferr('Username atau password salah.'); }
      return;
    }
    case 'aktivasi': {
      const kode=val('kode'), nama=val('nama'), u=val('user'), p1=val('pass'), p2=val('pass2');
      if(!/^\d{9}$/.test(kode)) return ferr('Kode harus 9 angka.');
      if(!nama) return ferr('Isi nama rumah.');
      if(val('kontak').replace(/\D/g,'').length<8) return ferr('Isi nomor WhatsApp yang aktif.');
      if(u.length<3) return ferr('Username minimal 3 karakter.');
      if(!usernameSah(u)) return ferr('Username cuma boleh huruf, angka, titik, - atau _ (tanpa spasi). Contoh: hayasyir7');
      if(p1.length<6) return ferr('Password minimal 6 karakter.');
      if(p1!==p2) return ferr('Dua password belum sama.');
      if(!sb) return ferr('Tidak bisa terhubung ke server.');
      try{
        /* username sudah terdaftar tapi belum punya rumah (mis. percobaan sebelumnya
           gagal di kode) -> lanjutkan dengan masuk memakai akun itu, jangan buntu */
        let { error } = await sb.auth.signUp({ email:emailFor(u), password:p1 });
        const sudahAda = !!error && /registered|already/i.test(error.message||'');
        if(error && !sudahAda) throw error;
        ({ error } = await sb.auth.signInWithPassword({ email:emailFor(u), password:p1 }));
        if(error) throw new Error(sudahAda? 'Username sudah dipakai rumah lain.' : error.message);
        ({ error } = await sb.rpc('redeem_code', { p_kode:kode, p_nama:nama, p_kontak:val('kontak') }));
        if(error) throw error;
        await reloadHouse(); S.route = 'siapa';
        mulaiPanduanBaru(house());
        LACAK.catat('aktivasi-ok', nama, null, true);
        /* rumah baru & kosong + ada data rumah percobaan tersimpan -> tawarkan pakai data itu, jangan langsung timpa */
        try{
          const raw = localStorage.getItem(DEMO_BAWA_KEY);
          if(raw && !house().members.length){
            const c = JSON.parse(raw);
            if(!cekCadangan(c)){ S.pulihDemo = c; S.sheet = {name:'bawa-demo'}; }
            else localStorage.removeItem(DEMO_BAWA_KEY);
          }
        }catch(e){}
        render();
      }catch(err){ const m = err.message||''; ferr(/registered/i.test(m)? 'Username sudah dipakai rumah lain.' : /invalid format|validate email/i.test(m)? 'Username cuma boleh huruf, angka, titik, - atau _ (tanpa spasi). Contoh: hayasyir7' : (m || 'Kode tidak ditemukan atau sudah terpakai.')); }
      return;
    }
    case 'keluar-tanya': S.sheet = {name:'keluar'}; return renderLayer();   // langkah kedua: konfirmasi dulu
    case 'keluar': {
      S.wajibGanti = false; S.sheet = null; renderLayer();
      if(DEMO){ DEMO = null; EXTRA = kosongExtra(); } else { stopRealtime(); if(sb) await sb.auth.signOut(); }
      S.levelUp = null; S.me = ''; navPos = null;
      DB = {houses:{}, session:{}}; S.tab = 'beranda'; return go('landing');
    }

    /* ---- identitas ---- */
    case 'ganti-aku': S.akuStep = null; S.akuNama = ''; S.akuDraft = ''; S.pinFor = null; S.sheet = {name:'aku'}; return renderLayer();
    case 'aku-mode': {
      if(v==='baru' && S.akuNama) S.akuDraft = S.akuNama;   // "Ganti nama": kembali ke langkah nama, isian lama tetap ada
      S.akuStep = v || null; S.akuNama = '';
      S.route==='siapa'? render() : renderLayer();
      setTimeout(()=>{ const i = document.getElementById('aku-baru'); if(i) i.focus(); }, 60); return;
    }
    case 'profil-ku': { if(butuhNama()) return; const m = h.members.find(x=>x.nama===me); if(!m) return toast('Pilih dulu namamu.'); return openMember(m.id); }
    case 'set-musim': case 'set-huruf': case 'set-font': {
      if(a==='set-musim'){ MUSIM = v; try{ sessionStore.setItem(PREF_MUSIM, v); }catch(e){} }
      else if(a==='set-font'){ if(!FONT_OPSI.some(x=>x[0]===v)) return; FONT = v; try{ sessionStore.setItem(PREF_FONT, v); }catch(e){} }
      else { UKURAN = v; try{ sessionStore.setItem(PREF_HURUF, v); }catch(e){} }
      terapkanTema(); render(); renderLayer(); return;
    }
    case 'set-bahasa': {
      if(v===LANG) return;
      LANG = v; try{ sessionStore.setItem(PREF_BAHASA, v); }catch(e){}
      if(i18nObs){ i18nObs.disconnect(); i18nObs = null; }
      navPos = null;
      terapkanBahasa(); bumpCalc(); render(); return;
    }
    case 'aku-lanjut': {
      const nama = val('aku-baru'); if(!nama) return ferr('Tulis dulu namamu.');
      S.akuDraft = nama;
      const ada = h.members.find(m=>m.nama.toLowerCase()===nama.toLowerCase());
      S.akuNama = ada? ada.nama : nama;
      if(!ada && h.hasProfil){   // nama baru: langkah berikutnya buat PIN
        S.route==='siapa'? render() : renderLayer();
        setTimeout(()=>{ const i = document.getElementById('aku-pin'); if(i) i.focus(); }, 60); return;
      }
    }
    // nama sudah ada / rumah tanpa PIN: lanjut seperti memilih nama
    // falls through
    case 'aku': case 'aku-simpan': {
      let nama = v;
      if(a==='aku-simpan' || a==='aku-lanjut'){
        nama = S.akuNama || val('aku-baru'); if(!nama) return ferr('Tulis dulu namamu.');
        const ada = h.members.find(m=>m.nama.toLowerCase()===nama.toLowerCase());
        if(ada) nama = ada.nama;   // nama sudah ada: tetap lewat pengecekan PIN di bawah
        else {
          const pin = val('aku-pin'); if(h.hasProfil && !PIN_OK(pin)) return ferr('Buat PIN 4 angka untuk '+nama+'.');
          const row = {house_id:h.id, nama, status:'aktif', tanggal_gabung:today()};
          if(h.hasProfil) row.profil = {warna:null, ikut:'semua', tugas:[], pin:await hashPin(h, pin)};
          const ok = await doAction(async()=>{ await insertRow('members', row); await catatLog(nama, `Tambah penghuni ${nama}`, 'members'); });
          if(!ok) return;
        }
      }
      const mp = h.members.find(m=>m.nama===nama);
      if(mp && mp.profil && mp.profil.pin && getMe()!==nama){ S.pinFor = nama; S.route==='siapa'? render() : renderLayer(); setTimeout(()=>{ const i = document.getElementById('pin-in'); if(i) i.focus(); }, 60); return; }
      return pakaiNama(nama);
    }
    case 'pin-batal': S.pinFor = null; return S.route==='siapa'? render() : renderLayer();
    case 'pin-cek': {
      const mp = h.members.find(m=>m.nama===S.pinFor); if(!mp) { S.pinFor = null; return render(); }
      if(S.pinKunci && S.pinKunci > Date.now()) return ferr('Terlalu banyak salah. Coba lagi sebentar lagi.');
      const pin = val('pin-in');
      if(!PIN_OK(pin)) return ferr('PIN terdiri dari 4 angka.');
      if(await hashPin(h, pin) !== mp.profil.pin){
        S.pinSalah = (S.pinSalah||0) + 1;
        if(S.pinSalah >= 5){ S.pinSalah = 0; S.pinKunci = Date.now() + 60000; setTimeout(()=>{ if(S.pinFor){ S.route==='siapa'? render() : renderLayer(); } }, 60500); }
        const el = document.getElementById('pin-in'); if(el){ el.value = ''; catPinKotak(el); el.focus(); }
        return ferr(S.pinKunci > Date.now() ? 'Salah 5 kali. Tunggu 1 menit.' : 'PIN salah.');
      }
      S.pinSalah = 0; return pakaiNama(mp.nama);
    }

    /* ---- catat pengeluaran ---- */
    /* preview catatan kas di Beranda → halaman detail (turunan Beranda), v = saringan awal (__iuran / __keluar / kosong) */
    case 'kas-buka': S.from = 'beranda'; S.tab = 'beranda'; S.page = 'riwayat'; S.sheet = null; S.period = null; S.q = ''; S.fk = v || ''; return render();
    case 'catat': return openCatat(null);
    case 'edit': return openCatat(id);
    case 'f-semua':
      syncCatat(); S.form.semuaKat = !S.form.semuaKat; renderLayer();
      if(!S.form.semuaKat) document.querySelector('.kpick .kp.on')?.scrollIntoView({block:'nearest', inline:'center'});
      return;
    case 'f-buang':
      if(!confirm(t('Buang draf pengeluaran ini?'))) return;
      buangDraf(S.form); return openCatat(S.form.id);
    /* segmen Pengeluaran | Pemasukan di lembar Catat; nominal yang sudah diketik ikut pindah */
    case 'key': return keyIn(v);
    case 'amt-add': {
      const f = S.form, base = f.fresh ? 0 : (parseFloat(f.amt)||0);
      f.fresh = false; f.auto = false;
      const n = Math.round((base + (+v))*100)/100;
      if(n < 1e7){ f.amt = String(n); paintAmt(); } else toast('Nominal terlalu besar.');
      return;
    }
    /* baris iuran di Beranda hanya tampilan: ketuk -> buka tab Iuran di bulan itu (satu pintu) */
    case 'kas-iuran': S.tab = 'iuran'; S.page = null; S.sheet = null; S.period = v; return render();
    case 'f-kat': {
      S.form.kat = v; catatDraf();
      if(S.form.semuaKat){
        syncCatat(); S.form.semuaKat = false; renderLayer();
        document.querySelector('.kpick .kp.on')?.scrollIntoView({block:'nearest', inline:'center'});
        return;
      }
      document.querySelectorAll('.kp[data-a="f-kat"]').forEach(b=>{ const on = b.dataset.v===v; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
      return;
    }
    case 'f-date': syncCatat(); S.form.date = v; catatDraf(); return renderLayer();
    case 'f-simpan': {
      const f = S.form; syncCatat(); catatDraf();
      if(f.sibuk || S.sheet?.name!=='catat') return;
      const n = Math.round((parseFloat(f.amt)||0)*100)/100;
      if(!(n>0)) return ferr('Ketik nominalnya dulu.');
      if(f.date > today()) return ferr('Tanggal tidak boleh di masa depan.');
      if(!me){ S.afterAku = true; S.sheet = {name:'aku'}; renderLayer(); return toast('Pilih dulu namamu.'); }
      const nowIso = new Date().toISOString();
      const old = f.id? h.expenses.find(x=>x.id===f.id) : null;
      if(f.id && !old) return ferr('Catatan ini sudah tidak tersedia.');
      if(!f.tanpaNama && f.kunci!==kunciCatat(h,f.id)) return ferr('Profil berubah. Buka kembali Catat.');
      if(old){
        const acuan = isiCatat({amt:String(old.nominal),kat:old.kategori,note:old.deskripsi===old.kategori?'':old.deskripsi,date:old.tanggal});
        if(JSON.stringify(acuan)!==f.acuan && !confirm(t('Catatan sudah berubah sejak draf dibuat. Tetap simpan perubahanmu?'))) return;
      }
      const rec = { tanggal:f.date, kategori:f.kat, deskripsi:f.note||f.kat, nominal:n, besar:f.besar, dicatatOleh: old? old.dicatatOleh : me, bukti:f.bukti||'' };
      const row = { tanggal:rec.tanggal, kategori:rec.kategori, deskripsi:rec.deskripsi, nominal:n, is_besar:rec.besar, dicatat_oleh:rec.dicatatOleh, bukti_foto_url:rec.bukti||null };
      /* ubah: apa saja yang berubah (untuk Riwayat input) + nama pengubah */
      const beda = old? [
        Math.abs(old.nominal-n)>=0.005 && `${nf.format(old.nominal)} → ${nf.format(n)} EGP`,
        old.kategori!==rec.kategori && `${old.kategori} → ${rec.kategori}`,
        old.deskripsi!==rec.deskripsi && `"${old.deskripsi}" → "${rec.deskripsi}"`,
        old.tanggal!==rec.tanggal && `${dLabel(old.tanggal)} → ${dLabel(rec.tanggal)}`,
        !!old.besar!==!!rec.besar && (rec.besar? 'jadi belanja besar' : 'bukan belanja besar')
      ].filter(Boolean) : [];
      if(old && !beda.length){ buangDraf(f); S.sheet = null; renderLayer(); return toast('Tidak ada yang berubah.'); }
      if(old){ rec.diubahOleh = me; rec.diubahAt = nowIso; if(EDIT_OK){ row.diubah_oleh = me; row.diubah_at = nowIso; } }
      /* nominal + kategori + tanggal sama baru saja dicatat (mis. dua orang catat belanja yang sama, atau tombol kepencet dua kali) */
      const dobel = !old && h.expenses.find(e=>e.tanggal===rec.tanggal && e.kategori===rec.kategori && Math.abs(e.nominal-n)<0.005 && e.created && Date.now()-Date.parse(e.created) < 30*60000);
      if(dobel && !confirm(t(`${rec.kategori} ${egp(n)} sudah dicatat ${dobel.dicatatOleh||''} barusan. Tetap catat lagi?`))) return;
      f.sibuk = true; statusCatat(true);
      let tercatat = false;
      const ok = await doAction(async()=>{
        if(old) await updateRow('expenses', old.id, row);
        else await transaksiBaru('expenses', {house_id:h.id, ...row});
        tercatat = true; buangDraf(f);
        await catatLog(me, old? `Ubah pengeluaran ${old.dicatatOleh && old.dicatatOleh!==me? '(catatan '+old.dicatatOleh+') ' : ''}${rec.deskripsi}: ${beda.join(', ')}`
          : `Catat pengeluaran ${rec.deskripsi} ${nf.format(n)} EGP`, 'expenses');
      });
      f.sibuk = false;
      if(!tercatat){
        statusCatat(false);
        document.querySelector('#layer .err')?.scrollIntoView({block:'nearest'});
        return;
      }
      kategoriTerakhir.set(kunciCatat(h,null),f.kat);
      if(!ok){ closeSheet(); return toast('Tercatat. Muat ulang untuk melihat saldo terbaru.'); }
      if(old){ S.sheet = null; render(); return toast('Perubahan disimpan atas namamu.'); }
      S.lastSaved = { ...rec }; S.sheet = {name:'struk'}; return render();
    }
    case 'f-hapus': {
      const old = h.expenses.find(x=>x.id===S.form.id); if(!old) return closeSheet();
      if(old && old.dicatatOleh && old.dicatatOleh!=='—' && old.dicatatOleh!==me) return toast(t('Hanya ')+old.dicatatOleh+t(' yang bisa menghapus catatan ini. Kalau salah input, ubah saja nominalnya.'));
      if(!confirm(t(`Hapus "${old.deskripsi}" ${egp(old.nominal)}?`))) return;
      const form=S.form;
      if(await aksiBayar(async()=>{ await deleteRow('expenses', old.id); await catatLog(me||'—', 'Hapus pengeluaran '+old.deskripsi, 'expenses'); })){
        buangDraf(form); if(S.form===form) S.sheet=null;
        renderBg(); toast('Catatan dihapus · saldo +'+egp(old.nominal));
      }
      return;
    }

    /* ---- iuran ---- */
    /* geser ON  = catat sisa iuran bulan ini          -> sisa saldo bertambah
       geser OFF = batalkan pembayaran TERAKHIR saja   -> sisa saldo berkurang
       (cicilan sebelumnya tetap tersimpan, jadi salah geser bisa dibatalkan tanpa kehilangan data) */
    case 'bayar-toggle': {
      cekPop = id; setTimeout(()=>{ if(cekPop===id) cekPop = null; }, 700);
      const p = S.period||thisPeriod();
      const m = h.members.find(x=>x.id===id); if(!m) return;
      if(!me){ S.sheet = {name:'aku'}; renderLayer(); return toast('Pilih dulu namamu.'); }
      if(m.nama!==me){ render(); return toast(t('Hanya ')+m.nama+t(' yang bisa mengubah iurannya sendiri.')); }   // status iuran hanya diubah pemiliknya
      const bill = tagihanOf(h,m,p), paid = paidOf(h,id,p);
      if(statusOf(h,m,p)==='lunas'){
        const last = h.payments.filter(x=>x.memberId===id && x.period===p).sort((a,b)=>byNewest(a,b))[0];
        if(!last || String(last.id).startsWith('tmp-')) return toast('Pembayaran sedang disimpan. Coba lagi sebentar.');
        if(!confirm(t('Batalkan pembayaran terakhir?')+'\n'+m.nama+' · '+pLabel(p)+' · −'+egp(last.nominal))) return;
        const sisaBayar = r2(paid - last.nominal), kurang = r2(bill - sisaBayar);
        return ubahKas(
          async()=>{ if(!String(last.id).startsWith('tmp-')) await deleteRow('payments', last.id);
                     await catatLog(me||'—', `Batalkan pembayaran ${m.nama} ${pShort(p)} ${nf.format(last.nominal)} EGP`, 'payments'); },
          sisaBayar<=0 ? `${m.nama} belum bayar · saldo −${egp(last.nominal)}`
            : kurang>0 ? `${m.nama} kembali kurang ${egp(kurang)} · saldo −${egp(last.nominal)}`
            : `Pembayaran terakhir ${m.nama} dibatalkan · saldo −${egp(last.nominal)}`);
      }
      /* per kategori: yang dibayar hanya sisa tiap kategori, jadi tidak ada kategori yang terbayar dobel */
      const alok = ALOK_OK? Object.fromEntries(katRinci(h,m,p).cats.filter(c=>c.sisa>0.005).map(c=>[c.k, c.sisa])) : null;
      const sisa = alok? r2(Object.values(alok).reduce((a,v)=>a+v, 0)) : r2(bill - paid);
      if(!(sisa>0)) return toast(bill? 'Semua kategori sudah lunas.' : 'Tarif iuran belum diatur.');
      if(!confirm(t('Catat pelunasan iuran?')+'\n'+m.nama+' · '+pLabel(p)+'\n'+egp(sisa))) return;
      return ubahKas(
        async()=>{ await transaksiBaru('payments', {house_id:h.id, member_id:id, periode:p, nominal:sisa, tanggal_bayar:today(), dicatat_oleh:me, status_bayar:'penuh', ...(alok? {alokasi:alok} : {})});
                   await catatLog(me, `Tandai sudah bayar ${m.nama} ${pShort(p)} ${nf.format(sisa)} EGP`, 'payments'); },
        `${m.nama} sudah bayar · saldo +${egp(sisa)}`);
    }
    case 'cicil-isi': { const i = document.getElementById('b-nom'); if(i){ i.value = v; i.focus(); } return; }
    case 'iuran-ku': {   // Beranda: buka Iuran (semua penghuni) + lembar iuranku; ada tunggakan -> bulan tunggakan paling lama dulu
      const mm = h.members.find(x=>x.id===id), tg = mm && tunggakanOf(h, mm);
      openTab('iuran'); if(tg && tg.list.length){ S.period = tg.list[0].p; render(); }
      S.sheet = {name:'bayar', id}; return renderLayer();
    }
    case 'tung-bayar': S.period = v; render(); S.sheet = {name:'bayar', id}; return renderLayer();   // pindah ke bulan tunggakan, bayar di sana
    case 'tung-kini': S.period = null; render(); S.sheet = {name:'bayar', id}; return renderLayer();   // Beranda: buka Iuran (semua penghuni) + lembar iuranku
    case 'kat-tog': {   // ketuk baris kategori: isi sisa (lunas) / kosongkan lagi
      if(ev.target.closest('.b-kat')) return;
      const i = el.querySelector('.b-kat'); if(!i) return;
      i.value = (parseFloat(i.value)||0) > 0 ? '' : i.dataset.sisa;
      return totalKatIsi();
    }
    case 'muka-tog': {   // pilih/lepas bulan yang mau dilunasi sekaligus
      const on = el.classList.toggle('on'); el.setAttribute('aria-pressed', on);
      return mukaTotal();
    }
    case 'sv-muka': return simpanMuka(h, id, me);
    case 'kat-isi': {   // isi sisa satu kategori, atau semua kategori (v kosong)
      const inputs = [...document.querySelectorAll('.b-kat')].filter(i=>!v || i.dataset.k===v);
      const penuh = inputs.every(i=>r2(i.value)===+i.dataset.sisa);
      inputs.forEach(i=>{ i.value = penuh? '' : i.dataset.sisa; });
      return totalKatIsi();
    }
    case 'sv-bayar': {
      if(ALOK_OK && document.querySelector('.b-kat')) return simpanBayarKat(h, id, me);
      const p = S.period||thisPeriod(), n = r2(parseFloat(val('b-nom'))), m = h.members.find(x=>x.id===id), tgl = val('b-tgl')||today();
      if(!m) return closeSheet();
      if(!(n>0)) return ferr('Isi jumlah yang dibayar.');
      if(tgl > today()) return ferr('Tanggal tidak boleh di masa depan.');
      if(!me) return ferr('Pilih dulu namamu di beranda (ikon bulat kiri atas).');
      if(m.nama!==me) return ferr(t('Hanya ')+m.nama+t(' yang bisa mengubah iurannya sendiri.'));
      const sisaNow = r2(tagihanOf(h,m,p) - paidOf(h,id,p));
      if(n > sisaNow + 0.005) return ferr('Lebih dari sisa tagihan ('+egp(sisaNow)+').');
      const penuh = n >= r2(tagihanOf(h,m,p) - paidOf(h,id,p)) - 0.005;   // pembayaran ini melunasi -> kunci status lunas
      if(bayarSibuk) return;   // cegah ketukan ganda = transaksi dobel
      const ok = await aksiBayar(async()=>{
        await transaksiBaru('payments', {house_id:h.id, member_id:id, periode:p, nominal:n, tanggal_bayar:tgl, dicatat_oleh:me, status_bayar: penuh? 'penuh' : 'sebagian'});
        await catatLog(me, `Catat iuran ${m.nama} ${pShort(p)} ${nf.format(n)} EGP`, 'payments');
      });
      if(ok){ bumpCalc(); const hn = house(), mn = hn.members.find(x=>x.id===id)||m, sisaLagi = r2(tagihanOf(hn,mn,p) - paidOf(hn,id,p)); S.sheet = null; render(); toast(sisaLagi>0.005? 'Cicilan '+egp(n)+' tercatat · sisa '+egp(sisaLagi) : m.nama+' lunas · saldo +'+egp(n)); }
      return;
    }
    case 'del-bayar': {
      const rec = h.payments.find(x=>x.id===id), pm = rec && h.members.find(x=>x.id===rec.memberId);
      if(!rec) return;
      if(pm && pm.nama!==me) return toast(t('Hanya ')+pm.nama+t(' yang bisa mengubah iurannya sendiri.'));
      if(!confirm(t('Batalkan pembayaran ini?')+'\n'+(pm?.nama||'')+' · '+pLabel(rec.period)+'\n'+dLabel(rec.tanggal)+' · −'+egp(rec.nominal))) return;
      const ok = await aksiBayar(async()=>{ await deleteRow('payments', id); await catatLog(me||'—', 'Hapus cicilan iuran'+(rec? ' '+nf.format(rec.nominal)+' EGP' : ''), 'payments'); });
      if(ok){ bumpCalc(); render(); }
      return;
    }

    /* ---- profil penghuni ---- */
    case 'q-anggota': {
      const nama = val('q-anggota'); if(!nama) return ferr('Ketik nama dulu.');
      const lama = h.members.find(m=>m.nama.toLowerCase()===nama.toLowerCase());
      if(lama && lama.status!=='keluar') return ferr(nama+' sudah ada.');
      if(lama){   // pernah keluar -> aktifkan lagi, riwayat iurannya tetap utuh
        const ok = await doAction(async()=>{ await updateRow('members', lama.id, {status:'aktif', tanggal_keluar:null}); await catatLog(me||nama, `Aktifkan lagi anggota ${lama.nama}`, 'members'); });
        if(ok) await selesaiUbahIuran(lama.nama+' aktif lagi.');
        return;
      }
      const pin = val('q-anggota-pin'); if(h.hasProfil && !PIN_OK(pin)) return ferr('Buat PIN 4 angka untuk '+nama+'.');
      const row = {house_id:h.id, nama, status:'aktif', tanggal_gabung:today()};
      if(h.hasProfil) row.profil = {warna:null, ikut:'semua', tugas:[], pin:await hashPin(h, pin)};
      const ok = await doAction(async()=>{ await insertRow('members', row); await catatLog(me||nama, `Tambah penghuni ${nama}`, 'members'); });
      if(ok) await selesaiUbahIuran(nama+' ditambahkan (ikut semua perlengkapan).');
      return;
    }
    /* keluarkan anggota: punya riwayat iuran -> status "keluar" (riwayat tetap), belum pernah bayar -> dihapus */
    case 'agt-keluar': {
      const m = h.members.find(x=>x.id===id); if(!m) return;
      const punyaRiwayat = h.payments.some(x=>x.memberId===m.id);
      if(!confirm(t(`Keluarkan ${m.nama} dari anggota rumah?${punyaRiwayat? ' Riwayat iurannya tetap tersimpan.' : ''}`))) return;
      const ok = await doAction(async()=>{
        if(punyaRiwayat) await updateRow('members', m.id, {status:'keluar', tanggal_keluar:today()});
        else if(!String(m.id).startsWith('tmp-')) await deleteRow('members', m.id);
        await catatLog(me||'—', `${punyaRiwayat?'Keluarkan':'Hapus'} anggota ${m.nama}`, 'members');
      });
      if(ok) await selesaiUbahIuran(m.nama+(punyaRiwayat? ' dikeluarkan.' : ' dihapus dari anggota.'));
      return;
    }
    case 'kd-pilih': {   // tambahan kamar: mulai ditagih kapan
      const f = S.mform; if(!f) return; const kini = thisPeriod();
      f.kamarDari = v==='depan'? pShift(kini, 1) : v==='lalu'? (kamarBulanLalu(house(), f.id)[0] || kini) : kini;
      kamarBoxUlang();
      const hs = document.querySelector('#m-kamar-box .kk-hasil'); if(hs) hs.classList.add('kedip');
      return;
    }
    case 'mf-full': syncMForm(); S.mform.ikut = 'semua'; return renderLayer();
    case 'mf-ikut': {
      syncMForm(); const f = S.mform, all = h.tarif.perlengkapan.map(x=>x.id);
      let ikut = f.ikut==='semua' ? all.slice() : f.ikut.filter(x=>all.includes(x));
      ikut = ikut.includes(v) ? ikut.filter(x=>x!==v) : ikut.concat(v);
      f.ikut = ikut.length===all.length ? 'semua' : ikut;
      return renderLayer();
    }
    case 'mf-pin-hapus': syncMForm(); S.mform.pin = null; S.mform.pinBaru = ''; renderLayer(); return toast('PIN akan dihapus saat profil disimpan.');
    case 'mf-pin-reset': syncMForm(); if(!confirm(t('Reset PIN '+S.mform.nama+'? Dia bisa membuat PIN baru dari HP-nya.'))) return; S.mform.pin = null; renderLayer(); return toast('PIN direset saat profil disimpan.');
    case 'mf-warna': syncMForm(); S.mform.warna = +v; S.mform.avatar = null; return renderLayer();
    case 'avp-f': syncMForm(); S.avF = v; return renderLayer();
    case 'avp-geser': { const r = document.querySelector('#layer .avp'); if(r && r._geser) r._geser(+v); return; }
    case 'mf-task-del': syncMForm(); S.mform.tugas.splice(+v, 1); return renderLayer();
    case 'mf-task-add': {
      syncMForm(); const f = S.mform, t = (f.newTask||'').trim();
      if(!t){ const n = document.getElementById('m-task-new'); if(n) n.focus(); return; }
      f.tugas.push({t, f:f.newF||'harian'}); f.newTask = '';
      renderLayer();
      const n = document.getElementById('m-task-new'); if(n) n.focus({preventScroll:true});
      return;
    }
    case 'lihat-pin-reset': {
      const m = h.members.find(x=>x.id===id); if(!m) return;
      if(!confirm(t('Reset PIN '+m.nama+'? Dia bisa membuat PIN baru dari HP-nya.'))) return;
      const p = m.profil;
      const ok = await doAction(async()=>{
        await updateRow('members', m.id, {profil:{warna:Number.isInteger(p.warna)? p.warna : warnaIdx(null, m.nama), avatar:p.avatar||null, pin:null, ikut:p.ikut, tugas:p.tugas}});
        await catatLog(me||'—', 'Reset PIN '+m.nama, 'members');
      });
      if(ok){ S.sheet = null; await reloadHouse(); render(); toast('PIN direset.'); }
      return;
    }
    case 'sv-member': {
      syncMForm(); const f = S.mform;
      if((f.newTask||'').trim()){ f.tugas.push({t:f.newTask.trim(), f:f.newF||'harian'}); f.newTask = ''; }
      const nama = f.nama; if(!nama) return ferr('Isi nama penghuni.');
      if(f.pinBaru){ if(!PIN_OK(f.pinBaru)) return ferr('PIN terdiri dari 4 angka.'); f.pin = await hashPin(h, f.pinBaru); f.pinBaru = ''; }
      if(h.members.some(m=>m.id!==f.id && m.nama.toLowerCase()===nama.toLowerCase())) return ferr(nama+' sudah ada di daftar.');
      const row = {nama, status:f.status, tanggal_gabung:f.gabung||today(), tanggal_keluar:f.keluar||null};
      if(h.hasProfil) row.profil = {warna:Number.isInteger(f.warna)? f.warna : warnaIdx(null, nama), avatar:f.avatar||null, pin:f.pin||null, ikut:f.ikut, tugas:f.tugas.filter(x=>x.t.trim()).map(x=>({t:x.t.trim(), f:x.f}))};
      const old = f.id? h.members.find(x=>x.id===f.id) : null;
      const kamarLama = JSON.parse(JSON.stringify(h.tarif.tambahan||{}));
      let kamarBaru = kamarLama, kamarN = 0, dari = f.kamarDari || thisPeriod();
      if(old && f.kamar!=null && h.hasProfil){
        kamarN = String(f.kamar).trim()===''? 0 : parseFloat(f.kamar);
        if(!(kamarN>=0)) return ferr('Tambahan kamar harus angka 0 atau lebih.');
        // Mengedit tugas atau profil saja tidak boleh mengganti jadwal kamar mendatang.
        if(dari!==thisPeriod() || Math.abs(kamarN - kamarDi(kamarLama, old.id, dari))>=0.005){
          kamarBaru = kamarSet(kamarLama, old.id, dari, kamarN);
        }
      }
      const kamarUbah = old && JSON.stringify(kamarBaru[old.id]||[]) !== JSON.stringify(kamarLama[old.id]||[]);
      const ok = await doAction(async()=>{
        if(old) await updateRow('members', old.id, row); else await insertRow('members', {house_id:h.id, ...row});
        if(kamarUbah){
          await updateRow('houses', h.id, tarifPatch(h, {tambahan:kamarBaru}));
          await catatLog(me||'—', `Tambahan igar kamar ${nama}: ${nf.format(kamarDi(kamarLama, old.id, dari))} → ${nf.format(kamarN)} EGP/bulan mulai ${pLabel(dari)}`, 'houses');
        }
        await catatLog(me||'—', `${old?'Ubah':'Tambah'} profil penghuni ${nama}`, 'members');
        const pinLama = old && old.profil ? old.profil.pin : null, pinKini = row.profil ? row.profil.pin : null;
        if(old && pinLama !== pinKini) await catatLog(me||'—', !pinKini ? (getMe()===old.nama? 'Hapus PIN sendiri' : 'Reset PIN '+old.nama) : (pinLama? 'Ganti PIN sendiri' : 'Buat PIN sendiri'), 'members');
      });
      if(ok){ if(old && getMe()===old.nama && nama!==old.nama) setMe(nama); S.sheet = null; S.mform = null; await selesaiUbahIuran('Profil '+nama+' disimpan.', kamarLama); }
      return;
    }
    case 'del-member': {
      const m = h.members.find(x=>x.id===S.mform.id); if(!m) return closeSheet();
      if(h.payments.some(x=>x.memberId===m.id)) return ferr('Punya riwayat iuran — ubah status jadi "Sudah keluar" supaya riwayatnya tetap utuh.');
      if(!confirm(t(`Hapus ${m.nama} dari daftar penghuni?`))) return;
      const ok = await doAction(async()=>{ await deleteRow('members', m.id); await catatLog(me||'—', `Hapus penghuni ${m.nama}`, 'members'); });
      if(ok){ S.sheet = null; await selesaiUbahIuran(m.nama+' dihapus.'); }
      return;
    }

    /* ---- tarif ---- */
    case 'tf-add': {
      syncTForm(); S.tform.items.push({id:uid(), nama:'', harga:''}); renderLayer();
      const r = document.querySelectorAll('[data-kr] [data-f=nama]'); if(r.length) r[r.length-1].focus({preventScroll:false});
      return;
    }
    case 'tf-chip': { syncTForm(); S.tform.items.push({id:uid(), nama:String(v||''), harga:''}); renderLayer();
      const r = document.querySelectorAll('[data-kr] [data-f=harga]'); if(r.length) r[r.length-1].focus(); return; }
    case 'su-chip': { syncSetup(); S.setup.items.push({id:uid(), nama:String(v||''), harga:''}); renderLayer();
      const r = document.querySelectorAll('#layer [data-si] [data-f=harga]'); if(r.length) r[r.length-1].focus(); return; }
    /* ---- halaman Atur rumah ---- */
    case 'at-add': { syncAtur(); S.aform.items.push({id:uid(), nama:'', harga:''}); render();
      const r = document.querySelectorAll('#atur [data-ar] [data-f=nama]'); if(r.length) r[r.length-1].focus(); return; }
    case 'at-chip': { syncAtur(); S.aform.items.push({id:uid(), nama:String(v||''), harga:''}); render();
      const r = document.querySelectorAll('#atur [data-ar] [data-f=harga]'); if(r.length) r[r.length-1].focus(); return; }
    case 'at-del': syncAtur(); S.aform.items.splice(+v, 1); return render();
    case 'at-contoh': syncAtur(); if(S.aform.igar==='') S.aform.igar = TARIF_CONTOH.igar; S.aform.items = TARIF_CONTOH.perlengkapan.map(x=>({...x})); return render();
    case 'atur-back': return kembaliAtur();
    case 'atur-agt': syncAtur(); return openMember(null);
    case 'sv-atur': {
      syncAtur(); const f = S.aform;
      if(!f || f.sibuk) return;
      const igar = parseFloat(f.igar);
      if(f.igar==='' || !(igar>=0)) return salahIsian(document.getElementById('a-igar'), 'Isi sewa rumah per bulan. Isi 0 kalau tidak bayar sewa.');
      if(!cekTagihan('#atur [data-ar]')) return;
      const items = f.items.map(x=>({id:x.id, nama:String(x.nama||'').trim(), harga:parseFloat(x.harga)})).filter(x=>x.nama || !isNaN(x.harga));
      const dari = f.dari || thisPeriod(), kamarLama = JSON.parse(JSON.stringify(h.tarif.tambahan||{}));
      let kamarBaru = kamarLama;
      for(const m of aktif(h)){
        const raw = String(f.kamar[String(m.id)]??'').trim(), n = raw===''? 0 : parseFloat(raw);
        const input = document.querySelector(`#atur [data-ak="${CSS.escape(String(m.id))}"]`);
        if(input?.validity.badInput || !(n>=0)) return salahIsian(input, 'Tambahan kamar '+m.nama+' harus angka 0 atau lebih.');
        if(Math.abs(n - kamarDi(kamarLama, m.id, dari)) > 0.005) kamarBaru = kamarSet(kamarBaru, m.id, dari, n);
      }
      const kamarUbah = JSON.stringify(kamarBaru) !== JSON.stringify(kamarLama);
      if(h.tarif.siap && tarifBerubah(h, igar, items) &&
        !confirm(t('Sewa dan tagihan baru berlaku untuk semua bulan, termasuk bulan lalu. Nominal pembayaran tetap sama. Simpan perubahan?'))) return;
      f.sibuk = true; el.disabled = true; el.textContent = t('Menyimpan…');
      const ok = await doAction(async()=>{
        /* tagihan lain & kategori disatukan: nama baru ikut jadi kategori pengeluaran */
        const katBaru = items.map(x=>x.nama).filter(n=>n.toLowerCase()!==KAT_MASUK.toLowerCase() && !h.setting.kategori.some(k=>k.toLowerCase()===n.toLowerCase()));
        await updateRow('houses', h.id, {...tarifPatch(h, {igar, perlengkapan:items, ...(kamarUbah? {tambahan:kamarBaru} : {})}), ...(katBaru.length? {kategori:h.setting.kategori.concat(katBaru)} : {})});
        await catatLog(me||'—', `Atur rumah (sewa ${nf.format(igar)} · ${items.length} tagihan lain${kamarUbah? ' · tambahan kamar diubah mulai '+pLabel(dari) : ''})`, 'houses');
      });
      f.sibuk = false; el.disabled = false; el.textContent = t('Simpan');
      if(ok){ tutupAtur(f); await selesaiUbahIuran('Pengaturan rumah disimpan.', kamarUbah? kamarLama : undefined); }
      return;
    }
    case 'tf-del': syncTForm(); S.tform.items.splice(+v, 1); return renderLayer();
    case 'tf-contoh': syncTForm(); if(S.tform.igar==='') S.tform.igar = TARIF_CONTOH.igar; S.tform.items = TARIF_CONTOH.perlengkapan.map(x=>({...x})); return renderLayer();
    case 'sv-tarif': {
      syncTForm(); const f = S.tform;
      const igar = parseFloat(f.igar);
      if(f.igar==='' || !(igar>=0)) return ferr('Isi total igar (sewa) satu rumah per bulan. Isi 0 kalau tidak ada.');
      const items = f.items.map(x=>({id:x.id, nama:String(x.nama||'').trim(), harga:parseFloat(x.harga)}));
      if(items.some(x=>!x.nama)) return ferr('Setiap item perlengkapan perlu nama.');
      if(items.some(x=>!(x.harga>=0))) return ferr('Isi total harga satu rumah untuk setiap item.');
      if(new Set(items.map(x=>x.nama.toLowerCase())).size !== items.length) return ferr('Nama item tidak boleh sama.');
      const ok = await doAction(async()=>{
        /* perlengkapan & kategori disatukan: nama perlengkapan baru ikut jadi kategori pengeluaran */
        const katBaru = items.map(x=>x.nama).filter(n=>n.toLowerCase()!==KAT_MASUK.toLowerCase() && !h.setting.kategori.some(k=>k.toLowerCase()===n.toLowerCase()));
        await updateRow('houses', h.id, {...tarifPatch(h, {igar, perlengkapan:items}), ...(katBaru.length? {kategori:h.setting.kategori.concat(katBaru)} : {})});
        await catatLog(me||'—', `Atur iuran (igar ${nf.format(igar)} · ${items.length} item perlengkapan)`, 'houses');
      });
      if(ok){ S.sheet = null; await selesaiUbahIuran('Iuran disimpan.'); }
      return;
    }

    /* ---- cadangan CSV ---- */
    case 'backup': {
      const rows = [['Cadangan data', h.nama, today()], [], ['PENGELUARAN'], ['Tanggal','Kategori','Deskripsi','Nominal (EGP)','Besar','Dicatat oleh']];
      h.expenses.slice().sort((x,y)=>x.tanggal.localeCompare(y.tanggal)).forEach(e=>rows.push([e.tanggal, e.kategori, e.deskripsi, e.nominal, e.besar?'ya':'', e.dicatatOleh]));
      if((h.pemasukan||[]).length){ rows.push([], ['PEMASUKAN LAIN'], ['Tanggal','Deskripsi','Nominal (EGP)','Dicatat oleh']); h.pemasukan.forEach(e=>rows.push([e.tanggal, e.deskripsi, e.nominal, e.dicatatOleh])); }
      rows.push([], ['IURAN'], ['Periode','Nama','Nominal (EGP)','Tanggal bayar','Dicatat oleh']);
      h.payments.forEach(p=>rows.push([p.period, (h.members.find(m=>m.id===p.memberId)||{}).nama||'—', p.nominal, p.tanggal, p.dicatatOleh]));
      rows.push([], ['IURAN & PERLENGKAPAN'], ['Igar satu rumah per bulan', h.tarif.igar], ['Anggaran bulanan', h.tarif.anggaran], ['Item perlengkapan','Total satu rumah per bulan']);
      h.tarif.perlengkapan.forEach(x=>rows.push([x.nama, x.harga]));
      rows.push([], ['PENGHUNI & TUGAS'], ['Nama','Perlengkapan','Iuran (EGP)','Status','Tugas']);
      h.members.forEach(m=>rows.push([m.nama, paketLabel(h,m), tagihanOf(h,m), m.status, m.profil.tugas.map(x=>x.t+' ('+FREQ[x.f]+')').join('; ')]));
      rows.push([], ['TATA TERTIB']); h.rules.forEach(r=>rows.push([r.teks]));
      return unduh(`igarin-cadangan-${today()}.csv`, csvText(rows));
    }

    /* ---- anggaran: satu angka untuk semua pengeluaran sebulan ---- */
    /* ---- pengaturan awal (wajib, sekali di awal) ---- */
    case 'awal-buka': return bukaLangkahAwal(h, v);
    case 'awal-lipat': {
      const data = awalMilikku(h);
      if(data?.fase!=='aktif') return;
      const daftar = document.getElementById('awal-daftar');
      daftar.hidden = !daftar.hidden;
      el.setAttribute('aria-expanded', String(!daftar.hidden));
      simpanAwal(h, {...data, lipat:daftar.hidden});
      return;
    }
    case 'awal-tutup': {
      const data = awalMilikku(h);
      if(data?.fase==='aktif'){
        simpanAwal(h, {...data, fase:'ditutup'});
        el.closest('.awal').remove();
      }
      return;
    }
    case 'awal-nol': {
      const data = awalMilikku(h);
      const input = document.querySelector('#setpg [data-a="set-saldo"]');
      if(data?.fase!=='aktif' || h.saldoAwal!==0 || input?.valueAsNumber!==0) return;
      simpanAwal(h, {...data, saldo:true}); return openTab('beranda');
    }
    case 'su-mulai':
      S.setup.pengantar = false; S.setup.anim = 'maju'; renderLayer(); suFokus(); return;
    case 'su-next': {
      syncSetup(); const f = S.setup, s = f.step||0, n0 = (f.anggota[0]||'').trim();
      if(s===0){
        if(!n0) return salahIsian(document.getElementById('su-n0'), 'Isi namamu dulu.');
        if(!PIN_OK(String(f.pin[0]||'').trim())) return salahIsian(document.getElementById('su-p0'), 'Isi PIN 4 angka (angka saja, 0–9).');
      } else if(s===1){
        const pakai = new Set([n0.toLowerCase()]);
        for(let i=1; i<f.anggota.length; i++){
          const n = f.anggota[i].trim(), p = String(f.pin[i]||'').trim();
          const input = document.querySelector(`#layer [data-sa="${i}"]`);
          if(!n){ if(p) return salahIsian(input, 'Isi nama untuk PIN yang kamu ketik.'); f.kamar[i] = ''; continue; }
          if(pakai.has(n.toLowerCase())) return salahIsian(input, 'Ada nama anggota yang sama.');
          if(!PIN_OK(p)) return salahIsian(document.querySelector(`#layer [data-sp="${i}"]`), 'Isi PIN 4 angka untuk '+n+'.');
          pakai.add(n.toLowerCase());
        }
      } else if(s===2){
        const igar = parseFloat(f.igar);
        if(f.igar==='' || !(igar>=0)) return salahIsian(document.getElementById('su-igar'), 'Isi total igar (sewa) satu rumah per bulan. Isi 0 kalau tidak ada.');
        for(const i of document.querySelectorAll('#layer [data-sk]')){
          if(i.validity.badInput || +i.value<0) return salahIsian(i, 'Tambahan kamar harus angka 0 atau lebih.');
        }
      } else if(s===3 && !cekTagihan('#layer [data-si]')) return;
      f.step = s+1; f.anim = 'maju'; renderLayer(); suFokus(); return;
    }
    case 'su-back': return suKembali();
    case 'su-edit': return suKembali(+v);
    case 'su-add-agt': { syncSetup(); S.setup.anggota.push(''); S.setup.pin.push(''); renderLayer();
      const r = document.querySelectorAll('#layer [data-sa]'); if(r.length) r[r.length-1].focus(); return; }
    case 'su-del-agt': {
      syncSetup(); const f = S.setup;
      f.anggota.splice(+v, 1); f.pin.splice(+v, 1); f.kamar.splice(+v, 1);
      if(f.anggota.length < 2){ f.anggota.push(''); f.pin.push(''); }
      return renderLayer();
    }
    case 'su-add-item': { syncSetup(); S.setup.items.push({id:uid(), nama:'', harga:''}); renderLayer();
      const r = document.querySelectorAll('#layer [data-si] [data-f=nama]'); if(r.length) r[r.length-1].focus(); return; }
    case 'su-del-item': syncSetup(); S.setup.items.splice(+v, 1); return renderLayer();
    case 'su-contoh': syncSetup(); S.setup.items = TARIF_CONTOH.perlengkapan.map(x=>({...x})); if(S.setup.igar==='') S.setup.igar = TARIF_CONTOH.igar; return renderLayer();
    case 'sv-setup': {
      syncSetup(); const f = S.setup;
      if(!f || f.step!==SU_N-1 || f.sibuk) return;
      const names = f.anggota.map(x=>x.trim()).filter(Boolean);
      if(!names.length) return ferr('Isi minimal satu nama anggota rumah.');
      const pinOf = Object.create(null); for(let i=0; i<f.anggota.length; i++){ const n = f.anggota[i].trim(); if(!n) continue;
        const p = String((f.pin||[])[i]||'').trim(); if(!PIN_OK(p)) return ferr('Isi PIN 4 angka untuk '+n+'.'); pinOf[n.toLowerCase()] = p; }
      if(new Set(names.map(x=>x.toLowerCase())).size !== names.length) return ferr('Ada nama anggota yang sama.');
      const igar = parseFloat(f.igar);
      if(f.igar==='' || !(igar>=0)) return ferr('Isi total igar (sewa) satu rumah per bulan. Isi 0 kalau tidak ada.');
      const items = f.items.map(x=>({id:x.id, nama:String(x.nama||'').trim(), harga:parseFloat(x.harga)})).filter(x=>x.nama || !isNaN(x.harga));
      if(items.some(x=>!x.nama)) return ferr('Setiap perlengkapan perlu nama.');
      if(items.some(x=>!(x.harga>=0))) return ferr('Isi total harga satu rumah untuk setiap perlengkapan.');
      if((f.kamar||[]).some(v=>String(v||'').trim()!=='' && !(parseFloat(v)>=0))) return ferr('Tambahan kamar harus angka 0 atau lebih.');
      if(new Set(items.map(x=>x.nama.toLowerCase())).size !== items.length) return ferr('Nama perlengkapan tidak boleh sama.');
      f.sibuk = true; el.disabled = true; el.textContent = t('Menyimpan…');
      f.dikirim=true; simpanDrafSetup(f);
      const ok = await simpanSetup(f, names, pinOf, igar, items);
      if(!ok){
        f.sibuk = false; f.ulangi = true;
        const tombol = document.querySelector('#layer [data-a="sv-setup"]');
        if(tombol){ tombol.disabled = false; tombol.textContent = t('Coba lagi'); }
        const kembali = document.querySelector('#layer [data-a="su-back"]');
        if(kembali) kembali.disabled = false;
        return;
      }
      const pembuat = house().members.find(m=>m.nama.toLowerCase()===names[0].toLowerCase())?.nama;
      if(f.panduan && pembuat && h.id===house().id) aktifkanLangkahAwal(house(), pembuat);
      S.sheet = null; S.setup = null;
      /* yang mengisi pengaturan awal = baris pertama; PIN-nya baru saja dia buat, jadi langsung dipakai tanpa pilih nama lagi */
      if(!getMe() && pembuat){ S.route = 'siapa'; return pakaiNama(pembuat); }
      if(!getMe()){ S.route = 'siapa'; render(); return toast('Rumah siap. Sekarang pilih namamu.'); }
      render(); toast('Rumah siap dipakai.');
      return;
    }
    case 'sv-anggaran': case 'del-anggaran': {
      if(!h.hasProfil) return ferr('Jalankan supabase-migration.sql dulu untuk memakai anggaran.');
      const n = a==='del-anggaran' ? 0 : parseFloat(val('a-v'));
      if(a==='sv-anggaran' && !(n>0)) return ferr('Isi angka anggaran per bulan.');
      const ok = await doAction(async()=>{
        await updateRow('houses', h.id, tarifPatch(h, {anggaran:n}));
        await catatLog(me||'—', n? `Atur anggaran bulanan ${nf.format(n)} EGP` : 'Hapus anggaran bulanan', 'houses');
      });
      if(ok){ S.sheet = null; render(); toast(n? 'Anggaran disimpan.' : 'Anggaran dihapus.'); }
      return;
    }

    /* ---- tata tertib ---- */
    case 'q-rule': {
      const teks = val('q-rule'); if(!teks) return ferr('Tulis aturannya.');
      const ok = await doAction(async()=>{ await insertRow('house_rules', {house_id:h.id, deskripsi:teks, aktif:true, urutan:h.rules.length+1}); await catatLog(me||'—', 'Tambah tata tertib', 'house_rules'); });
      /* renderBg: kalau pengguna sudah pindah halaman & mengetik selama menunggu server, isiannya tidak terhapus */
      if(ok){ const i = document.getElementById('q-rule'); if(i) i.value = ''; renderBg(); toast('Aturan ditambahkan.'); }
      return;
    }
    case 'sv-peraturan': {
      const teks = val('p-teks'); if(!teks) return ferr('Tulis isi aturannya.');
      const ok = await doAction(async()=>{ await updateRow('house_rules', id, {deskripsi:teks, aktif:chk('p-aktif')}); await catatLog(me||'—', 'Ubah tata tertib', 'house_rules'); });
      if(ok){ S.sheet = null; render(); }
      return;
    }
    case 'del-peraturan': {
      const ok = await doAction(async()=>{
        await deleteRow('house_rules', id);
        const sisa = h.rules.filter(x=>x.id!==id).sort((x,y)=>x.urutan-y.urutan);
        for(let i=0;i<sisa.length;i++) if(sisa[i].urutan!==i+1) await updateRow('house_rules', sisa[i].id, {urutan:i+1});
        await catatLog(me||'—', 'Hapus tata tertib', 'house_rules');
      });
      if(ok){ S.sheet = null; render(); }
      return;
    }
    case 'rule-move': {
      const rs = h.rules.slice().sort((x,y)=>x.urutan-y.urutan), i = rs.findIndex(x=>x.id===id);
      if(i<1) return;
      const ok = await doAction(async()=>{ await updateRow('house_rules', rs[i].id, {urutan:rs[i-1].urutan}); await updateRow('house_rules', rs[i-1].id, {urutan:rs[i].urutan}); await catatLog(me, 'Ubah urutan tata tertib', 'house_rules'); });
      if(ok) render();
      return;
    }

    /* ---- kategori ---- */
    case 'f-tambah-kat':
      syncCatat(); S.form.tambahKat = !S.form.tambahKat; renderLayer();
      document.getElementById('f-kat-baru')?.focus(); return;
    case 'q-kat': {
      const form = el.closest('.f-kategori')? S.form : null;
      const k = val(form?'f-kat-baru':'q-kat'); if(!k) return ferr('Tulis nama kategori.');
      if(h.setting.kategori.some(x=>x.toLowerCase()===k.toLowerCase())) return ferr('Kategori itu sudah ada.');
      if(k.toLowerCase()===KAT_MASUK.toLowerCase()) return ferr('Nama itu tidak bisa dipakai. Uang masuk dicatat per orang di tab Iuran.');
      el.disabled = true;
      const ok = await doAction(async()=>{ await updateRow('houses', h.id, {kategori:h.setting.kategori.concat(k)}); await catatLog(me, 'Tambah kategori '+k, 'houses'); });
      el.disabled = false;
      if(ok){
        if(form && S.form===form && S.sheet?.name==='catat'){
          syncCatat(); form.kat = k; form.tambahKat = false; form.katBaru = ''; form.semuaKat = false; catatDraf(); renderLayer();
          document.querySelector('.kpick .kp.on')?.scrollIntoView({block:'nearest',inline:'center'});
        } else { const i = document.getElementById('q-kat'); if(i) i.value = ''; renderBg(); }
        toast('Kategori '+k+' ditambahkan.');
      }
      return;
    }
    case 'kat-hapus': {
      if(h.setting.kategori.length<=1) return toast('Minimal satu kategori.');
      if(!confirm(t(`Hapus kategori ${v}? Catatan lama tetap tersimpan.`))) return;
      const ok = await doAction(async()=>{ await updateRow('houses', h.id, {kategori:h.setting.kategori.filter(k=>k!==v)}); await catatLog(me, 'Hapus kategori '+v, 'houses'); });
      if(ok) render();
      return;
    }

    /* ---- password ---- */
    case 'sv-pass': {
      if(DEMO) return ferr('Tidak tersedia di rumah contoh.');
      const p0=val('p0'), p1=val('p1'), p2=val('p2');
      if(p1.length<6) return ferr('Password baru minimal 6 karakter.');
      if(p1!==p2) return ferr('Dua password belum sama.');
      try{
        const { error:e1 } = await sb.auth.signInWithPassword({ email:emailFor(h.auth.username), password:p0 });
        if(e1) return ferr('Password lama salah.');
        const { error:e2 } = await sb.auth.updateUser({ password:p1 }); if(e2) throw e2;
        await catatLog(me||'—', 'Ganti password rumah', 'houses');
        closeSheet(); toast('Password diganti. Kabari penghuni lain.');
      }catch(err){ ferr(err.message || 'Gagal mengganti password.'); }
      return;
    }

    /* ---- laporan ---- */
    case 'lap-jenis': S.lapJenis = v; try{ sessionStore.setItem(LAPOR_JENIS, v); }catch(e){} return render();
    case 'lap-kirim': return kirimLaporanPdf();
    case 'csv': {
      const p = S.period||thisPeriod();
      const rows = [['Laporan', h.nama, pLabel(p)], [], ['IURAN'], ['Nama','Igar (EGP)','Perlengkapan (EGP)','Iuran (EGP)','Catatan','Dibayar (EGP)','Status']];
      aktifDi(h,p).forEach(m=>{ const c = rincian(h,m,p); rows.push([m.nama, r2(c.igar+c.kamar), c.perl, c.total, paketLabel(h,m), paidOf(h,m.id,p), STATUS_LABEL[statusOf(h,m,p)]]); });
      rows.push([], ['PENGELUARAN'], ['Tanggal','Kategori','Deskripsi','Nominal (EGP)','Besar','Dicatat oleh']);
      expIn(h,p).slice().reverse().forEach(e=>rows.push([e.tanggal, e.kategori, e.deskripsi, e.nominal, e.besar?'ya':'', e.dicatatOleh]));
      rows.push([], ['Kategori','Total (EGP)']); perKat(expIn(h,p)).forEach(c=>rows.push([c.k, c.v]));
      rows.push([], ['Iuran diterima bulan ini', masuk(h,p)], ['Infaq diterima', infaqMasuk(p)], ['Pemasukan lain', lainMasuk(h,p)], ['Total pengeluaran', keluar(h,p)],
        ['Selisih', r2(masukKas(h,p)-keluar(h,p))], ['Sisa saldo kas sekarang', r2(saldo(h))]);
      return unduh(`igarin-${p}.csv`, csvText(rows));
    }
    /* ---- panel pemilik ---- */
    case 'owner-unlock': {
      if(!sb) return ferr('Tidak bisa terhubung ke server.');
      try{
        const pass = val('ownpass'), { data, error } = await sb.rpc('owner_bundle', {p_passcode:pass});
        if(error) throw error; S.owner = data; S.ownerPass = pass; LACAK.setMati(true); S.ownTab = 'minggu'; ownIngat(pass); render(); muatJejak();
      }catch(err){
        /* tampilkan sebab aslinya: sandi salah, fungsi belum dibuat, atau
           file 04 belum dijalankan — dulu semuanya tertulis "Sandi salah" */
        const m = err && err.message ? err.message : '';
        ferr(/sandi salah/i.test(m) ? 'Sandi salah.'
           : /belum diatur/i.test(m) ? 'Sandi pemilik belum diatur — jalankan 04_isi_kode.sql di Supabase.'
           : /function|does not exist|schema cache/i.test(m) ? 'Fungsi owner_bundle belum ada — jalankan 03_fungsi.sql di Supabase.'
           : (m || 'Gagal membuka panel.'));
      }
      return;
    }
    case 'own-filter': S.filter = v; return render();
    case 'own-tab': {
      S.ownTab = v; window.scrollTo(0,0);
      /* "Minggu ini" butuh data pengunjung minimal 7 hari */
      if(v==='minggu' && S.jj && S.jj.hari===1){ S.jj.hari = 7; S.jj.rows = null; }
      render(); if((v==='jejak' || v==='minggu') && !(S.jj && (S.jj.rows || S.jj.loading))) muatJejak(); return;
    }
    case 'own-rentang': {
      S.ownRentang = +v; S.ownTgl = null; render();
      const jj = S.jj || (S.jj = {hari:7});
      if(!jj.loading && jj.hari!==0 && jj.hari < +v){ jj.hari = +v; muatJejak(); }   // 30 hari butuh data lebih panjang
      return;
    }
    case 'own-keluar': ownLupa(); S.owner = null; S.ownerPass = ''; return go('landing');
    case 'own-tgl-x': S.ownTgl = null; return render();
    case 'own-cl': S.ownCl = v; return render();
    case 'jj-hari': (S.jj || (S.jj = {})).hari = +v; S.jj.buka = null; S.jj.lagi = false; return muatJejak();
    case 'jj-muat': return muatJejak();
    case 'jj-sesi': S.jj.buka = S.jj.buka===v? null : v; return render();
    case 'jj-lagi': S.jj.lagi = true; return render();
    case 'jj-nolacak': LACAK.setMati(!LACAK.mati()); toast(LACAK.mati()? 'Perangkat ini tidak dihitung lagi.' : 'Perangkat ini ikut dihitung.'); return render();
    case 'own-new': S.ownForm = null; S.sheet = {name:'own-sale'}; return renderLayer();
    case 'own-geser': ownSync(); S.ownForm.geser++; return renderLayer();
    case 'own-bayar': ownSync(); S.ownForm.bayar = v; return renderLayer();   // nominal sudah terisi: keyboard tidak perlu dimunculkan
    case 'own-wa': salinKode(v); toast('Kode '+v+' disalin · membuka WhatsApp'); return;   // tautan tetap membuka WhatsApp
    case 'own-salin': {
      const k = S.ownSent && S.ownSent.kode;
      try{ await navigator.clipboard.writeText(k); toast('Kode disalin.'); }catch(e){ toast('Kode: '+k); }
      return;
    }
    /* reset password rumah yang lupa (panel pemilik → Client) */
    case 'own-reset': {
      const st = ownStok(S.owner), s = st.saleByKode[v] || {}, c = st.byKode[v] || {};
      S.ownReset = {kode:v, nama:s.nama||'', kontak:s.kontak||'', rumah:c.nama_rumah||s.nama||'', hasil:null};
      S.sheet = {name:'own-reset'}; return renderLayer();
    }
    case 'own-reset-ya': {
      const x = S.ownReset; if(!x || x.hasil) return;
      el.disabled = true;
      try{
        const { data, error } = await sb.rpc('owner_reset_sandi', {p_passcode:S.ownerPass, p_kode:x.kode});
        if(error) throw error;
        x.hasil = data; renderLayer();
      }catch(err){
        el.disabled = false; const m = err && err.message ? err.message : '';
        ferr(/function|does not exist|schema cache/i.test(m) ? 'Fungsi reset belum ada — jalankan 11_reset_sandi_admin.sql di Supabase.' : (m || 'Gagal mereset password.'));
      }
      return;
    }
    case 'own-reset-wa': { const x = S.ownReset; if(x && x.hasil) salinKode(x.hasil.sandi); toast('Password disalin · membuka WhatsApp'); return; }   // tautan tetap membuka WhatsApp
    case 'own-reset-salin': {
      const x = S.ownReset; if(!x || !x.hasil) return;
      try{ await navigator.clipboard.writeText(x.hasil.sandi); toast('Password disalin.'); }catch(e){ toast('Password: '+x.hasil.sandi); }
      return;
    }
    /* penghuni pertama yang login dengan password sementara membuat password baru (hanya sekali per reset) */
    case 'sv-wajib': {
      const p1 = val('p1'), p2 = val('p2');
      if(p1.length<6) return ferr('Password baru minimal 6 karakter.');
      if(p1!==p2) return ferr('Dua password belum sama.');
      el.disabled = true;
      try{
        const { data, error } = await sb.rpc('ganti_sandi_pertama', {p_baru:p1}); if(error) throw error;
        S.wajibGanti = false; S.sheet = null; renderLayer();
        toast(data==='ok' ? 'Password baru tersimpan. Kabari penghuni lain.' : 'Password sudah diganti penghuni lain. Minta password barunya ke dia.');
      }catch(err){ el.disabled = false; ferr(err.message || 'Gagal menyimpan password.'); }
      return;
    }
    case 'own-batch': {
      try{
        const { data:n, error } = await sb.rpc('owner_generate_codes', {p_passcode:S.ownerPass, p_n:100}); if(error) throw error;
        S.owner = (await sb.rpc('owner_bundle', {p_passcode:S.ownerPass})).data; render(); toast(n+' kode ditambahkan.');
      }catch(err){ toast(err.message); }
      return;
    }
    case 'own-csv': {
      const rows = [['kode','status','rumah','tanggal_terpakai','batch']].concat((S.owner.codes||[]).map(c=>[c.kode, c.status, c.nama_rumah||'', c.tgl_terpakai||'', c.batch]));
      return unduh('igarin-kode.csv', csvText(rows));
    }
    case 'sv-sale': {
      ownSync();
      const fm = S.ownForm, st = ownStok(S.owner);
      const kode = st.siap.length ? st.siap[fm.geser % st.siap.length].kode : '';
      if(!fm.nama) return ferr('Isi nama rumah / client.');
      if(ownSalahNomor(fm.kontak)) return ferr(ownSalahNomor(fm.kontak));
      if(!kode) return ferr('Stok kode siap kirim habis.');
      const nominal = fm.bayar==='bayar' ? (parseFloat(String(fm.nom).replace(/\D/g,''))||0) : 0;
      if(fm.bayar==='bayar' && !nominal) return ferr('Isi nominal yang diterima, atau pilih Gratis.');
      el.disabled = true;
      try{
        const { error } = await sb.rpc('owner_record_sale', {p_passcode:S.ownerPass, p_nama:fm.nama, p_kontak:fm.kontak, p_kode:kode, p_nominal:nominal});
        if(error) throw error;
        S.owner = (await sb.rpc('owner_bundle', {p_passcode:S.ownerPass})).data;
        S.ownSent = {nama:fm.nama, kontak:fm.kontak, kode}; S.ownForm = null; S.filter = 'terkirim';
        render(); S.sheet = {name:'own-sent'}; renderLayer();
      }catch(err){ el.disabled = false; ferr(err.message); }
      return;
    }
  }
});

/* Satu upaya bisa berhenti sesudah sebagian baris tersimpan. Baca ulang
   sebelum mengulang, termasuk jika respons terakhir hilang di jaringan. */
async function simpanSetup(f, names, pinOf, igar, items){
  const opsi = {tanpaNama:true};
  const ok = await doAction(async()=>{
    if(f.ulangi) await reloadHouse();
    const h = house();
    if(!h || h.id!==f.rumahId || S.setup!==f) throw new Error(t('Rumah berubah. Muat ulang halaman.'));
    const terdaftar = new Map(h.members.map(m=>[m.nama.toLowerCase(),m]));
    for(const [key, m] of terdaftar){
      if(!pinOf[key] || m.status==='keluar' || m.profil.pin!==await hashPin(h, pinOf[key])){
        throw new Error(t('Data penghuni sudah berubah. Periksa nama dan PIN atau muat ulang rumah.'));
      }
    }
    const perluTarif = !h.tarif.siap || tarifBerubah(h,igar,items);
    if(h.tarif.siap && perluTarif && h.payments.length) throw new Error(t('Rumah berubah. Muat ulang halaman.'));
    if(perluTarif){
      const katBaru = items.map(x=>x.nama).filter(n=>n.toLowerCase()!==KAT_MASUK.toLowerCase() && !h.setting.kategori.some(k=>k.toLowerCase()===n.toLowerCase()));
      await updateRow('houses', h.id, {...tarifPatch(h, {igar, perlengkapan:items}), ...(katBaru.length? {kategori:h.setting.kategori.concat(katBaru)} : {})});
    }
    for(const nama of names){
      const key = nama.toLowerCase();
      if(terdaftar.has(key)) continue;
      await insertRow('members', {house_id:h.id, nama, status:'aktif', tanggal_gabung:today(), profil:{warna:null, ikut:'semua', tugas:[], pin:await hashPin(h, pinOf[key])}});
    }
    if(!f.sudahLog){
      await catatLog(getMe()||names[0], `Pengaturan awal: ${names.length} anggota · igar ${nf.format(igar)} · ${items.length} perlengkapan`, 'houses');
      f.sudahLog = true; simpanDrafSetup(f);
    }
  }, opsi);
  if(!ok) return false;
  const h = house();
  const penghuni = new Map((h?.members||[]).map(m=>[m.nama.toLowerCase(),m]));
  if(!h || h.id!==f.rumahId || !h.tarif.siap || names.some(n=>!penghuni.has(n.toLowerCase()))){
    ferr(t('Data penghuni belum lengkap. Coba lagi.')); return false;
  }
  const tambahan = {...h.tarif.tambahan};
  let ubah = false;
  for(const [i,nama] of f.anggota.entries()){
    const n = r2(f.kamar[i]);
    if(!nama.trim() || !n) continue;
    const m = penghuni.get(nama.trim().toLowerCase());
    if(kamarDi(tambahan,m.id,thisPeriod())===n) continue;
    tambahan[m.id] = [{dari:thisPeriod(), n}]; ubah = true;
  }
  return !ubah || doAction(()=>updateRow('houses', h.id, tarifPatch(h, {tambahan})), opsi);
}

async function simpanSetelan(input,h){
  if(input.readOnly || !h || butuhNama()) return;
  const a = input.dataset.a, nilai = input.value.trim();
  const label = input.closest('label');
  let info = label.querySelector('.set-info');
  if(!info){
    info = document.createElement('small'); info.className = 'set-info'; info.setAttribute('role','status'); label.append(info);
  }
  const saldo = a==='set-saldo', nama = a==='set-nama';
  if((nama && !nilai) || (saldo && !Number.isFinite(input.valueAsNumber))){
    info.textContent = t(nama?'Isi nama rumah.':'Isi saldo awal. Ketik 0 jika kas kosong.');
    info.classList.add('gagal'); return;
  }
  const n = r2(nilai);
  const patch = saldo? {saldo_awal:n} : nama? {nama_rumah:nilai} : {kontak:nilai};
  const log = saldo? 'Ubah saldo awal kas jadi '+egp(n) : nama? 'Ubah nama rumah jadi '+nilai : 'Ubah nomor WhatsApp rumah';
  input.readOnly = true; info.classList.remove('gagal'); info.textContent = t('Menyimpan…');
  const ok = await doAction(async()=>{
    await updateRow('houses',h.id,patch);
    await catatLog(getMe(),log,'houses');
  }, {onError:()=>{ info.textContent = t('Belum terkonfirmasi. Periksa koneksi.'); }});
  input.readOnly = false;
  if(house()?.id!==h.id) return;
  if(!ok){
    info.classList.add('gagal');
    const btn = document.createElement('button'); btn.type='button'; btn.className='link'; btn.dataset.a='set-ulangi';
    btn.textContent = t('Coba lagi'); info.append(btn);
    if(!input.isConnected) toast('Belum terkonfirmasi. Periksa koneksi.');
    return;
  }
  if(saldo) input.value = String(n);
  delete input.dataset.dirty;
  const pesan = saldo? 'Saldo awal disimpan.' : nama? 'Nama rumah disimpan.' : 'Kontak disimpan.';
  info.textContent = t(pesan);
  if(!input.isConnected){ renderBg(); toast(pesan); }
}

/* tutup rumah contoh (tanpa konfirmasi) lalu kembali ke halaman utama */
async function doKeluarDemo(){
  if(!DEMO) return;
  try{ localStorage.removeItem(DEMO_BAWA_KEY); }catch(e){}
  DEMO = null; EXTRA = kosongExtra(); S.levelUp = null; S.me = ''; navPos = null; DB = {houses:{}, session:{}}; S.tab = 'beranda'; go('landing');
}

/* ---------- ketik, ubah, keyboard, geser ---------- */
/* Atur rumah: saat kolom diketik, menu bawah disembunyikan dan kolomnya digulir ke tengah layar (di atas keyboard) */
document.addEventListener('focusin', ev=>{
  const t = ev.target; if(!t || !t.closest || !t.closest('#atur,#setpg') || !/^(INPUT|SELECT)$/.test(t.tagName)) return;
  document.body.classList.add('at-edit');
  setTimeout(()=>{ if(document.activeElement===t) t.scrollIntoView({block:'center', behavior:'smooth'}); }, 320);
});
document.addEventListener('focusout', ()=>{ setTimeout(()=>{ const a = document.activeElement; if(!(a && a.closest && a.closest('#atur,#setpg') && /^(INPUT|SELECT)$/.test(a.tagName))) document.body.classList.remove('at-edit'); }, 120); });
/* ganti hari: tugas harian kembali belum dicentang walau app dibiarkan terbuka semalaman */
let hariKini = today();
function cekGantiHari(){
  if(today()===hariKini) return;
  hariKini = today(); bumpCalc();
  if(S.route==='app' && house()) render();
}
setInterval(cekGantiHari, 60000);
document.addEventListener('visibilitychange', ()=>{ if(!document.hidden) cekGantiHari(); });
let qTimer = null;
/* kolom PIN: hanya angka, maksimal 4 */
document.addEventListener('input', ev=>{
  const t = ev.target;
  if(t && t.classList && (t.id==='su-p0' || t.classList.contains('su-pin') || t.classList.contains('pin-in') || t.id==='m-pin')){
    const bersih = t.value.replace(/\D/g,'').slice(0,4);
    if(bersih !== t.value){ t.value = bersih; toast('PIN hanya boleh angka.'); }
  }
}, true);
document.addEventListener('input', ev=>{
  const t = ev.target;
  if(t.id==='f-note' && S.form) S.form.note = t.value;
  if(t.id==='f-kat-baru' && S.form) S.form.katBaru = t.value;
  if(t.id==='f-note' || t.id==='f-kat-baru') catatDraf();
  if(['set-nama','set-kontak','set-saldo'].includes(t.dataset?.a)){
    t.dataset.dirty='1';
    const info=t.closest('label').querySelector('.set-info');
    if(info) info.remove();
    const status=document.createElement('small');
    status.className='set-info'; status.textContent=window.t('Belum disimpan.');
    t.closest('label').append(status);
  }
  if(t.dataset?.a==='set-saldo'){
    const nol = document.querySelector('#setpg .awal-nol');
    if(nol) nol.hidden = t.valueAsNumber!==0;
  }
  if(t.id==='q-cari'){ clearTimeout(qTimer); qTimer = setTimeout(()=>{ S.q = t.value.trim(); render(); }, 220); }
  if(t.id==='pl-word'){ const b = document.querySelector('[data-a="pl-go"]'); if(b) b.disabled = t.value.trim()!=='PULIHKAN'; }
  /* ketik tambahan kamar di profil -> total iuran orang itu ikut berubah */
  if(t.id==='m-kamar' && S.mform){ S.mform.kamar = t.value; const el = document.getElementById('m-total'), h = house();
    if(el && h){ const c = rincianIkut(h, S.mform.ikut, S.mform.id); el.textContent = egp(r2(c.total - c.kamar + Math.max(0, parseFloat(t.value)||0))); }
    const box = document.getElementById('m-kamar-box'), ada = box && box.querySelector('.kamar-kapan'); kamarBoxUlang();
    if(!ada && box && box.querySelector('.kamar-kapan')) box.querySelector('.kamar-kapan').classList.add('baru'); }
  if(t.id==='m-kamar-sejak' && S.mform){ S.mform.kamarDari = t.value; kamarBoxUlang(); }
  /* ketik igar / harga -> total iuran full ikut dihitung ulang tanpa menutup keyboard */
  if(S.setup && t.closest('.sheet.setup')){
    syncSetup(); const el = document.getElementById('su-info'); if(el) el.innerHTML = suInfo();
    const e2 = document.getElementById('su-igar-info'); if(e2) e2.innerHTML = suIgarInfo();
    const label = document.querySelector('.su-foot [data-go] span');
    if(label && S.setup.step===1) label.textContent = suLanjut(S.setup);
  }
  if(S.aform && S.page==='atur' && t.closest && t.closest('#atur')){ syncAtur(); const e = document.getElementById('atur-prev'); if(e) e.innerHTML = aturPrev(); }
  if(S.tform && (t.id==='t-igar' || (t.dataset && t.dataset.f==='harga'))){
    syncTForm(); const el = document.getElementById('tf-info'); if(el) el.innerHTML = tfInfo();
  }
});
document.addEventListener('change', async ev=>{
  const t = ev.target, h = house();
  if(t.id==='f-date' && S.form && t.value){ syncCatat(); catatDraf(); return renderLayer(); }
  if(t.id==='cad-file'){
    const f = t.files && t.files[0]; t.value = ''; if(!f || !h) return;
    if(f.size > 50*1024*1024) return toast('File terlalu besar untuk cadangan Igarin.');
    let c = null;
    try{ c = JSON.parse(await f.text()); }catch(e){ return toast('File tidak bisa dibaca. Pilih file .json dari Igarin.'); }
    const err = cekCadangan(c); if(err) return toast(err);
    S.pulih = {c, sumber:f.name}; S.sheet = {name:'pulihkan'}; return renderLayer();
  }
  const a = t.dataset && t.dataset.a; if(!a || (!h && a!=='own-tgl')) return;
  if(['set-nama','set-kontak','set-saldo'].includes(a)) return simpanSetelan(t,h);
  else if(a==='own-tgl'){
    S.ownTgl = t.value || null; render();
    const jj = S.jj || (S.jj = {hari:7});
    if(S.ownTgl && !jj.loading && jj.hari!==0 && S.ownTgl < dShift(today(), -(jj.hari - 1))){ jj.hari = 30; if(S.ownTgl < dShift(today(), -29)) jj.hari = 0; muatJejak(); }
  }
  else if(a==='ubah-tgl-bayar' && t.value){
    /* ubah tanggal pembayaran yang sudah tercatat (mis. ditandai lewat tombol geser = hari ini) */
    const rec = h.payments.find(x=>x.id===t.dataset.id), pm = rec && h.members.find(x=>x.id===rec.memberId);
    if(!rec || rec.tanggal===t.value) return;
    if(pm && pm.nama!==getMe()){ renderLayer(); return toast(t('Hanya ')+pm.nama+t(' yang bisa mengubah iurannya sendiri.')); }
    const ok = await doAction(async()=>{ await updateRow('payments', rec.id, {tanggal_bayar:t.value}); await catatLog(getMe(), 'Ubah tanggal bayar '+(pm? pm.nama+' ' : '')+'jadi '+dLabel(t.value), 'payments'); });
    if(ok){ rec.tanggal = t.value; bumpCalc(); renderLayer(); toast('Tanggal bayar diubah ke '+dLabel(t.value)+'.'); }
  }
  else if(a==='set-popup'){ await doAction(async()=>{ await updateRow('houses', h.id, {popup_freq:t.value}); await catatLog(getMe(), 'Ubah jadwal pengingat tata tertib', 'houses'); }); toast('Disimpan.'); }
});
document.addEventListener('keydown', ev=>{
  const t = ev.target, typing = t && (t.tagName==='INPUT' || t.tagName==='TEXTAREA' || t.tagName==='SELECT');
  if(ev.key==='Escape'){ if(S.sheet?.name==='setup') return suKembali(); if(S.sheet || S.rulesPopup || S.levelUp) closeSheet(); return; }
  /* pengaturan awal: Enter pindah ke kolom berikutnya, di kolom terakhir = Lanjut */
  if(ev.key==='Enter' && S.setup && t && t.tagName==='INPUT' && t.closest && t.closest('.sheet.setup')){
    ev.preventDefault();
    const row = t.closest('[data-si]');
    if(row){ if(t.dataset.f==='nama') row.querySelector('[data-f=harga]').focus(); else t.blur(); return; }
    const ke = t.dataset.sa!=null ? document.querySelector('#layer [data-sp="'+t.dataset.sa+'"]') : t.dataset.sp!=null ? document.querySelector('#layer [data-sa="'+(+t.dataset.sp+1)+'"]') : null;
    if(ke) ke.focus(); else { const b = document.querySelector('#layer [data-go]'); if(b) b.click(); }
    return;
  }
  /* obrolan: Enter kirim, Shift+Enter baris baru */
  if(S.rulesPopup && !typing && (ev.key==='ArrowRight' || ev.key==='ArrowLeft')){ ev.preventDefault(); return slideTo(S.slide + (ev.key==='ArrowRight'?1:-1)); }
  if(S.sheet && S.sheet.name==='catat' && !typing && !ev.ctrlKey && !ev.metaKey){
    if(/^[0-9]$/.test(ev.key)){ ev.preventDefault(); return keyIn(ev.key); }
    if(ev.key==='.' || ev.key===','){ ev.preventDefault(); return keyIn('.'); }
    if(ev.key==='Backspace'){ ev.preventDefault(); return keyIn('del'); }
    if(ev.key==='Enter' && !(t && t.closest && t.closest('button'))){ ev.preventDefault(); const b = document.querySelector('#layer [data-a="f-simpan"]'); if(b) b.click(); return; }
  }
  if(ev.key!=='Enter' || !t || !t.id) return;
  if(t.id==='q-cari'){ ev.preventDefault(); t.blur(); return; }
  /* form client pemilik: nama → kontak → keyboard ditutup */
  if(t.id==='o-nama'){ ev.preventDefault(); document.getElementById('o-kontak').focus(); return; }
  if(t.id==='o-kontak' || t.id==='o-nom'){ ev.preventDefault(); t.blur(); return; }
  if(t.id==='f-kat-baru'){ ev.preventDefault(); t.closest('.f-kategori').querySelector('button[data-a="q-kat"]').click(); return; }
  if(t.id==='pass' && S.route==='aktivasi') return;
  const map = {'q-anggota':'q-anggota','q-anggota-pin':'q-anggota','aku-pin':'aku-simpan','q-rule':'q-rule','q-kat':'q-kat','aku-baru':'aku-lanjut','pin-in':'pin-cek','pass':'masuk','f-note':'f-simpan','ownpass':'owner-unlock','m-task-new':'mf-task-add','b-infaq':'sv-infaq','g-t':'gf-simpan'};
  const aksi = map[t.id]; if(!aksi) return;
  ev.preventDefault();
  const btn = document.querySelector(`#layer [data-a="${aksi}"]`) || document.querySelector(`[data-a="${aksi}"]`); if(btn) btn.click();
});
/* geser slide tata tertib -> titik & tombol ikut */
document.addEventListener('scroll', ev=>{
  const b = ev.target; if(!b || b.id!=='rslides') return;
  const i = Math.round(b.scrollLeft / b.clientWidth);
  if(i!==S.slide) updateSlide(i);
}, true);
/* geser/ketuk grafik untuk melihat nilai tiap titik */
['pointerdown','pointermove'].forEach(type=>document.addEventListener(type, ev=>{
  const el = ev.target.closest && ev.target.closest('#chart'); if(!el || !CH) return;
  const r = el.getBoundingClientRect(), xp = (ev.clientX - r.left) / r.width * 100;
  paintTip(Math.round((xp - 3) / 94 * (CH.n - 1)));
}, {passive:true}));

/* tarik lembar bawah lewat pegangan/judul: ikut jari, lepas jauh atau cepat = tutup, selain itu kembali ke tempat */
let tarik = null;
document.addEventListener('pointerdown', ev=>{
  const sh = ev.target.closest && ev.target.closest('#layer .sheet');
  if(!sh || sh.classList.contains('setup') || ev.button > 0) return;
  if(!ev.target.closest('.grab, .sh-hd') || ev.target.closest('button, input, select, textarea, a')) return;
  tarik = {sh, scrim:sh.parentElement, y0:ev.clientY, dy:0, t0:performance.now(), last:ev.clientY, tl:performance.now(), v:0};
}, {passive:true});
document.addEventListener('pointermove', ev=>{
  if(!tarik) return;
  const now = performance.now(), raw = ev.clientY - tarik.y0;
  tarik.v = (ev.clientY - tarik.last) / Math.max(1, now - tarik.tl); tarik.last = ev.clientY; tarik.tl = now;
  tarik.dy = raw > 0 ? raw : raw / 6;   // ke atas terasa seperti karet
  if(Math.abs(raw) < 3) return;
  tarik.sh.style.animation = 'none'; tarik.sh.style.transition = 'none';
  tarik.sh.style.transform = `translateY(${tarik.dy.toFixed(1)}px)`;
  if(tarik.scrim) tarik.scrim.style.opacity = String(Math.max(.35, 1 - Math.max(0, tarik.dy) / 600));
}, {passive:true});
['pointerup','pointercancel'].forEach(type=>document.addEventListener(type, ()=>{
  if(!tarik) return;
  const {sh, scrim, dy, v} = tarik; tarik = null;
  if(Math.abs(dy) < 3) return;
  if(dy > 120 || (v > .5 && dy > 24)){
    sh.style.transition = 'transform 200ms var(--ease-out)'; sh.style.transform = 'translateY(100%)';
    closeSheet();
    if(S.sheet){ sh.style.transform = ''; }   // lembar wajib: tidak bisa ditutup, kembalikan
  } else {
    sh.style.transition = 'transform 260ms var(--ease-drawer)'; sh.style.transform = '';
    if(scrim){ scrim.style.transition = 'opacity 200ms ease'; scrim.style.opacity = ''; }
  }
}));

