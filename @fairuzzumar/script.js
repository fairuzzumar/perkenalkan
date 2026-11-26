/* ============================================================
   NEO-BENTO EDITORIAL PORTFOLIO — INTERACTIVE SCRIPTS
   ============================================================ */

(() => {
  'use strict';

  // ---------- 1. LANGUAGE TOGGLE (ID / EN) ----------
  const langToggle = document.getElementById('langToggle');
  const langLabel = document.getElementById('langLabel');
  let currentLang = localStorage.getItem('portfolio_lang') || 'id';

  const i18n = {
    id: {
      nav_about: 'Tentang',
      nav_skills: 'Keahlian',
      nav_history: 'Riwayat',
      nav_projects: 'Proyek',
      nav_faq: 'FAQ',
      nav_cta: 'Hubungi Saya',
      hero_status: 'Terbuka untuk proyek & peran penuh waktu',
      hero_title: 'Product Engineer & UI Developer',
      hero_desc:
        'Merancang aplikasi web yang cepat, mudah digunakan, dan berkarakter—dari sistem desain hingga layanan backend siap produksi.',
      hero_cta_work: 'Lihat Proyek',
      hero_cta_cv: 'Ringkasan CV',
      hero_metric_label: 'Proyek Selesai',
      about_tag: 'Tentang Saya',
      about_heading: 'Membangun produk digital yang rapi secara teknis dan nyaman digunakan',
      about_sub:
        'Lebih dari 5 tahun merancang aplikasi web, antarmuka interaktif, dan sistem produksi untuk tim startup hingga enterprise.',
      approach_tag: 'Pendekatan Kerja',
      approach_title: 'Terstruktur & Berorientasi Hasil',
      approach_desc:
        'Setiap proyek dimulai dari pemahaman masalah bisnis dan alur pengguna. Saya menulis kode modular yang mudah dirawat, memperhatikan detail transisi antarmuka, dan menguji performa sebelum rilis ke produksi.',
      workflow_tag: 'Kolaborasi & Kecepatan',
      workflow_title: 'Dari Prototipe ke Produk Nyata',
      workflow_desc:
        'Terbiasa bekerja lintas disiplin bersama desainer produk, engineer backend, maupun pemangku kepentingan—memastikan ide di Figma terwujud presisi hingga ke integrasi API dan deployment cloud.',
      skills_tag: 'Keahlian Inti',
      skills_title: 'Kombinasi lengkap untuk membangun produk web modern',
      skills_sub:
        'Dari antarmuka penuh warna dan responsif hingga integrasi data dan kecerdasan buatan.',
      history_tag: 'Riwayat Lengkap',
      history_title: 'Pengalaman, Pendidikan & Sertifikasi',
      projects_tag: 'Karya Pilihan',
      projects_title: 'Proyek & Studi Kasus',
      faq_tag: 'Pertanyaan Umum',
      faq_title: 'Hal yang sering ditanyakan',
      faq_sub:
        'Informasi ringkas mengenai ketersediaan, alur kerja, dan layanan yang saya tawarkan.',
      contact_tag: 'Kontak',
      contact_title: 'Mari diskusikan ide atau proyek Anda',
      contact_desc:
        'Kirim detail singkat mengenai kebutuhan produk, jadwal, atau peluang kerja sama. Pesan akan dibalas dalam 24 jam.',
      form_name: 'Nama Lengkap',
      form_email: 'Email',
      form_subject: 'Topik',
      form_message: 'Pesan',
      form_submit: 'Kirim Pesan',
    },
    en: {
      nav_about: 'About',
      nav_skills: 'Skills',
      nav_history: 'History',
      nav_projects: 'Projects',
      nav_faq: 'FAQ',
      nav_cta: 'Contact Me',
      hero_status: 'Available for projects & full-time roles',
      hero_title: 'Product Engineer & UI Developer',
      hero_desc:
        'Building fast, intuitive, and expressive web applications—from design systems to production-ready backend services.',
      hero_cta_work: 'View Projects',
      hero_cta_cv: 'CV Summary',
      hero_metric_label: 'Shipped Projects',
      about_tag: 'About Me',
      about_heading: 'Building digital products with sound engineering and thoughtful UI',
      about_sub:
        'Over 5 years crafting web applications, interactive interfaces, and production systems for startups and enterprises.',
      approach_tag: 'Work Approach',
      approach_title: 'Structured & Outcome-Driven',
      approach_desc:
        'Every project begins with understanding user flows and business goals. I write modular, maintainable code, refine interface transitions, and benchmark performance prior to launch.',
      workflow_tag: 'Collaboration & Speed',
      workflow_title: 'From Prototype to Production',
      workflow_desc:
        'Experienced collaborating across product designers, backend engineers, and stakeholders—turning Figma concepts into accurate production releases and cloud deployments.',
      skills_tag: 'Core Capabilities',
      skills_title: 'Full spectrum to build modern web products',
      skills_sub:
        'From colorful responsive interfaces to data pipelines and applied AI integration.',
      history_tag: 'Full Background',
      history_title: 'Experience, Education & Certifications',
      projects_tag: 'Selected Work',
      projects_title: 'Projects & Case Studies',
      faq_tag: 'FAQ',
      faq_title: 'Frequently asked questions',
      faq_sub:
        'Quick answers on availability, workflow, and services offered.',
      contact_tag: 'Contact',
      contact_title: "Let's discuss your idea or project",
      contact_desc:
        'Share a short brief about your product goals, timeline, or collaboration inquiry. Replies usually within 24 hours.',
      form_name: 'Full Name',
      form_email: 'Email',
      form_subject: 'Topic',
      form_message: 'Message',
      form_submit: 'Send Message',
    },
  };

  function applyLanguage(lang) {
    const dict = i18n[lang] || i18n.id;
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (dict[key]) el.textContent = dict[key];
    });
    if (langLabel) langLabel.textContent = lang.toUpperCase();
    document.documentElement.setAttribute('lang', lang);
  }

  applyLanguage(currentLang);

  langToggle?.addEventListener('click', () => {
    currentLang = currentLang === 'id' ? 'en' : 'id';
    localStorage.setItem('portfolio_lang', currentLang);
    applyLanguage(currentLang);
  });

  // ---------- 2. MOBILE NAVIGATION ----------
  const hamburger = document.getElementById('hamburger');
  const navLinks = document.getElementById('navLinks');

  hamburger?.addEventListener('click', () => {
    const isOpen = navLinks.classList.toggle('open');
    hamburger.setAttribute('aria-expanded', String(isOpen));
  });

  navLinks?.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      navLinks.classList.remove('open');
      hamburger?.setAttribute('aria-expanded', 'false');
    });
  });

  // ---------- 3. SCROLL PROGRESS & ACTIVE NAV ----------
  const scrollProgress = document.getElementById('scrollProgress');
  const navbar = document.getElementById('navbar');
  const sections = document.querySelectorAll('main section[id]');
  const navItems = document.querySelectorAll('.nav-link');

  function handleScroll() {
    const top = window.scrollY;
    const height = document.documentElement.scrollHeight - window.innerHeight;
    if (scrollProgress) {
      scrollProgress.style.width = `${height > 0 ? (top / height) * 100 : 0}%`;
    }
    navbar?.classList.toggle('scrolled', top > 20);

    let activeId = '';
    sections.forEach((sec) => {
      if (top >= sec.offsetTop - 150) activeId = sec.id;
    });
    navItems.forEach((item) => {
      item.classList.toggle('active', item.getAttribute('href') === `#${activeId}`);
    });
  }

  window.addEventListener('scroll', handleScroll, { passive: true });
  handleScroll();

  // ---------- 4. HERO DEVICE MOCKUP INTERACTIVE SWITCHES ----------
  const activeFocusLabel = document.getElementById('activeFocusLabel');
  const switches = document.querySelectorAll('.mini-switch');

  switches.forEach((sw) => {
    sw.addEventListener('click', () => {
      const nextState = !sw.classList.contains('active');
      sw.classList.toggle('active', nextState);
      sw.setAttribute('aria-pressed', String(nextState));

      const activeNames = Array.from(switches)
        .filter((item) => item.classList.contains('active'))
        .map((item) => item.getAttribute('data-focus'));

      if (activeFocusLabel) {
        if (activeNames.length === 0) {
          activeFocusLabel.textContent = 'Siap Kolaborasi';
        } else if (activeNames.length === 1) {
          activeFocusLabel.textContent = activeNames[0];
        } else if (activeNames.length === 2) {
          activeFocusLabel.textContent = `${activeNames[0].split(' ')[0]} & ${activeNames[1].split(' ')[0]}`;
        } else {
          activeFocusLabel.textContent = 'Full-Spectrum UI';
        }
      }
    });
  });

  // ---------- 5. SCROLL REVEAL & COUNTERS ----------
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('visible');

        entry.target.querySelectorAll('.counter-num').forEach((numEl) => {
          if (numEl.dataset.done) return;
          numEl.dataset.done = 'true';
          const target = parseInt(numEl.dataset.target || '0', 10);
          let val = 0;
          const step = Math.max(1, Math.ceil(target / 24));
          const timer = setInterval(() => {
            val = Math.min(target, val + step);
            numEl.textContent = String(val);
            if (val >= target) clearInterval(timer);
          }, 26);
        });

        revealObserver.unobserve(entry.target);
      });
    },
    { threshold: 0.12 }
  );

  document.querySelectorAll('.reveal').forEach((el) => revealObserver.observe(el));

  // ---------- 6. HISTORY FILTER TABS ----------
  const historyTabs = document.querySelectorAll('[data-history-tab]');
  const historyGroups = document.querySelectorAll('[data-history-group]');
  const historyLayout = document.querySelector('.history-layout');

  historyTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      historyTabs.forEach((t) => {
        t.classList.remove('active');
        t.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');

      const target = tab.getAttribute('data-history-tab');
      historyLayout?.classList.toggle('single-col', target !== 'all');

      historyGroups.forEach((group) => {
        const show = target === 'all' || group.getAttribute('data-history-group') === target;
        group.classList.toggle('is-hidden', !show);
      });
    });
  });

  // ---------- 7. PROJECT FILTER TABS ----------
  const projectFilters = document.querySelectorAll('[data-project-filter]');
  const projectCards = document.querySelectorAll('.project-card');

  projectFilters.forEach((btn) => {
    btn.addEventListener('click', () => {
      projectFilters.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const filter = btn.getAttribute('data-project-filter');

      projectCards.forEach((card) => {
        const match = filter === 'all' || card.getAttribute('data-category') === filter;
        card.classList.toggle('hidden-card', !match);
        if (match) card.classList.add('visible');
      });
    });
  });

  // ---------- 8. PROJECT MODAL ----------
  const projectData = {
    kala: {
      category: 'AI & Analitik',
      title: 'Kala Workspace',
      banner: '#d6f549',
      desc: 'Platform sintesis riset dan dokumen tim dengan pencarian semantik serta visualisasi relasi data secara real-time.',
      challenge: 'Menjaga latensi streaming hasil pencarian tetap di bawah 150ms saat merender graph relasi dokumen berskala besar di browser.',
      impact: 'Digunakan oleh 18.000+ peneliti & analis produk; mempercepat penyusunan laporan riset tim hingga 65%.',
      tech: ['Next.js', 'TypeScript', 'Python FastAPI', 'WebSockets'],
    },
    sakupay: {
      category: 'Fintech Web',
      title: 'SakuPay Ledger',
      banner: '#dbeafe',
      desc: 'Dashboard keuangan bisnis multi-mata uang dengan grafik arus kas interaktif dan pelacakan anomali transaksi.',
      challenge: 'Menampilkan puluhan ribu baris mutasi transaksi secara mulus tanpa membebani memori perangkat pengguna.',
      impact: 'Mencapai skor Lighthouse Performance 98/100 dan mempercepat proses rekonsiliasi keuangan harian tim.',
      tech: ['React', 'TypeScript', 'PostgreSQL', 'Virtual Table'],
    },
    loka: {
      category: 'Design System',
      title: 'Loka UI Kit',
      banner: '#ffe4de',
      desc: 'Pustaka komponen UI lintas produk dengan 60+ elemen aksesibel, token tema otomatis, dan dokumentasi Storybook.',
      challenge: 'Menyatukan konsistensi visual 4 tim produk berbeda sambil tetap memberi keleluasaan kustomisasi tema.',
      impact: 'Diadopsi di 9 aplikasi produksi dan memangkas waktu pengerjaan fitur antarmuka baru hingga 2.4x lipat.',
      tech: ['Design Tokens', 'Storybook', 'Figma', 'CSS Variables'],
    },
    kirimcepat: {
      category: 'Logistik & Ops',
      title: 'KirimCepat Ops',
      banner: '#d1fae5',
      desc: 'Portal pemantauan armada dan manajemen stok gudang real-time untuk jaringan distribusi 14 kota.',
      challenge: 'Menjaga sinkronisasi status pengiriman di jaringan seluler lapangan yang koneksinya tidak stabil.',
      impact: 'Mengurangi selisih pencatatan stok gudang hingga 44% dalam kuartal pertama implementasi.',
      tech: ['Vue / Nuxt', 'Node.js', 'Redis', 'REST API'],
    },
    suaranote: {
      category: 'Audio & AI',
      title: 'SuaraNote Transcriber',
      banner: '#141514',
      desc: 'Aplikasi notulen rapat dwibahasa (Indonesia & Inggris) otomatis yang merangkum keputusan dan daftar tugas tim.',
      challenge: 'Menangani alih-kode kalimat campuran Indonesia-Inggris dengan akurasi istilah teknis yang tetap tinggi.',
      impact: 'Menghemat rata-rata 4,5 jam kerja administratif per minggu bagi setiap pimpinan proyek.',
      tech: ['FastAPI', 'ASR Pipeline', 'React', 'PostgreSQL'],
    },
    kanvas: {
      category: 'Interactive Web',
      title: 'Kanvas Editorial Builder',
      banner: '#ede9fe',
      desc: 'Alat penyusun halaman portofolio dan presentasi interaktif berbasis grid modular langsung di browser.',
      challenge: 'Memberikan pengalaman drag-and-snap grid yang presisi pada berbagai rasio layar desktop maupun tablet.',
      impact: 'Mempercepat pembuatan halaman kampanye tim pemasaran dari 3 hari menjadi kurang dari 2 jam.',
      tech: ['Canvas API', 'TypeScript', 'CSS Grid', 'SVG'],
    },
  };

  const projectModal = document.getElementById('projectModal');
  const modalClose = document.getElementById('modalClose');
  const modalBanner = document.getElementById('modalBanner');
  const modalCategory = document.getElementById('modalCategory');
  const modalTitle = document.getElementById('modalTitle');
  const modalDesc = document.getElementById('modalDesc');
  const modalChallenge = document.getElementById('modalChallenge');
  const modalImpact = document.getElementById('modalImpact');
  const modalTech = document.getElementById('modalTech');
  const modalContactBtn = document.getElementById('modalContactBtn');

  projectCards.forEach((card) => {
    card.addEventListener('click', () => {
      const info = projectData[card.getAttribute('data-project')];
      if (!info || !projectModal) return;

      modalBanner.style.background = info.banner;
      modalCategory.textContent = info.category;
      modalTitle.textContent = info.title;
      modalDesc.textContent = info.desc;
      modalChallenge.textContent = info.challenge;
      modalImpact.textContent = info.impact;
      modalTech.innerHTML = info.tech.map((t) => `<span>${t}</span>`).join('');

      projectModal.hidden = false;
      document.body.style.overflow = 'hidden';
    });
  });

  // ---------- 9. CV MODAL & MODAL CLOSE ----------
  const cvModal = document.getElementById('cvModal');
  const openCvBtn = document.getElementById('openCvBtn');
  const cvModalClose = document.getElementById('cvModalClose');
  const cvCloseSecondary = document.getElementById('cvCloseSecondary');

  function closeModals() {
    if (projectModal) projectModal.hidden = true;
    if (cvModal) cvModal.hidden = true;
    document.body.style.overflow = '';
  }

  openCvBtn?.addEventListener('click', () => {
    if (cvModal) {
      cvModal.hidden = false;
      document.body.style.overflow = 'hidden';
    }
  });

  modalClose?.addEventListener('click', closeModals);
  modalContactBtn?.addEventListener('click', closeModals);
  cvModalClose?.addEventListener('click', closeModals);
  cvCloseSecondary?.addEventListener('click', closeModals);

  [projectModal, cvModal].forEach((modal) => {
    modal?.addEventListener('click', (e) => {
      if (e.target === modal) closeModals();
    });
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModals();
  });

  // ---------- 10. FAQ ACCORDION ----------
  const faqItems = document.querySelectorAll('.faq-item');

  faqItems.forEach((item) => {
    const trigger = item.querySelector('.faq-trigger');
    trigger?.addEventListener('click', () => {
      const isOpen = item.classList.contains('open');
      faqItems.forEach((other) => {
        other.classList.remove('open');
        other.querySelector('.faq-trigger')?.setAttribute('aria-expanded', 'false');
      });
      if (!isOpen) {
        item.classList.add('open');
        trigger.setAttribute('aria-expanded', 'true');
      }
    });
  });

  // ---------- 11. COPY EMAIL & CONTACT FORM ----------
  const copyEmailBtn = document.getElementById('copyEmailBtn');
  const copyEmailLabel = document.getElementById('copyEmailLabel');

  copyEmailBtn?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText('halo@fairuzzumar.dev');
      if (copyEmailLabel) copyEmailLabel.textContent = currentLang === 'en' ? 'Copied' : 'Tersalin';
      setTimeout(() => {
        if (copyEmailLabel) copyEmailLabel.textContent = currentLang === 'en' ? 'Copy' : 'Salin';
      }, 2000);
    } catch {
      if (copyEmailLabel) copyEmailLabel.textContent = 'halo@fairuzzumar.dev';
    }
  });

  const contactForm = document.getElementById('contactForm');
  const formFeedback = document.getElementById('formFeedback');

  contactForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const sender = document.getElementById('senderName')?.value.trim() || 'Anda';
    if (formFeedback) {
      formFeedback.textContent =
        currentLang === 'en'
          ? `Thank you, ${sender}. Your message has been received.`
          : `Terima kasih, ${sender}. Pesan Anda telah diterima.`;
    }
    contactForm.reset();
  });

  // ---------- 12. YEAR ----------
  const yearEl = document.getElementById('currentYear');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
})();
