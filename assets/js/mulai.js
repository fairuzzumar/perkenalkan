/* Igarin · mulai.js — Mulai aplikasi (boot)
   (dipecah dari index.html; isi kode tidak diubah. Urutan muat di index.html PENTING.) */
/* ---------- mulai ---------- */
(async function(){
  if(sb){
    try{
      const { data:{ session } } = await sb.auth.getSession();
      if(session){
        /* sesi masih ada: coba muat rumah, ulang sekali kalau jaringan lambat — jangan diam-diam jatuh ke landing */
        try{ await reloadHouse(); }catch(e){ await new Promise(r=>setTimeout(r, 1500)); await reloadHouse(); }
        afterLogin();
      }
    }catch(e){ toast('Koneksi lambat — rumahmu belum termuat. Muat ulang halaman sebentar lagi.'); }
  }
  LACAK.mulai();
  terapkanBahasa();
  render();
  cekHashPemilik();
  cekWajibGanti();   // sesi lama yang masih memakai password sementara hasil reset
  if((ownDiPanel && S.route==='landing') || (S.route==='owner' && !S.owner)){ if(await ownPulih()){ render(); muatJejak(); } }
  muatJumlahRumah();
  setTimeout(tawarPasang, 3000);
  if(!sb) toast('Gagal memuat koneksi server — hanya rumah contoh yang bisa dibuka.');
})();
