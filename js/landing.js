window.PANDAWA_LANDING = {
  articleIdx: 0,
  articleTimer: null,
  getPhotos() {
    const raw = localStorage.getItem("pandawa_landing_photos_v1");
    return raw ? JSON.parse(raw) : [
      { id: "ph-1", url: "assets/gedung-kupang.png", caption: "Kantor Dinas Kesehatan, Pengendalian Penduduk & KB Kab. Kupang – Naibonat" },
      { id: "ph-2", url: "assets/logo-pandawa.png", caption: "Transformasi Digital Layanan Kepegawaian Terpadu PANDAWA-DINKESP2KB" }
    ];
  },
  savePhotos(list) { localStorage.setItem("pandawa_landing_photos_v1", JSON.stringify(list)); },
  getArticles() {
    const raw = localStorage.getItem("pandawa_landing_articles_v1");
    return raw ? JSON.parse(raw) : [
      { id: "art-1", title: "Pedoman Perencanaan Kebutuhan SDMK & Peta Jabatan Tahun 2026", link: "https://kemkes.go.id", category: "Kebijakan SDMK", summary: "Acuan penyusunan analisis beban kerja (ABK) dan usulan formasi tenaga kesehatan di lingkungan Dinkes & Puskesmas." },
      { id: "art-2", title: "Peraturan Kenaikan Gaji Berkala (KGB) ASN & PPPK di Lingkungan Pemkab Kupang", link: "https://bkn.go.id", category: "Kepegawaian", summary: "Tata cara verifikasi TMT berkala dan sinkronisasi data administrasi antara Sub Bag. UP dan Sub Bag. Keuangan." }
    ];
  },
  saveArticles(list) { localStorage.setItem("pandawa_landing_articles_v1", JSON.stringify(list)); },
  init() { this.renderPublicStats(); this.renderPhotoCarousel(); this.renderArticleSlider(); this.renderAdminCMS(); },
  renderPublicStats() {
    const pList = JSON.parse(localStorage.getItem("pandawa_pegawai_v1") || "[]");
    const total = pList.length || (window.DEFAULT_PEGAWAI ? window.DEFAULT_PEGAWAI.length : 0);
    if (document.getElementById("pub-stat-total")) document.getElementById("pub-stat-total").innerText = total;
    if (document.getElementById("pub-stat-dinkes")) document.getElementById("pub-stat-dinkes").innerText = pList.filter(p => p.kategoriUnit === "Dinkes" || p.kategoriUnit === "Labkesda").length;
    if (document.getElementById("pub-stat-pkm")) document.getElementById("pub-stat-pkm").innerText = pList.filter(p => p.kategoriUnit === "Puskesmas").length;
    const ctx = document.getElementById("pub-chart-canvas");
    if (ctx && window.Chart) {
      if (this._pubChart) this._pubChart.destroy();
      const pns = pList.filter(p => p.statusPegawai === "PNS").length || 2, pppk = pList.filter(p => p.statusPegawai === "PPPK").length || 1, non = pList.filter(p => p.statusPegawai === "Non-ASN").length || 0;
      this._pubChart = new Chart(ctx, { type: "doughnut", data: { labels: ["PNS", "PPPK", "Non-ASN"], datasets: [{ data: [pns, pppk, non], backgroundColor: ["#0d9488", "#f59e0b", "#64748b"], borderWidth: 0 }] }, options: { responsive: true, maintainAspectRatio: false, cutout: "68%", plugins: { legend: { position: "bottom", labels: { color: "#e2e8f0", font: { size: 11 } } } } } });
    }
  },
  renderPhotoCarousel() {
    const track = document.getElementById("landing-photo-track");
    if (!track) return;
    const photos = this.getPhotos();
    const items = photos.length > 1 ? [...photos, ...photos] : photos;
    track.innerHTML = items.map(ph => `<div class="flex-shrink-0 w-72 md:w-80 bg-white rounded-2xl overflow-hidden shadow-md border border-slate-200 group"><div class="h-44 overflow-hidden bg-slate-100"><img src="${ph.url}" onerror="this.src='assets/gedung-kupang.png'" class="w-full h-full object-cover group-hover:scale-105 transition duration-500" /></div><div class="p-3.5 text-xs font-semibold text-slate-700 truncate">${ph.caption || "Dokumentasi Kegiatan Dinkes P2KB"}</div></div>`).join("");
  },
  renderArticleSlider() {
    const box = document.getElementById("landing-article-card"), dots = document.getElementById("landing-article-dots");
    if (!box) return;
    const list = this.getArticles();
    if (!list.length) { box.innerHTML = `<div class="text-slate-400 text-xs">Belum ada tautan artikel.</div>`; return; }
    if (this.articleIdx >= list.length) this.articleIdx = 0;
    const art = list[this.articleIdx];
    box.innerHTML = `<div class="space-y-3"><div class="flex items-center justify-between"><span class="bg-teal-500/20 text-teal-300 border border-teal-400/30 text-[11px] font-bold px-3 py-1 rounded-full">${art.category || "Informasi"}</span><span class="text-xs text-slate-400 font-mono">Artikel ${this.articleIdx + 1}/${list.length} • Berganti otomatis 5 dtk</span></div><h4 class="text-lg md:text-2xl font-extrabold text-white leading-snug">${art.title}</h4><p class="text-xs md:text-sm text-slate-300 leading-relaxed">${art.summary || "Klik tombol di bawah untuk membaca artikel selengkapnya."}</p><div class="pt-2 flex flex-wrap items-center justify-between gap-2"><a href="${art.link}" target="_blank" rel="noopener noreferrer" class="bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs px-5 py-2.5 rounded-xl shadow">Baca Artikel Selengkapnya ↗</a><div class="flex gap-2"><button onclick="PANDAWA_LANDING.stepArticle(-1)" class="bg-white/10 hover:bg-white/20 text-white px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer">‹ Sebelumnya</button><button onclick="PANDAWA_LANDING.stepArticle(1)" class="bg-white/10 hover:bg-white/20 text-white px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer">Berikutnya ›</button></div></div></div>`;
    if (dots) dots.innerHTML = list.map((_, i) => `<button onclick="PANDAWA_LANDING.goArticle(${i})" class="h-2 rounded-full transition-all cursor-pointer ${i === this.articleIdx ? 'w-8 bg-amber-400' : 'w-2 bg-white/30'}"></button>`).join("");
    clearInterval(this.articleTimer);
    if (list.length > 1) this.articleTimer = setInterval(() => { this.articleIdx = (this.articleIdx + 1) % this.getArticles().length; this.renderArticleSlider(); }, 5000);
  },
  stepArticle(dir) { const len = this.getArticles().length; if (len) { this.articleIdx = (this.articleIdx + dir + len) % len; this.renderArticleSlider(); } },
  goArticle(idx) { this.articleIdx = idx; this.renderArticleSlider(); },
  async addPhotoFromAdmin(e) {
    e.preventDefault();
    const fi = document.getElementById("cms-photo-file"), urlInp = document.getElementById("cms-photo-url").value.trim(), caption = document.getElementById("cms-photo-caption").value.trim();
    let finalUrl = urlInp;
    if (fi.files && fi.files[0]) {
      finalUrl = await new Promise(res => { const img = new Image(); img.onload = () => { const c = document.createElement("canvas"), s = Math.min(1, 900 / img.width); c.width = img.width * s; c.height = img.height * s; c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL("image/jpeg", 0.72)); }; img.src = URL.createObjectURL(fi.files[0]); });
    }
    if (!finalUrl) return alert("Pilih file foto atau masukkan link URL gambar!");
    const list = this.getPhotos(); list.unshift({ id: "ph-" + Date.now(), url: finalUrl, caption });
    this.savePhotos(list); this.renderPhotoCarousel(); this.renderAdminCMS(); e.target.reset();
    alert("Foto berhasil ditambahkan ke galeri berulir halaman depan!");
  },
  deletePhoto(id) { this.savePhotos(this.getPhotos().filter(x => x.id !== id)); this.renderPhotoCarousel(); this.renderAdminCMS(); },
  addArticleFromAdmin(e) {
    e.preventDefault();
    const link = document.getElementById("cms-art-link").value.trim(), category = document.getElementById("cms-art-cat").value.trim() || "Berita & Regulasi", summary = document.getElementById("cms-art-sum").value.trim();
    let title = document.getElementById("cms-art-title").value.trim();
    if (!title) { try { title = "Informasi Terkini dari " + new URL(link).hostname; } catch (_) { title = link; } }
    const list = this.getArticles(); list.unshift({ id: "art-" + Date.now(), title, link, category, summary });
    this.saveArticles(list); this.articleIdx = 0; this.renderArticleSlider(); this.renderAdminCMS(); e.target.reset();
    alert("Link artikel berhasil ditambahkan ke slider 5 detik halaman depan!");
  },
  deleteArticle(id) { this.saveArticles(this.getArticles().filter(x => x.id !== id)); this.renderArticleSlider(); this.renderAdminCMS(); },
  renderAdminCMS() {
    const pBox = document.getElementById("cms-photo-list");
    if (pBox) pBox.innerHTML = this.getPhotos().map(p => `<div class="flex items-center justify-between bg-slate-50 p-2 rounded-lg border text-xs"><div class="flex items-center gap-2 truncate"><img src="${p.url}" class="w-10 h-8 object-cover rounded" /><span class="truncate font-semibold">${p.caption || "Foto"}</span></div><button onclick="PANDAWA_LANDING.deletePhoto('${p.id}')" class="text-red-600 font-bold px-2 cursor-pointer">Hapus</button></div>`).join("");
    const aBox = document.getElementById("cms-article-list");
    if (aBox) aBox.innerHTML = this.getArticles().map(a => `<div class="flex items-center justify-between bg-slate-50 p-2 rounded-lg border text-xs"><div class="truncate pr-2"><b class="block truncate">${a.title}</b><span class="text-[10px] text-teal-700">${a.link}</span></div><button onclick="PANDAWA_LANDING.deleteArticle('${a.id}')" class="text-red-600 font-bold px-2 cursor-pointer">Hapus</button></div>`).join("");
  }
};

// Upgrade Grafik Gradien Cerah & Peta Sebaran SDMK Real-Time Kabupaten Kupang
PANDAWA_LANDING.renderPublicStats = function() {
  const pList = JSON.parse(localStorage.getItem("pandawa_pegawai_v1") || "[]");
  const activeData = pList.length ? pList : (window.DEFAULT_PEGAWAI || []);
  const total = activeData.length;
  const dinkesCount = activeData.filter(p => p.kategoriUnit === "Dinkes" || p.kategoriUnit === "Labkesda").length;
  const pkmCount = activeData.filter(p => p.kategoriUnit === "Puskesmas").length;

  if (document.getElementById("pub-stat-total")) document.getElementById("pub-stat-total").innerText = total;
  if (document.getElementById("pub-stat-dinkes")) document.getElementById("pub-stat-dinkes").innerText = dinkesCount;
  if (document.getElementById("pub-stat-pkm")) document.getElementById("pub-stat-pkm").innerText = pkmCount;

  // 1. Render Grafik Modern Cerah Senada PANDAWA
  const ctx = document.getElementById("pub-chart-canvas");
  if (ctx && window.Chart) {
    if (this._pubChart) this._pubChart.destroy();
    const pns = activeData.filter(p => p.statusPegawai === "PNS").length;
    const pppk = activeData.filter(p => p.statusPegawai === "PPPK").length;
    const non = activeData.filter(p => p.statusPegawai === "Non-ASN").length;
    this._pubChart = new Chart(ctx, {
      type: "bar",
      data: {
        labels: ["PNS", "PPPK", "Non-ASN / Kontrak"],
        datasets: [{
          label: "Jumlah Personel",
          data: [pns, pppk, non],
          backgroundColor: ["#14b8a6", "#fbbf24", "#38bdf8"],
          borderRadius: 12,
          borderSkipped: false,
          barThickness: 38
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { backgroundColor: "#042f2e", titleColor: "#fcd34d", bodyColor: "#ffffff", padding: 10, cornerRadius: 10 }
        },
        scales: {
          y: { beginAtZero: true, ticks: { color: "#99f6e4", stepSize: 1, font: { size: 11 } }, grid: { color: "rgba(20,184,166,0.15)" } },
          x: { ticks: { color: "#ffffff", font: { size: 11, weight: "bold" } }, grid: { display: false } }
        }
      }
    });
  }

  // 2. Render Peta Teknologi Sebaran SDMK Real-Time (10 Klaster + 26 Puskesmas)
  const mapGrid = document.getElementById("pub-sdmk-map-grid");
  if (mapGrid && window.PANDAWA_REF) {
    const allUnits = [
      ...window.PANDAWA_REF.unitDinkes.map(u => ({ name: u.replace(/^\d+\.\s*/, ""), full: u, type: "DINKES" })),
      ...window.PANDAWA_REF.unitPuskesmas.map(u => ({ name: u.replace(/^UPTD\s+Puskesmas\s+/i, ""), full: u, type: "PKM" }))
    ];
    mapGrid.innerHTML = allUnits.map(u => {
      const list = activeData.filter(p => p.unitPenempatan === u.full);
      const cnt = list.length;
      const pns = list.filter(p => p.statusPegawai === "PNS").length;
      const pppk = list.filter(p => p.statusPegawai === "PPPK").length;
      const activeStyle = cnt > 0
        ? "bg-teal-500/20 border-teal-400/60 text-white shadow-sm shadow-teal-500/20"
        : "bg-white/5 border-white/10 text-slate-400";
      const dot = cnt > 0
        ? `<span class="w-2 h-2 rounded-full bg-emerald-400 animate-ping inline-block mr-1"></span>`
        : `<span class="w-1.5 h-1.5 rounded-full bg-slate-500 inline-block mr-1"></span>`;
      return `
        <div title="${u.full} | Total: ${cnt} (PNS: ${pns}, PPPK: ${pppk})" class="p-2.5 rounded-xl border ${activeStyle} flex items-center justify-between gap-1.5 hover:border-amber-300 transition cursor-default">
          <div class="truncate text-[11px] font-semibold">${dot}${u.name}</div>
          <span class="px-2 py-0.5 rounded-md text-[11px] font-extrabold ${cnt > 0 ? 'bg-amber-400 text-slate-950' : 'bg-white/10 text-slate-300'}">${cnt}</span>
        </div>`;
    }).join("");
  }
};


// Upgrade Peta Digital Sebaran SDMK ke Luxury Glassmorphism & Filter Interaktif
PANDAWA_LANDING.mapFilter = "ALL";
PANDAWA_LANDING.setMapFilter = function(f) {
  this.mapFilter = f;
  this.renderPublicStats();
};

PANDAWA_LANDING.inspectMapUnit = function(unitFull) {
  const pList = JSON.parse(localStorage.getItem("pandawa_pegawai_v1") || "[]");
  const activeData = pList.length ? pList : (window.DEFAULT_PEGAWAI || []);
  const list = activeData.filter(p => p.unitPenempatan === unitFull);
  const pns = list.filter(p => p.statusPegawai === "PNS").length;
  const pppk = list.filter(p => p.statusPegawai === "PPPK").length;
  const non = list.filter(p => p.statusPegawai === "Non-ASN").length;
  const detailEl = document.getElementById("pub-map-inspector");
  if (detailEl) {
    detailEl.innerHTML = `<span class="text-amber-300 font-extrabold">📍 ${unitFull}:</span> Total <b>${list.length}</b> SDM (<span class="text-teal-300">PNS: ${pns}</span> • <span class="text-amber-200">PPPK: ${pppk}</span> • <span class="text-sky-300">Non-ASN: ${non}</span>)`;
  }
};

const _origPubStatsGlass = PANDAWA_LANDING.renderPublicStats.bind(PANDAWA_LANDING);
PANDAWA_LANDING.renderPublicStats = function() {
  _origPubStatsGlass();
  const pList = JSON.parse(localStorage.getItem("pandawa_pegawai_v1") || "[]");
  const activeData = pList.length ? pList : (window.DEFAULT_PEGAWAI || []);
  const mapGrid = document.getElementById("pub-sdmk-map-grid");
  if (!mapGrid || !window.PANDAWA_REF) return;

  let allUnits = [];
  if (this.mapFilter === "ALL" || this.mapFilter === "DINKES") {
    allUnits = allUnits.concat(window.PANDAWA_REF.unitDinkes.map(u => ({ name: u.replace(/^\d+\.\s*/, ""), full: u, tag: "DINKES" })));
  }
  if (this.mapFilter === "ALL" || this.mapFilter === "PKM") {
    allUnits = allUnits.concat(window.PANDAWA_REF.unitPuskesmas.map(u => ({ name: u.replace(/^UPTD\s+Puskesmas\s+/i, ""), full: u, tag: "PKM" })));
  }

  mapGrid.innerHTML = allUnits.map(u => {
    const list = activeData.filter(p => p.unitPenempatan === u.full);
    const cnt = list.length;
    const glassCard = cnt > 0
      ? "bg-gradient-to-br from-white/20 via-teal-400/15 to-white/5 backdrop-blur-md border-teal-300/60 text-white shadow-lg shadow-teal-950/40"
      : "bg-white/[0.06] backdrop-blur-md border-white/15 text-slate-300 hover:bg-white/15";
    const pulse = cnt > 0
      ? `<span class="relative flex h-2.5 w-2.5 mr-1.5 flex-shrink-0"><span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span><span class="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400"></span></span>`
      : `<span class="h-2 w-2 rounded-full bg-slate-500/70 mr-1.5 flex-shrink-0"></span>`;
    return `
      <button type="button" onclick="PANDAWA_LANDING.inspectMapUnit('${u.full}')" class="text-left p-2.5 rounded-2xl border ${glassCard} flex items-center justify-between gap-2 hover:border-amber-300/80 hover:-translate-y-0.5 transition duration-200 cursor-pointer">
        <div class="flex items-center min-w-0">
          ${pulse}
          <span class="truncate text-[11px] font-bold tracking-tight">${u.name}</span>
        </div>
        <span class="px-2 py-0.5 rounded-lg text-[11px] font-extrabold flex-shrink-0 ${cnt > 0 ? 'bg-gradient-to-r from-amber-300 to-amber-400 text-slate-950 shadow-sm' : 'bg-white/10 text-slate-300'}">${cnt}</span>
      </button>`;
  }).join("");
};

// Perbaikan Galeri Gambar Sambung-Menyambung Tanpa Putus & Grid 3-4 Kartu Artikel Otomatis 5 Detik
PANDAWA_LANDING.renderPhotoCarousel = function() {
  const track = document.getElementById("landing-photo-track");
  if (!track) return;
  const photos = this.getPhotos();
  if (!photos.length) return;

  // Pastikan deretan cukup panjang agar memenuhi layar lebar tanpa ruang kosong
  let base = [...photos];
  while (base.length < 6) base = base.concat(photos);
  const seamlessList = [...base, ...base];

  track.innerHTML = seamlessList.map(ph => `
    <div class="flex-shrink-0 w-72 bg-white rounded-2xl overflow-hidden shadow-md border border-slate-200 group">
      <div class="h-44 overflow-hidden bg-slate-100 relative">
        <img src="${ph.url}" onerror="this.src='assets/gedung-kupang.png'" class="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
        <span class="absolute bottom-2 left-2 bg-teal-950/80 backdrop-blur-sm text-amber-300 text-[10px] font-bold px-2.5 py-0.5 rounded-full">Dokumentasi Dinkes P2KB</span>
      </div>
      <div class="p-3.5 text-xs font-bold text-slate-800 truncate">${ph.caption || "Dokumentasi Dinkes P2KB Kab. Kupang"}</div>
    </div>`).join("");
};

PANDAWA_LANDING.renderArticleSlider = function() {
  const box = document.getElementById("landing-article-card");
  const dots = document.getElementById("landing-article-dots");
  if (!box) return;
  const list = this.getArticles();
  if (!list.length) {
    box.innerHTML = `<div class="text-slate-400 text-xs text-center py-6">Belum ada tautan artikel terdaftar.</div>`;
    return;
  }

  // Ambil 3 sampai 4 kartu sekaligus (bergeser melingkar per 5 detik)
  const visibleCount = Math.min(4, Math.max(3, list.length));
  const cards = [];
  for (let i = 0; i < visibleCount; i++) {
    cards.push(list[(this.articleIdx + i) % list.length]);
  }

  box.className = "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4";
  box.innerHTML = cards.map((art, idx) => {
    let domain = "kemkes.go.id";
    try { domain = new URL(art.link).hostname.replace(/^www\./, ""); } catch (_) {}
    const coverImg = idx % 2 === 0 ? "assets/gedung-kupang.png" : "assets/logo-pandawa.png";
    return `
      <article class="bg-white/10 backdrop-blur-lg border border-white/20 rounded-2xl overflow-hidden flex flex-col justify-between hover:border-amber-300 hover:-translate-y-1 transition duration-300 shadow-lg">
        <div>
          <div class="h-32 bg-teal-900/70 relative overflow-hidden">
            <img src="${coverImg}" class="w-full h-full object-cover opacity-80" />
            <span class="absolute top-2.5 left-2.5 bg-amber-400 text-slate-950 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full">${art.category || "Info Terkini"}</span>
          </div>
          <div class="p-4 space-y-2">
            <p class="text-[10px] font-mono text-teal-300 truncate">🌐 ${domain}</p>
            <h4 class="font-extrabold text-sm text-white line-clamp-2 leading-snug">${art.title}</h4>
            <p class="text-xs text-slate-300 line-clamp-3 leading-relaxed">${art.summary || "Pratinjau otomatis informasi dan regulasi kepegawaian kesehatan Kabupaten Kupang."}</p>
          </div>
        </div>
        <div class="px-4 pb-4 pt-2 border-t border-white/10 flex items-center justify-between">
          <a href="${art.link}" target="_blank" rel="noopener noreferrer" class="text-xs font-extrabold text-amber-300 hover:text-amber-200">Baca Selengkapnya ↗</a>
          <span class="text-[10px] text-slate-400">#${((this.articleIdx + idx) % list.length) + 1}</span>
        </div>
      </article>`;
  }).join("");

  if (dots) {
    dots.innerHTML = `
      <div class="flex items-center gap-3">
        <button onclick="PANDAWA_LANDING.stepArticle(-1)" class="bg-white/10 hover:bg-white/20 text-white px-3 py-1 rounded-lg text-xs font-bold cursor-pointer">‹ Geser</button>
        <div class="flex gap-1.5">${list.map((_, i) => `<button onclick="PANDAWA_LANDING.goArticle(${i})" class="h-2 rounded-full transition-all cursor-pointer ${i === this.articleIdx ? 'w-7 bg-amber-400' : 'w-2 bg-white/30'}"></button>`).join("")}</div>
        <button onclick="PANDAWA_LANDING.stepArticle(1)" class="bg-white/10 hover:bg-white/20 text-white px-3 py-1 rounded-lg text-xs font-bold cursor-pointer">Geser ›</button>
      </div>`;
  }

  clearInterval(this.articleTimer);
  this.articleTimer = setInterval(() => {
    this.articleIdx = (this.articleIdx + 1) % this.getArticles().length;
    this.renderArticleSlider();
  }, 5000);
};

const _origGetArt = PANDAWA_LANDING.getArticles.bind(PANDAWA_LANDING);
PANDAWA_LANDING.getArticles = function() {
  const raw = localStorage.getItem("pandawa_landing_articles_v1");
  if (raw) return JSON.parse(raw);
  return [
    { id: "art-1", title: "Pedoman Perencanaan Kebutuhan SDMK & Peta Jabatan 2026", link: "https://kemkes.go.id", category: "Kebijakan SDMK", summary: "Acuan penyusunan analisis beban kerja (ABK) dan usulan formasi tenaga kesehatan Dinkes & Puskesmas." },
    { id: "art-2", title: "Mekanisme Kenaikan Gaji Berkala (KGB) ASN & PPPK Pemkab Kupang", link: "https://bkn.go.id", category: "Kepegawaian", summary: "Tata cara verifikasi TMT berkala dan sinkronisasi data antara Sub Bag. UP dan Sub Bag. Keuangan." },
    { id: "art-3", title: "Pemutakhiran Data SISDMK & STR Seumur Hidup Tenaga Kesehatan", link: "https://kemkes.go.id", category: "Nakes & STR", summary: "Panduan pembaruan Surat Tanda Registrasi (STR) dan Surat Izin Praktik (SIP) bagi seluruh Nakes Puskesmas." },
    { id: "art-4", title: "Standar Penugasan Khusus & Redistribusi Tenaga Kesehatan (SPPT)", link: "https://kupangkab.go.id", category: "Pemerataan SDM", summary: "Kebijakan pemerataan tenaga medis dan paramedis pada 26 wilayah kerja UPTD Puskesmas Kabupaten Kupang." }
  ];
};

// Ubah Grafik Komposisi SDMK menjadi Grafik Lingkaran Modern (Doughnut Ring)
const _origRenderPie = PANDAWA_LANDING.renderPublicStats.bind(PANDAWA_LANDING);
PANDAWA_LANDING.renderPublicStats = function() {
  _origRenderPie();
  const ctx = document.getElementById("pub-chart-canvas");
  if (!ctx || !window.Chart) return;
  if (this._pubChart) this._pubChart.destroy();

  const pList = JSON.parse(localStorage.getItem("pandawa_pegawai_v1") || "[]");
  const activeData = pList.length ? pList : (window.DEFAULT_PEGAWAI || []);
  const pns = activeData.filter(p => p.statusPegawai === "PNS").length;
  const pppk = activeData.filter(p => p.statusPegawai === "PPPK").length;
  const non = activeData.filter(p => p.statusPegawai === "Non-ASN").length;

  this._pubChart = new Chart(ctx, {
    type: "doughnut",
    data: {
      labels: [`PNS (${pns})`, `PPPK (${pppk})`, `Non-ASN (${non})`],
      datasets: [{
        data: [pns, pppk, non],
        backgroundColor: ["#14b8a6", "#fbbf24", "#38bdf8"],
        borderColor: "#0f172a",
        borderWidth: 4,
        hoverOffset: 10,
        borderRadius: 8
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "66%",
      plugins: {
        legend: {
          position: "bottom",
          labels: { color: "#f8fafc", padding: 14, usePointStyle: true, pointStyle: "circle", font: { size: 11, weight: "bold" } }
        },
        tooltip: {
          backgroundColor: "#042f2e",
          titleColor: "#fcd34d",
          bodyColor: "#ffffff",
          padding: 10,
          cornerRadius: 10
        }
      }
    }
  });
};

// Upgrade Grafik Lingkaran ke Efek Luxury Glassmorphism (Translucent Glass Ring + Angka Tengah)
PANDAWA_LANDING.renderPublicStats = function() {
  const pList = JSON.parse(localStorage.getItem("pandawa_pegawai_v1") || "[]");
  const activeData = pList.length ? pList : (window.DEFAULT_PEGAWAI || []);
  const total = activeData.length;
  const dinkesCount = activeData.filter(p => p.kategoriUnit === "Dinkes" || p.kategoriUnit === "Labkesda").length;
  const pkmCount = activeData.filter(p => p.kategoriUnit === "Puskesmas").length;

  if (document.getElementById("pub-stat-total")) document.getElementById("pub-stat-total").innerText = total;
  if (document.getElementById("pub-stat-dinkes")) document.getElementById("pub-stat-dinkes").innerText = dinkesCount;
  if (document.getElementById("pub-stat-pkm")) document.getElementById("pub-stat-pkm").innerText = pkmCount;

  // 1. Render Grafik Lingkaran Efek Glass Mewah
  const ctx = document.getElementById("pub-chart-canvas");
  if (ctx && window.Chart) {
    if (this._pubChart) this._pubChart.destroy();
    const pns = activeData.filter(p => p.statusPegawai === "PNS").length;
    const pppk = activeData.filter(p => p.statusPegawai === "PPPK").length;
    const non = activeData.filter(p => p.statusPegawai === "Non-ASN").length;

    const glassCenterPlugin = {
      id: "glassCenterText",
      afterDraw(chart) {
        const { ctx: c, chartArea: { left, right, top, bottom } } = chart;
        const cx = (left + right) / 2, cy = (top + bottom) / 2;
        c.save();
        c.beginPath();
        c.arc(cx, cy, 48, 0, Math.PI * 2);
        c.fillStyle = "rgba(255, 255, 255, 0.08)";
        c.fill();
        c.lineWidth = 1;
        c.strokeStyle = "rgba(255, 255, 255, 0.25)";
        c.stroke();

        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillStyle = "#fcd34d";
        c.font = "800 22px Inter, sans-serif";
        c.fillText(String(total), cx, cy - 6);
        c.fillStyle = "#ccfbf1";
        c.font = "700 9px Inter, sans-serif";
        c.fillText("TOTAL SDMK", cx, cy + 12);
        c.restore();
      }
    };

    this._pubChart = new Chart(ctx, {
      type: "doughnut",
      data: {
        labels: [`PNS (${pns})`, `PPPK (${pppk})`, `Non-ASN (${non})`],
        datasets: [{
          data: [pns, pppk, non],
          backgroundColor: [
            "rgba(20, 184, 166, 0.78)",
            "rgba(251, 191, 36, 0.85)",
            "rgba(56, 189, 248, 0.78)"
          ],
          borderColor: "rgba(255, 255, 255, 0.55)",
          borderWidth: 2,
          hoverOffset: 10,
          borderRadius: 10,
          spacing: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "68%",
        plugins: {
          legend: {
            position: "bottom",
            labels: { color: "#ffffff", padding: 14, usePointStyle: true, pointStyle: "circle", font: { size: 11, weight: "bold" } }
          },
          tooltip: {
            backgroundColor: "rgba(4, 47, 46, 0.9)",
            borderColor: "rgba(255,255,255,0.25)",
            borderWidth: 1,
            titleColor: "#fcd34d",
            bodyColor: "#ffffff",
            padding: 10,
            cornerRadius: 12
          }
        }
      },
      plugins: [glassCenterPlugin]
    });
  }

  // 2. Render Peta Kaca SDMK
  const mapGrid = document.getElementById("pub-sdmk-map-grid");
  if (!mapGrid || !window.PANDAWA_REF) return;
  let allUnits = [];
  if (this.mapFilter === "ALL" || this.mapFilter === "DINKES") {
    allUnits = allUnits.concat(window.PANDAWA_REF.unitDinkes.map(u => ({ name: u.replace(/^\d+\.\s*/, ""), full: u })));
  }
  if (this.mapFilter === "ALL" || this.mapFilter === "PKM") {
    allUnits = allUnits.concat(window.PANDAWA_REF.unitPuskesmas.map(u => ({ name: u.replace(/^UPTD\s+Puskesmas\s+/i, ""), full: u })));
  }
  mapGrid.innerHTML = allUnits.map(u => {
    const cnt = activeData.filter(p => p.unitPenempatan === u.full).length;
    const glassCard = cnt > 0
      ? "bg-gradient-to-br from-white/20 via-teal-400/15 to-white/5 backdrop-blur-md border-teal-300/60 text-white shadow-lg shadow-teal-950/40"
      : "bg-white/[0.06] backdrop-blur-md border-white/15 text-slate-300 hover:bg-white/15";
    const pulse = cnt > 0
      ? `<span class="relative flex h-2.5 w-2.5 mr-1.5 flex-shrink-0"><span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span><span class="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400"></span></span>`
      : `<span class="h-2 w-2 rounded-full bg-slate-500/70 mr-1.5 flex-shrink-0"></span>`;
    return `<button type="button" onclick="PANDAWA_LANDING.inspectMapUnit('${u.full}')" class="text-left p-2.5 rounded-2xl border ${glassCard} flex items-center justify-between gap-2 hover:border-amber-300/80 hover:-translate-y-0.5 transition duration-200 cursor-pointer"><div class="flex items-center min-w-0">${pulse}<span class="truncate text-[11px] font-bold tracking-tight">${u.name}</span></div><span class="px-2 py-0.5 rounded-lg text-[11px] font-extrabold flex-shrink-0 ${cnt > 0 ? 'bg-gradient-to-r from-amber-300 to-amber-400 text-slate-950 shadow-sm' : 'bg-white/10 text-slate-300'}">${cnt}</span></button>`;
  }).join("");
};

// Tambah efek pantulan kaca (Glossy Specular Sheen) di dalam Grafik Lingkaran
const _origGlassPie = PANDAWA_LANDING.renderPublicStats.bind(PANDAWA_LANDING);
PANDAWA_LANDING.renderPublicStats = function() {
  _origGlassPie();
  if (this._pubChart) {
    this._pubChart.data.datasets[0].backgroundColor = [
      "rgba(20, 184, 166, 0.58)",
      "rgba(251, 191, 36, 0.68)",
      "rgba(56, 189, 248, 0.58)"
    ];
    this._pubChart.data.datasets[0].borderColor = "rgba(255, 255, 255, 0.75)";
    this._pubChart.data.datasets[0].borderWidth = 2.5;
    this._pubChart.update();
  }
};

// Upgrade Grafik ke 3D Glowing Crystal Ring dengan Gradasi Canvas & Kapsul Persentase
PANDAWA_LANDING.renderPublicStats = function() {
  const pList = JSON.parse(localStorage.getItem("pandawa_pegawai_v1") || "[]");
  const activeData = pList.length ? pList : (window.DEFAULT_PEGAWAI || []);
  const total = activeData.length;
  const dinkesCount = activeData.filter(p => p.kategoriUnit === "Dinkes" || p.kategoriUnit === "Labkesda").length;
  const pkmCount = activeData.filter(p => p.kategoriUnit === "Puskesmas").length;

  if (document.getElementById("pub-stat-total")) document.getElementById("pub-stat-total").innerText = total;
  if (document.getElementById("pub-stat-dinkes")) document.getElementById("pub-stat-dinkes").innerText = dinkesCount;
  if (document.getElementById("pub-stat-pkm")) document.getElementById("pub-stat-pkm").innerText = pkmCount;

  const canvas = document.getElementById("pub-chart-canvas");
  if (canvas && window.Chart) {
    if (this._pubChart) this._pubChart.destroy();
    const ctx2d = canvas.getContext("2d");
    const pns = activeData.filter(p => p.statusPegawai === "PNS").length;
    const pppk = activeData.filter(p => p.statusPegawai === "PPPK").length;
    const non = activeData.filter(p => p.statusPegawai === "Non-ASN").length;

    // Buat gradasi 3D bercahaya untuk tiap segmen
    const gPns = ctx2d.createLinearGradient(0, 0, 220, 220);
    gPns.addColorStop(0, "rgba(45, 212, 191, 0.95)");
    gPns.addColorStop(1, "rgba(13, 148, 136, 0.72)");

    const gPppk = ctx2d.createLinearGradient(0, 0, 220, 220);
    gPppk.addColorStop(0, "rgba(253, 224, 71, 0.95)");
    gPppk.addColorStop(1, "rgba(245, 158, 11, 0.75)");

    const gNon = ctx2d.createLinearGradient(0, 0, 220, 220);
    gNon.addColorStop(0, "rgba(125, 211, 252, 0.95)");
    gNon.addColorStop(1, "rgba(14, 165, 233, 0.72)");

    const crystalCenterPlugin = {
      id: "crystalCenterPlugin",
      afterDraw(chart) {
        const { ctx: c, chartArea: { left, right, top, bottom } } = chart;
        const cx = (left + right) / 2, cy = (top + bottom) / 2;
        c.save();
        // Lingkaran kaca dalam bercahaya
        const radGrad = c.createRadialGradient(cx - 12, cy - 12, 5, cx, cy, 54);
        radGrad.addColorStop(0, "rgba(255, 255, 255, 0.24)");
        radGrad.addColorStop(1, "rgba(20, 184, 166, 0.08)");
        c.beginPath();
        c.arc(cx, cy, 52, 0, Math.PI * 2);
        c.fillStyle = radGrad;
        c.fill();
        c.lineWidth = 1.5;
        c.strokeStyle = "rgba(255, 255, 255, 0.45)";
        c.stroke();

        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillStyle = "#fde047";
        c.font = "900 25px 'Plus Jakarta Sans', Inter, sans-serif";
        c.fillText(String(total), cx, cy - 7);
        c.fillStyle = "#ccfbf1";
        c.font = "700 9px 'Plus Jakarta Sans', Inter, sans-serif";
        c.fillText("TOTAL SDMK", cx, cy + 13);
        c.restore();
      }
    };

    this._pubChart = new Chart(ctx2d, {
      type: "doughnut",
      data: {
        labels: ["PNS", "PPPK", "Non-ASN"],
        datasets: [{
          data: [pns, pppk, non],
          backgroundColor: [gPns, gPppk, gNon],
          borderColor: "rgba(255, 255, 255, 0.85)",
          borderWidth: 2,
          hoverOffset: 12,
          borderRadius: 12,
          spacing: 5
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "66%",
        animation: { animateRotate: true, animateScale: true, duration: 1100 },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: "rgba(4, 47, 46, 0.94)",
            borderColor: "rgba(253, 224, 71, 0.5)",
            borderWidth: 1,
            titleColor: "#fde047",
            bodyColor: "#ffffff",
            padding: 11,
            cornerRadius: 12
          }
        }
      },
      plugins: [crystalCenterPlugin]
    });

    // Tampilkan 3 kapsul kaca persentase di bawah grafik
    let pillBox = document.getElementById("pub-chart-pills");
    if (!pillBox) {
      pillBox = document.createElement("div");
      pillBox.id = "pub-chart-pills";
      pillBox.className = "grid grid-cols-3 gap-2 pt-3";
      canvas.parentElement.insertAdjacentElement("afterend", pillBox);
    }
    const pct = n => total > 0 ? Math.round((n / total) * 100) : 0;
    pillBox.innerHTML = `
      <div class="bg-white/10 backdrop-blur-md border border-teal-300/40 rounded-xl p-2 text-center">
        <span class="inline-block w-2 h-2 rounded-full bg-teal-400 mr-1"></span><span class="text-[10px] font-bold text-teal-100">PNS</span>
        <p class="text-sm font-extrabold text-white mt-0.5">${pns} <span class="text-[10px] text-teal-300">(${pct(pns)}%)</span></p>
      </div>
      <div class="bg-white/10 backdrop-blur-md border border-amber-300/40 rounded-xl p-2 text-center">
        <span class="inline-block w-2 h-2 rounded-full bg-amber-300 mr-1"></span><span class="text-[10px] font-bold text-amber-100">PPPK</span>
        <p class="text-sm font-extrabold text-white mt-0.5">${pppk} <span class="text-[10px] text-amber-300">(${pct(pppk)}%)</span></p>
      </div>
      <div class="bg-white/10 backdrop-blur-md border border-sky-300/40 rounded-xl p-2 text-center">
        <span class="inline-block w-2 h-2 rounded-full bg-sky-400 mr-1"></span><span class="text-[10px] font-bold text-sky-100">Non-ASN</span>
        <p class="text-sm font-extrabold text-white mt-0.5">${non} <span class="text-[10px] text-sky-300">(${pct(non)}%)</span></p>
      </div>`;
  }

  // Render Peta Kaca SDMK
  const mapGrid = document.getElementById("pub-sdmk-map-grid");
  if (!mapGrid || !window.PANDAWA_REF) return;
  let allUnits = [];
  if (this.mapFilter === "ALL" || this.mapFilter === "DINKES") {
    allUnits = allUnits.concat(window.PANDAWA_REF.unitDinkes.map(u => ({ name: u.replace(/^\d+\.\s*/, ""), full: u })));
  }
  if (this.mapFilter === "ALL" || this.mapFilter === "PKM") {
    allUnits = allUnits.concat(window.PANDAWA_REF.unitPuskesmas.map(u => ({ name: u.replace(/^UPTD\s+Puskesmas\s+/i, ""), full: u })));
  }
  mapGrid.innerHTML = allUnits.map(u => {
    const cnt = activeData.filter(p => p.unitPenempatan === u.full).length;
    const glassCard = cnt > 0
      ? "bg-gradient-to-br from-white/20 via-teal-400/15 to-white/5 backdrop-blur-md border-teal-300/60 text-white shadow-lg shadow-teal-950/40"
      : "bg-white/[0.06] backdrop-blur-md border-white/15 text-slate-300 hover:bg-white/15";
    const pulse = cnt > 0
      ? `<span class="relative flex h-2.5 w-2.5 mr-1.5 flex-shrink-0"><span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span><span class="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400"></span></span>`
      : `<span class="h-2 w-2 rounded-full bg-slate-500/70 mr-1.5 flex-shrink-0"></span>`;
    return `<button type="button" onclick="PANDAWA_LANDING.inspectMapUnit('${u.full}')" class="text-left p-2.5 rounded-2xl border ${glassCard} flex items-center justify-between gap-2 hover:border-amber-300/80 hover:-translate-y-0.5 transition duration-200 cursor-pointer"><div class="flex items-center min-w-0">${pulse}<span class="truncate text-[11px] font-bold tracking-tight">${u.name}</span></div><span class="px-2 py-0.5 rounded-lg text-[11px] font-extrabold flex-shrink-0 ${cnt > 0 ? 'bg-gradient-to-r from-amber-300 to-amber-400 text-slate-950 shadow-sm' : 'bg-white/10 text-slate-300'}">${cnt}</span></button>`;
  }).join("");
};

// Selaraskan Halaman Depan: Dinas Kesehatan (9 Klaster) vs Non-Dinas Kesehatan (Labkesda + 26 Puskesmas)
const _origPubSplitFix = PANDAWA_LANDING.renderPublicStats.bind(PANDAWA_LANDING);
PANDAWA_LANDING.renderPublicStats = function() {
  _origPubSplitFix();
  const pList = JSON.parse(localStorage.getItem("pandawa_pegawai_v1") || "[]");
  const activeData = pList.length ? pList : (window.DEFAULT_PEGAWAI || []);
  const isDinkes = p => {
    const u = (p.unitPenempatan || "").toLowerCase();
    return !u.includes("labkesda") && !u.includes("laboratorium") && !u.includes("puskesmas") && p.kategoriUnit === "Dinkes";
  };
  if (document.getElementById("pub-stat-dinkes")) document.getElementById("pub-stat-dinkes").innerText = activeData.filter(isDinkes).length;
  if (document.getElementById("pub-stat-pkm")) document.getElementById("pub-stat-pkm").innerText = activeData.filter(p => !isDinkes(p)).length;
};
