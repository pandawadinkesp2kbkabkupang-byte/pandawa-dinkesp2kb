window.PANDAWA_APP = {
  state: { pegawai: [], standarABK: [], cutoffDate: "2026-12-31", editingId: null },
  init() {
    const p = localStorage.getItem("pandawa_pegawai_v1"), a = localStorage.getItem("pandawa_abk_v1");
    this.state.pegawai = p ? JSON.parse(p) : [...window.DEFAULT_PEGAWAI];
    this.state.standarABK = a ? JSON.parse(a) : [...window.PANDAWA_REF.standarABK];
    const opt = `<optgroup label="10 Klaster Dinkes & Labkesda">${window.PANDAWA_REF.unitDinkes.map(u=>`<option value="${u}">${u}</option>`).join("")}</optgroup><optgroup label="UPTD Puskesmas Kab. Kupang">${window.PANDAWA_REF.unitPuskesmas.map(u=>`<option value="${u}">${u}</option>`).join("")}</optgroup>`;
    document.getElementById("filter-unit").innerHTML = `<option value="ALL">Semua Unit Kerja</option>` + opt;
    document.getElementById("inp-unit").innerHTML = opt;
    document.getElementById("abk-inp-unit").innerHTML = opt;
    this.renderAll();
  },
  saveStorage() {
    localStorage.setItem("pandawa_pegawai_v1", JSON.stringify(this.state.pegawai));
    localStorage.setItem("pandawa_abk_v1", JSON.stringify(this.state.standarABK));
  },
  addYears(dStr, y) { if (!dStr) return ""; const d = new Date(dStr); if (isNaN(d)) return ""; d.setFullYear(d.getFullYear() + y); return d.toISOString().split("T")[0]; },
  diffDays(tStr, bStr) { const t = new Date(tStr), b = new Date(bStr); return (isNaN(t) || isNaN(b)) ? 9999 : Math.ceil((t - b) / 86400000); },
  isTubelAktif(p, c) { return p.tubelMulai && p.tubelSelesai && c >= p.tubelMulai && c <= p.tubelSelesai; },
  formatRp(n) { return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n || 0); },
  renderAll() {
    this.state.cutoffDate = document.getElementById("cutoff-date").value;
    const c = this.state.cutoffDate; let kgb = 0, kontrak = 0, tubel = 0;
    const rb = document.getElementById("radar-table-body"); rb.innerHTML = "";
    this.state.pegawai.forEach(p => {
      if (this.isTubelAktif(p, c)) tubel++;
      if ((p.statusPegawai === "PNS" || p.statusPegawai === "PPPK") && p.tmtKgbTerakhir && p.statusKgb !== "Ditunda") {
        const next = this.addYears(p.tmtKgbTerakhir, 2), sisa = this.diffDays(next, c);
        if (sisa <= 90) { kgb++; rb.innerHTML += `<tr><td class="px-4 py-3 font-bold">${p.nama}<div class="text-xs text-slate-500">${p.nip} (${p.statusPegawai})</div></td><td class="px-4 py-3">${p.unitPenempatan}</td><td class="px-4 py-3 text-red-600 font-bold">${next}</td><td class="px-4 py-3"><span class="bg-red-100 text-red-800 px-2 py-1 rounded-full font-bold">KGB (${sisa} hr)</span></td><td class="px-4 py-3"><button onclick="PANDAWA_APP.openEditPegawai('${p.id}')" class="bg-teal-700 text-white px-3 py-1 rounded font-bold">Update</button></td></tr>`; }
      }
      if (p.statusPegawai === "PPPK" && p.kontrakBerakhir && this.diffDays(p.kontrakBerakhir, c) <= 180) {
        kontrak++; rb.innerHTML += `<tr><td class="px-4 py-3 font-bold">${p.nama}<div class="text-xs text-slate-500">PPPK</div></td><td class="px-4 py-3">${p.unitPenempatan}</td><td class="px-4 py-3 text-amber-700 font-bold">${p.kontrakBerakhir}</td><td class="px-4 py-3"><span class="bg-amber-100 text-amber-800 px-2 py-1 rounded-full font-bold">Habis Kontrak</span></td><td class="px-4 py-3"><button onclick="PANDAWA_APP.openEditPegawai('${p.id}')" class="bg-amber-600 text-white px-3 py-1 rounded font-bold">Perbarui</button></td></tr>`;
      }
    });
    if (!rb.innerHTML) rb.innerHTML = `<tr><td colspan="5" class="p-4 text-center text-slate-500">Tidak ada jadwal jatuh tempo dalam 90 hari.</td></tr>`;
    document.getElementById("stat-total").innerText = this.state.pegawai.length;
    document.getElementById("stat-kgb").innerText = kgb;
    document.getElementById("stat-kontrak").innerText = `${kontrak} / ${tubel} Tubel`;
    document.getElementById("stat-abk").innerText = this.renderPetaJabatan();
    this.renderPegawaiTable(); this.renderKeuanganTable();
  },
  renderPegawaiTable() {
    const u = document.getElementById("filter-unit").value, q = document.getElementById("search-pegawai").value.toLowerCase(), tb = document.getElementById("pegawai-table-body"); tb.innerHTML = "";
    this.state.pegawai.forEach(p => {
      if ((u !== "ALL" && p.unitPenempatan !== u) || (!p.nama.toLowerCase().includes(q) && !p.nip.includes(q))) return;
      const tag = (p.spptTanggal ? `<span class="bg-blue-100 text-blue-800 px-1.5 py-0.5 rounded text-[10px] font-bold">SPPT: ${p.spptAsalPuskesmas}</span> ` : "") + (this.isTubelAktif(p, this.state.cutoffDate) ? `<span class="bg-purple-100 text-purple-800 px-1.5 py-0.5 rounded text-[10px] font-bold">Tubel</span>` : "");
      tb.innerHTML += `<tr><td class="px-4 py-3"><b>${p.nama}</b><div class="text-slate-500">${p.nip} (${p.statusPegawai})</div>${tag}</td><td class="px-4 py-3">${p.unitPenempatan}<div class="text-slate-500">${p.tempatBertugas||""}</div></td><td class="px-4 py-3">${p.jabatan}<div class="text-slate-500">${p.pendidikan} ${p.jurusan}</div></td><td class="px-4 py-3"><b>${p.golRuang}</b> • TMT: ${p.tmtKgbTerakhir||"-"}</td><td class="px-4 py-3"><button onclick="PANDAWA_APP.previewSavedFile('${p.id}')" class="bg-teal-50 text-teal-800 border px-2 py-1 rounded">📎 ${p.fileName||"SK"}</button></td><td class="px-4 py-3 space-x-2"><button onclick="PANDAWA_APP.openEditPegawai('${p.id}')" class="text-teal-700 font-bold">Edit</button><button onclick="PANDAWA_APP.deletePegawai('${p.id}')" class="text-red-600 font-bold">Hapus</button></td></tr>`;
    });
  },
  renderKeuanganTable() {
    const tb = document.getElementById("keuangan-table-body"); tb.innerHTML = "";
    this.state.pegawai.filter(p => p.statusPegawai !== "Non-ASN").forEach(p => {
      const st = p.statusKgb === "Ditunda" ? `<span class="bg-amber-100 text-amber-800 px-2 py-1 rounded-full font-bold">Ditunda</span>` : `<span class="bg-emerald-100 text-emerald-800 px-2 py-1 rounded-full font-bold">Siap Bayar</span>`;
      tb.innerHTML += `<tr><td class="px-4 py-3">${p.tglUpdate}</td><td class="px-4 py-3"><b>${p.nama}</b><div class="text-slate-500">${p.nip}</div></td><td class="px-4 py-3">${p.unitPenempatan}</td><td class="px-4 py-3">Gol ${p.golRuang} • ${p.noSkTerakhir}</td><td class="px-4 py-3 font-bold text-teal-800">${p.tmtKgbTerakhir||"-"}</td><td class="px-4 py-3"><span class="line-through text-slate-400">${this.formatRp(p.gajiLama)}</span><br/><b>${this.formatRp(p.gajiBaru)}</b></td><td class="px-4 py-3">${st}</td></tr>`;
    });
  },
  renderPetaJabatan() {
    const tb = document.getElementById("abk-table-body"); tb.innerHTML = ""; let kurang = 0;
    this.state.standarABK.forEach(item => {
      const eks = this.state.pegawai.filter(p => p.unitPenempatan === item.unit && p.jabatan.toLowerCase() === item.jabatan.toLowerCase() && !this.isTubelAktif(p, this.state.cutoffDate)).length;
      const sel = eks - item.kebutuhanABK; if (sel < 0) kurang += sel;
      const badge = sel < 0 ? `<span class="bg-red-100 text-red-800 px-2 py-1 rounded-full font-bold">${sel} (Kurang)</span>` : sel > 0 ? `<span class="bg-amber-100 text-amber-800 px-2 py-1 rounded-full font-bold">+${sel} (Lebih)</span>` : `<span class="bg-teal-100 text-teal-800 px-2 py-1 rounded-full font-bold">0 (Ideal)</span>`;
      const tl = sel < 0 ? `Rekom Kemenkes: ${item.rekomKemenkes} | Usul Baru: ${Math.max(0, Math.abs(sel) - item.rekomKemenkes)}` : sel > 0 ? "Kandidat SPPT Keluar" : "Terpenuhi";
      tb.innerHTML += `<tr><td class="px-4 py-3 font-semibold">${item.unit}</td><td class="px-4 py-3">${item.jabatan}</td><td class="px-4 py-3 text-center font-bold">${eks}</td><td class="px-4 py-3 text-center font-bold">${item.kebutuhanABK}</td><td class="px-4 py-3 text-center">${badge}</td><td class="px-4 py-3 font-semibold">${tl}</td></tr>`;
    });
    return kurang;
  },
  addStandarABK(e) {
    e.preventDefault();
    const unit = document.getElementById("abk-inp-unit").value, jabatan = document.getElementById("abk-inp-jabatan").value.trim(), kebutuhanABK = +document.getElementById("abk-inp-kebutuhan").value || 0, rekomKemenkes = +document.getElementById("abk-inp-rekom").value || 0;
    const idx = this.state.standarABK.findIndex(x => x.unit === unit && x.jabatan.toLowerCase() === jabatan.toLowerCase());
    if (idx >= 0) Object.assign(this.state.standarABK[idx], { kebutuhanABK, rekomKemenkes });
    else this.state.standarABK.push({ id: "abk-" + Date.now(), unit, jabatan, kebutuhanABK, rekomKemenkes });
    this.saveStorage(); this.renderAll(); e.target.reset();
  },
  openNewPegawai() { this.state.editingId = null; document.getElementById("form-pegawai").reset(); document.getElementById("pegawai-modal").classList.replace("hidden", "flex"); },
  openEditPegawai(id) {
    const p = this.state.pegawai.find(x => x.id === id); if (!p) return; this.state.editingId = id;
    const map = { "inp-nama": p.nama, "inp-tgl-lahir": p.tglLahir, "inp-jk": p.jenisKelamin, "inp-nip": p.nip, "inp-nik": p.nik, "inp-status-peg": p.statusPegawai, "inp-pangkat": p.pangkat, "inp-gol": p.golRuang, "inp-jabatan": p.jabatan, "inp-pendidikan": p.pendidikan, "inp-jurusan": p.jurusan, "inp-tmt-awal": p.tmtCpnsPppk, "inp-tmt-kgb": p.tmtKgbTerakhir, "inp-status-kgb": p.statusKgb, "inp-gaji-lama": p.gajiLama, "inp-gaji-baru": p.gajiBaru, "inp-nosk": p.noSkTerakhir, "inp-kontrak": p.kontrakBerakhir, "inp-tubel-mulai": p.tubelMulai, "inp-tubel-selesai": p.tubelSelesai, "inp-sppt-tgl": p.spptTanggal, "inp-sppt-asal": p.spptAsalPuskesmas, "inp-kategori": p.kategoriUnit, "inp-unit": p.unitPenempatan, "inp-tempat": p.tempatBertugas, "inp-ket": p.keterangan };
    Object.keys(map).forEach(k => { if (document.getElementById(k)) document.getElementById(k).value = map[k] || ""; });
    document.getElementById("pegawai-modal").classList.replace("hidden", "flex");
  },
  closePegawaiModal() { document.getElementById("pegawai-modal").classList.replace("flex", "hidden"); },
  async processUploadedFile(file) {
    if (!file) return null;
    if (file.type === "application/pdf") return new Promise(r => { const rd = new FileReader(); rd.onload = () => r({ name: file.name, dataUrl: rd.result }); rd.readAsDataURL(file); });
    if (file.type.startsWith("image/")) return new Promise(r => { const img = new Image(); img.onload = () => { const c = document.createElement("canvas"), s = Math.min(1, 900 / img.width); c.width = img.width * s; c.height = img.height * s; c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); r({ name: file.name, dataUrl: c.toDataURL("image/jpeg", 0.7) }); }; img.src = URL.createObjectURL(file); });
    return { name: file.name, dataUrl: "" };
  },
  async savePegawai(e) {
    e.preventDefault();
    const fi = document.getElementById("inp-file"), pf = fi.files.length ? await this.processUploadedFile(fi.files[0]) : null;
    const ex = this.state.editingId ? this.state.pegawai.find(x => x.id === this.state.editingId) : null;
    const g = id => document.getElementById(id).value;
    const data = { id: this.state.editingId || "PGW-" + Date.now(), nama: g("inp-nama"), tglLahir: g("inp-tgl-lahir"), jenisKelamin: g("inp-jk"), nip: g("inp-nip"), nik: g("inp-nik"), statusPegawai: g("inp-status-peg"), pangkat: g("inp-pangkat"), golRuang: g("inp-gol"), jabatan: g("inp-jabatan"), pendidikan: g("inp-pendidikan"), jurusan: g("inp-jurusan"), tmtCpnsPppk: g("inp-tmt-awal"), tmtKgbTerakhir: g("inp-tmt-kgb"), statusKgb: g("inp-status-kgb"), gajiLama: +g("inp-gaji-lama")||0, gajiBaru: +g("inp-gaji-baru")||0, noSkTerakhir: g("inp-nosk"), kontrakBerakhir: g("inp-kontrak"), tubelMulai: g("inp-tubel-mulai"), tubelSelesai: g("inp-tubel-selesai"), spptTanggal: g("inp-sppt-tgl"), spptAsalPuskesmas: g("inp-sppt-asal"), kategoriUnit: g("inp-kategori"), unitPenempatan: g("inp-unit"), tempatBertugas: g("inp-tempat"), keterangan: g("inp-ket"), fileName: pf ? pf.name : (ex ? ex.fileName : "SK_Valid.pdf"), fileDataUrl: pf ? pf.dataUrl : (ex ? ex.fileDataUrl : ""), tglUpdate: new Date().toISOString().split("T")[0] };
    if (this.state.editingId) this.state.pegawai[this.state.pegawai.findIndex(x => x.id === this.state.editingId)] = data;
    else this.state.pegawai.unshift(data);
    this.saveStorage(); this.closePegawaiModal(); this.renderAll();
  },
  deletePegawai(id) { if (confirm("Hapus pegawai?")) { this.state.pegawai = this.state.pegawai.filter(x => x.id !== id); this.saveStorage(); this.renderAll(); } },
  previewSavedFile(id) {
    const p = this.state.pegawai.find(x => x.id === id); if (!p) return;
    const b = document.getElementById("preview-modal-body"); document.getElementById("preview-modal-title").innerText = `Arsip SK: ${p.nama} (${p.fileName})`;
    b.innerHTML = p.fileDataUrl?.startsWith("data:image/") ? `<img src="${p.fileDataUrl}" class="max-h-[65vh] mx-auto rounded"/>` : p.fileDataUrl?.startsWith("data:application/pdf") ? `<iframe src="${p.fileDataUrl}" class="w-full h-[65vh]"></iframe>` : `<div class="p-6 text-center">File: <b>${p.fileName}</b></div>`;
    document.getElementById("preview-modal").classList.replace("hidden", "flex");
  },
  restoreDatabaseJSON(ev) {
    const f = ev.target.files[0]; if (!f) return; const rd = new FileReader();
    rd.onload = () => { const j = JSON.parse(rd.result); if (j.data?.pegawai) { this.state.pegawai = j.data.pegawai; this.state.standarABK = j.data.standarABK || this.state.standarABK; this.saveStorage(); this.renderAll(); alert("Restore berhasil!"); } };
    rd.readAsText(f);
  }
};

// Ekstensi Tahap 3: Radar STR/SIP, Proyeksi Pensiun BUP & Import Massal
PANDAWA_APP.hitungTglBUP = function(tglLahir, usiaBup) {
  if (!tglLahir) return "";
  const d = new Date(tglLahir);
  if (isNaN(d)) return "";
  d.setFullYear(d.getFullYear() + (parseInt(usiaBup, 10) || 58));
  d.setMonth(d.getMonth() + 1, 1);
  return d.toISOString().split("T")[0];
};

const _origRenderAll = PANDAWA_APP.renderAll.bind(PANDAWA_APP);
PANDAWA_APP.renderAll = function() {
  _origRenderAll();
  const c = this.state.cutoffDate;
  const rb = document.getElementById("radar-table-body");
  let extraAlerts = "";
  this.state.pegawai.forEach(p => {
    if (p.strExp) {
      const sStr = this.diffDays(p.strExp, c);
      if (sStr <= 90) extraAlerts += `<tr><td class="px-4 py-3 font-bold">${p.nama}<div class="text-xs text-slate-500">STR Nakes</div></td><td class="px-4 py-3">${p.unitPenempatan}</td><td class="px-4 py-3 text-orange-600 font-bold">${p.strExp}</td><td class="px-4 py-3"><span class="bg-orange-100 text-orange-800 px-2 py-1 rounded-full font-bold">STR Habis (${sStr} hr)</span></td><td class="px-4 py-3"><button onclick="PANDAWA_APP.openEditPegawai('${p.id}')" class="bg-orange-600 text-white px-3 py-1 rounded font-bold">Update STR</button></td></tr>`;
    }
    if (p.statusPegawai === "PNS" && p.tglLahir) {
      const tglBup = this.hitungTglBUP(p.tglLahir, p.bupUsia || 58);
      const sBup = this.diffDays(tglBup, c);
      if (sBup <= 365) extraAlerts += `<tr><td class="px-4 py-3 font-bold">${p.nama}<div class="text-xs text-slate-500">Proyeksi Pensiun (BUP ${p.bupUsia||58})</div></td><td class="px-4 py-3">${p.unitPenempatan}</td><td class="px-4 py-3 text-purple-700 font-bold">${tglBup}</td><td class="px-4 py-3"><span class="bg-purple-100 text-purple-800 px-2 py-1 rounded-full font-bold">Pensiun (${sBup} hr)</span></td><td class="px-4 py-3"><button onclick="switchTab('petajabatan')" class="bg-purple-700 text-white px-3 py-1 rounded font-bold">Cek Formasi</button></td></tr>`;
    }
  });
  if (extraAlerts) {
    if (rb.innerText.includes("Tidak ada jadwal")) rb.innerHTML = extraAlerts;
    else rb.innerHTML += extraAlerts;
  }
};

PANDAWA_APP.handleImportCSV = function(ev) {
  window.EXPORT_MODULE.importCSVFile(ev, (rows) => {
    if (!rows.length) return alert("Tidak ada baris data pegawai yang terbaca dari file CSV.");
    this.state.pegawai = [...rows, ...this.state.pegawai];
    this.saveStorage();
    this.renderAll();
    alert(`Berhasil mengimpor ${rows.length} data pegawai sekaligus ke sistem!`);
  });
};

// Tahap 4: Penguncian Simpan STR/BUP, Mesin Redistribusi Otomatis & Draf Surat KGB
const _origOpenEdit = PANDAWA_APP.openEditPegawai.bind(PANDAWA_APP);
PANDAWA_APP.openEditPegawai = function(id) {
  _origOpenEdit(id);
  const p = this.state.pegawai.find(x => x.id === id);
  if (p) {
    if (document.getElementById("inp-str")) document.getElementById("inp-str").value = p.strExp || "";
    if (document.getElementById("inp-bup")) document.getElementById("inp-bup").value = p.bupUsia || "58";
  }
};

const _origSavePeg = PANDAWA_APP.savePegawai.bind(PANDAWA_APP);
PANDAWA_APP.savePegawai = async function(e) {
  await _origSavePeg(e);
  if (this.state.pegawai.length > 0) {
    const target = this.state.editingId ? this.state.pegawai.find(x => x.id === this.state.editingId) : this.state.pegawai[0];
    if (target) {
      target.strExp = document.getElementById("inp-str")?.value || "";
      target.bupUsia = parseInt(document.getElementById("inp-bup")?.value || "58", 10);
      this.saveStorage();
      this.renderAll();
    }
  }
};

PANDAWA_APP.generateRekomendasiRedistribusi = function() {
  const box = document.getElementById("redistribusi-box");
  if (!box) return;
  const analisis = this.state.standarABK.map(item => {
    const eks = this.state.pegawai.filter(p => p.unitPenempatan === item.unit && p.jabatan.toLowerCase() === item.jabatan.toLowerCase() && !this.isTubelAktif(p, this.state.cutoffDate)).length;
    return { ...item, eksisting: eks, selisih: eks - item.kebutuhanABK };
  });

  const kurangList = analisis.filter(x => x.selisih < 0);
  const lebihList = analisis.filter(x => x.selisih > 0);
  let html = "";

  kurangList.forEach(k => {
    const donor = lebihList.find(l => l.jabatan.toLowerCase() === k.jabatan.toLowerCase());
    if (donor) {
      html += `<div class="p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs">🔄 <b>Opsi Redistribusi (SPPT):</b> Jabatan <b>${k.jabatan}</b> di <b>${k.unit}</b> kurang <b>${Math.abs(k.selisih)}</b> orang. Tersedia kelebihan <b>+${donor.selisih}</b> orang di <b>${donor.unit}</b>.</div>`;
    } else {
      const usul = Math.max(0, Math.abs(k.selisih) - (k.rekomKemenkes || 0));
      html += `<div class="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs">📋 <b>Usulan Formasi CASN:</b> Jabatan <b>${k.jabatan}</b> di <b>${k.unit}</b> kurang <b>${Math.abs(k.selisih)}</b> orang (Tidak ada unit berlebih; ajukan <b>${usul} formasi baru</b> di e-Renbut Kemenkes).</div>`;
    }
  });

  box.innerHTML = html || `<div class="p-3 bg-teal-50 text-teal-800 rounded-xl text-xs font-semibold">✔ Seluruh formasi jabatan yang terdata saat ini dalam kondisi seimbang.</div>`;
};

PANDAWA_APP.cetakNotaKGB = function(id) {
  const p = this.state.pegawai.find(x => x.id === id);
  if (!p) return;
  const nextTmt = this.addYears(p.tmtKgbTerakhir, 2);
  const win = window.open("", "_blank");
  win.document.write(`<html><head><title>Nota Pengantar KGB - ${p.nama}</title></head><body style="font-family:serif;padding:40px;line-height:1.6;">
    <h3 style="text-align:center;margin:0;">PEMERINTAH KABUPATEN KUPANG<br/>DINAS KESEHATAN, PENGENDALIAN PENDUDUK DAN KELUARGA BERENCANA</h3>
    <p style="text-align:center;font-size:12px;border-bottom:2px solid #000;padding-bottom:8px;">Jl. Timor Raya Km. 36, Naibonat – Kabupaten Kupang</p>
    <h4 style="text-align:center;text-decoration:underline;">NOTA PENGANTAR USULAN KENAIKAN GAJI BERKALA (KGB)</h4>
    <p>Kepada Yth. <b>Kepala Sub Bagian Keuangan / Pengelola Gaji</b><br/>di Tempat</p>
    <p>Dengan hormat, berdasarkan hasil verifikasi data kepegawaian pada Sub Bagian Umum dan Kepegawaian, bersama ini disampaikan data pegawai yang telah memenuhi syarat Kenaikan Gaji Berkala (KGB):</p>
    <table border="1" cellspacing="0" cellpadding="6" style="width:100%;border-collapse:collapse;font-size:14px;">
      <tr><td>Nama Pegawai</td><td><b>${p.nama}</b></td></tr>
      <tr><td>NIP / NI PPPK</td><td>${p.nip}</td></tr>
      <tr><td>Pangkat / Gol. Ruang</td><td>${p.pangkat} (${p.golRuang})</td></tr>
      <tr><td>Jabatan / Unit Kerja</td><td>${p.jabatan} – ${p.unitPenempatan}</td></tr>
      <tr><td>Nomor & TMT SK Baru</td><td>${p.noSkTerakhir} (TMT: <b>${p.tmtKgbTerakhir || nextTmt}</b>)</td></tr>
      <tr><td>Gaji Pokok Lama ➔ Baru</td><td>${this.formatRp(p.gajiLama)} ➔ <b>${this.formatRp(p.gajiBaru)}</b></td></tr>
    </table>
    <p style="margin-top:24px;">Demikian disampaikan untuk diproses pada daftar pembayaran gaji bulan berjalan. Terima kasih.</p>
    <div style="float:right;text-align:center;margin-top:30px;">Naibonat, ${new Date().toLocaleDateString("id-ID")}<br/><b>Admin Urusan Kepegawaian</b></div>
    <script>window.print();<\/script>
  </body></html>`);
  win.document.close();
};

const _origRenderKeu = PANDAWA_APP.renderKeuanganTable.bind(PANDAWA_APP);
PANDAWA_APP.renderKeuanganTable = function() {
  _origRenderKeu();
  const tb = document.getElementById("keuangan-table-body");
  const rows = tb.querySelectorAll("tr");
  const validList = this.state.pegawai.filter(p => p.statusPegawai !== "Non-ASN");
  rows.forEach((tr, i) => {
    const p = validList[i];
    if (p && tr.lastElementChild) {
      tr.lastElementChild.innerHTML += ` <button onclick="PANDAWA_APP.cetakNotaKGB('${p.id}')" class="ml-1 bg-slate-800 text-white px-2 py-1 rounded text-[11px] font-bold cursor-pointer">🖨️ Nota</button>`;
    }
  });
};

// Tahap 5 (100% Fitur): Rekap Sebaran per Unit & Aksi Mutasi SPPT 1-Klik
PANDAWA_APP.renderRekapUnit = function() {
  const tb = document.getElementById("rekap-unit-body");
  if (!tb) return;
  tb.innerHTML = "";
  const allUnits = [...window.PANDAWA_REF.unitDinkes, ...window.PANDAWA_REF.unitPuskesmas];
  allUnits.forEach(u => {
    const list = this.state.pegawai.filter(p => p.unitPenempatan === u);
    if (list.length === 0) return;
    const pns = list.filter(p => p.statusPegawai === "PNS").length;
    const pppk = list.filter(p => p.statusPegawai === "PPPK").length;
    const non = list.filter(p => p.statusPegawai === "Non-ASN").length;
    const sppt = list.filter(p => p.spptTanggal).length;
    tb.innerHTML += `<tr class="hover:bg-slate-50"><td class="px-4 py-2.5 font-semibold">${u}</td><td class="px-4 py-2.5 text-center">${pns}</td><td class="px-4 py-2.5 text-center">${pppk}</td><td class="px-4 py-2.5 text-center">${non}</td><td class="px-4 py-2.5 text-center text-blue-700 font-bold">${sppt}</td><td class="px-4 py-2.5 text-center font-extrabold text-teal-800">${list.length}</td></tr>`;
  });
  if (!tb.innerHTML) tb.innerHTML = `<tr><td colspan="6" class="p-4 text-center text-slate-500">Belum ada data pegawai terdistribusi.</td></tr>`;
};

PANDAWA_APP.mutasiSPPTCepat = function(id) {
  const p = this.state.pegawai.find(x => x.id === id);
  if (!p) return;
  const tujuan = prompt(`Mutasi / SPPT Cepat untuk: ${p.nama}\nUnit Saat Ini: ${p.unitPenempatan}\n\nKetik nama Unit/Puskesmas Tujuan baru:`, "UPTD Puskesmas Tarus");
  if (!tujuan || !tujuan.trim()) return;
  p.spptAsalPuskesmas = p.unitPenempatan;
  p.unitPenempatan = tujuan.trim();
  p.spptTanggal = this.state.cutoffDate;
  p.keterangan = `SPPT dari ${p.spptAsalPuskesmas} (${p.spptTanggal})`;
  this.saveStorage();
  this.renderAll();
  alert(`Berhasil! ${p.nama} dipindahkan ke ${p.unitPenempatan} dan Peta Jabatan otomatis diperbarui.`);
};

const _origRenderAllFinal = PANDAWA_APP.renderAll.bind(PANDAWA_APP);
PANDAWA_APP.renderAll = function() {
  _origRenderAllFinal();
  this.renderRekapUnit();
  document.querySelectorAll("#pegawai-table-body tr").forEach((tr, idx) => {
    const u = document.getElementById("filter-unit").value;
    const q = document.getElementById("search-pegawai").value.toLowerCase();
    const visible = this.state.pegawai.filter(p => (u === "ALL" || p.unitPenempatan === u) && (p.nama.toLowerCase().includes(q) || p.nip.includes(q)));
    const p = visible[idx];
    if (p && tr.lastElementChild) {
      tr.lastElementChild.innerHTML += ` <button onclick="PANDAWA_APP.mutasiSPPTCepat('${p.id}')" class="text-blue-700 font-bold cursor-pointer">🔄 SPPT</button>`;
    }
  });
};

const _origInitDrop = PANDAWA_APP.init.bind(PANDAWA_APP);
PANDAWA_APP.init = function() {
  _origInitDrop();
  if (document.getElementById("list-jabatan")) document.getElementById("list-jabatan").innerHTML = window.PANDAWA_REF.kamusJabatan.map(j => `<option value="${j}">`).join("");
  if (document.getElementById("list-golongan")) document.getElementById("list-golongan").innerHTML = window.PANDAWA_REF.golonganList.map(g => `<option value="${g.split(" - ")[0]}">${g}</option>`).join("");
  if (document.getElementById("list-unit-asal")) document.getElementById("list-unit-asal").innerHTML = [...window.PANDAWA_REF.unitDinkes, ...window.PANDAWA_REF.unitPuskesmas].map(u => `<option value="${u}">`).join("");
  if (document.getElementById("exp-pusk-unit")) document.getElementById("exp-pusk-unit").innerHTML = `<option value="ALL">Semua Puskesmas</option>` + window.PANDAWA_REF.unitPuskesmas.map(u => `<option value="${u}">${u}</option>`).join("");
};

// Upgrade Canggih Menu Peta Jabatan & Renbut (Filter, Proyeksi Pensiun, Edit/Hapus & Ekspor Desk)
PANDAWA_APP.renderPetaJabatan = function() {
  const tb = document.getElementById("abk-table-body");
  if (!tb) return 0;
  tb.innerHTML = "";
  let totalKurang = 0;

  const fUnit = document.getElementById("abk-filter-unit")?.value || "ALL";
  const fStatus = document.getElementById("abk-filter-status")?.value || "ALL";

  this.state.standarABK.forEach(item => {
    const aktifList = this.state.pegawai.filter(p =>
      p.unitPenempatan === item.unit &&
      p.jabatan.toLowerCase() === item.jabatan.toLowerCase() &&
      !this.isTubelAktif(p, this.state.cutoffDate)
    );
    const eks = aktifList.length;
    const akanPensiun = aktifList.filter(p =>
      p.statusPegawai === "PNS" && p.tglLahir && this.diffDays(this.hitungTglBUP(p.tglLahir, p.bupUsia || 58), this.state.cutoffDate) <= 365
    ).length;

    const sel = eks - item.kebutuhanABK;
    if (sel < 0) totalKurang += sel;

    if (fUnit !== "ALL" && item.unit !== fUnit) return;
    if (fStatus === "KURANG" && sel >= 0) return;
    if (fStatus === "LEBIH" && sel <= 0) return;
    if (fStatus === "PENSIUN" && akanPensiun === 0) return;

    const badge = sel < 0
      ? `<span class="bg-red-100 text-red-800 px-2 py-1 rounded-full font-bold">${sel} (Kurang)</span>`
      : sel > 0
      ? `<span class="bg-amber-100 text-amber-800 px-2 py-1 rounded-full font-bold">+${sel} (Lebih)</span>`
      : `<span class="bg-teal-100 text-teal-800 px-2 py-1 rounded-full font-bold">0 (Ideal)</span>`;

    const pensiunTag = akanPensiun > 0
      ? `<span class="bg-purple-100 text-purple-800 px-2 py-0.5 rounded-full font-bold">⚠ ${akanPensiun} Pensiun</span>`
      : `<span class="text-slate-400">0</span>`;

    const sisaUsul = sel < 0 ? Math.max(0, Math.abs(sel) - (item.rekomKemenkes || 0)) : 0;
    const tl = sel < 0
      ? `Rekom Kemenkes: <b>${item.rekomKemenkes || 0}</b> | Usul Baru: <b class="text-red-700">${sisaUsul}</b>`
      : sel > 0 ? "Kandidat SPPT Keluar" : (akanPensiun > 0 ? "Antisipasi Pensiun" : "Terpenuhi");

    tb.innerHTML += `<tr class="hover:bg-slate-50">
      <td class="px-4 py-3 font-semibold">${item.unit}</td>
      <td class="px-4 py-3">${item.jabatan}</td>
      <td class="px-4 py-3 text-center font-bold">${eks}</td>
      <td class="px-4 py-3 text-center">${pensiunTag}</td>
      <td class="px-4 py-3 text-center font-bold">${item.kebutuhanABK}</td>
      <td class="px-4 py-3 text-center">${badge}</td>
      <td class="px-4 py-3">${tl}</td>
      <td class="px-4 py-3 space-x-1.5">
        <button onclick="PANDAWA_APP.editABKItem('${item.id}')" class="text-teal-700 font-bold cursor-pointer" title="Edit Standar">✏️</button>
        <button onclick="PANDAWA_APP.deleteABKItem('${item.id}')" class="text-red-600 font-bold cursor-pointer" title="Hapus Baris">🗑️</button>
      </td>
    </tr>`;
  });

  if (!tb.innerHTML) tb.innerHTML = `<tr><td colspan="8" class="p-4 text-center text-slate-500">Tidak ada data Peta Jabatan yang sesuai filter.</td></tr>`;
  return totalKurang;
};

PANDAWA_APP.editABKItem = function(id) {
  const item = this.state.standarABK.find(x => x.id === id);
  if (!item) return;
  document.getElementById("abk-inp-unit").value = item.unit;
  document.getElementById("abk-inp-jabatan").value = item.jabatan;
  document.getElementById("abk-inp-kebutuhan").value = item.kebutuhanABK;
  document.getElementById("abk-inp-rekom").value = item.rekomKemenkes || 0;
  document.getElementById("abk-inp-kebutuhan").focus();
};

PANDAWA_APP.deleteABKItem = function(id) {
  if (!confirm("Hapus standar jabatan ini dari Peta Jabatan?")) return;
  this.state.standarABK = this.state.standarABK.filter(x => x.id !== id);
  this.saveStorage();
  this.renderAll();
};

PANDAWA_APP.exportKertasKerjaRenbut = function() {
  const rows = [
    ["KERTAS KERJA PETA JABATAN & USULAN RENBUT SDMK - DINKESP2KB KABUPATEN KUPANG"],
    [],
    ["NO", "UNIT KERJA", "NAMA JABATAN", "EKSISTING RIIL (B)", "AKAN PENSIUN <=1 THN", "STANDAR ABK (K)", "SELISIH (B-K)", "REKOMENDASI KEMENKES", "USULAN FORMASI BARU / TINDAK LANJUT"]
  ];
  this.state.standarABK.forEach((item, idx) => {
    const aktifList = this.state.pegawai.filter(p => p.unitPenempatan === item.unit && p.jabatan.toLowerCase() === item.jabatan.toLowerCase() && !this.isTubelAktif(p, this.state.cutoffDate));
    const eks = aktifList.length;
    const akanPensiun = aktifList.filter(p => p.statusPegawai === "PNS" && p.tglLahir && this.diffDays(this.hitungTglBUP(p.tglLahir, p.bupUsia || 58), this.state.cutoffDate) <= 365).length;
    const sel = eks - item.kebutuhanABK;
    const usulBaru = sel < 0 ? Math.max(0, Math.abs(sel) - (item.rekomKemenkes || 0)) : 0;
    rows.push([idx + 1, item.unit, item.jabatan, eks, akanPensiun, item.kebutuhanABK, sel, item.rekomKemenkes || 0, sel < 0 ? `Usul ${usulBaru} Formasi Baru` : (sel > 0 ? "Kandidat SPPT Keluar" : "Terpenuhi")]);
  });
  const csv = rows.map(r => r.map(window.EXPORT_MODULE.escapeCSV).join(",")).join("\n");
  window.EXPORT_MODULE.downloadFile("\uFEFF" + csv, "KERTAS_KERJA_RENBUT_PETA_JABATAN_2026.csv", "text/csv;charset=utf-8;");
};

const _origInitABKFilter = PANDAWA_APP.init.bind(PANDAWA_APP);
PANDAWA_APP.init = function() {
  _origInitABKFilter();
  const fSel = document.getElementById("abk-filter-unit");
  if (fSel) fSel.innerHTML = document.getElementById("filter-unit").innerHTML;
};

// Mesin Import Dinamis (Anti-Gagal Meski Urutan/Judul Kolom Excel Berubah di Masa Depan)
PANDAWA_APP.dynamicImportState = { headers: [], rows: [] };

PANDAWA_APP.parseCSVSmart = function(text) {
  const lines = text.split(/\r?\n/).filter(l => l.trim() !== "");
  if (!lines.length) return { headers: [], rows: [] };
  const sep = (lines[0].match(/;/g) || []).length > (lines[0].match(/,/g) || []).length ? ";" : ",";
  const parseLine = line => line.split(sep).map(c => c.replace(/^"|"$/g, "").trim());
  let headerIdx = lines.findIndex(l => /unit|puskesmas|bidang|jabatan|nama/i.test(l));
  if (headerIdx < 0) headerIdx = 0;
  const headers = parseLine(lines[headerIdx]);
  const rows = lines.slice(headerIdx + 1).map(parseLine).filter(r => r.some(cell => cell !== ""));
  return { headers, rows };
};

PANDAWA_APP.importStandarABKCSV = function(ev) {
  const file = ev.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const parsed = this.parseCSVSmart(reader.result);
    if (!parsed.headers.length) return alert("File CSV kosong atau tidak terbaca.");
    this.dynamicImportState = parsed;

    const makeOpts = (keywords) => {
      let selected = parsed.headers.findIndex(h => keywords.some(k => h.toLowerCase().includes(k)));
      return `<option value="-1">-- Abaikan / Kosong --</option>` + parsed.headers.map((h, i) => `<option value="${i}" ${i === selected ? "selected" : ""}>Kolom ${i+1}: ${h || "(Tanpa Judul)"}</option>`).join("");
    };

    document.getElementById("map-abk-unit").innerHTML = makeOpts(["unit", "puskesmas", "bidang", "faskes", "lokasi"]);
    document.getElementById("map-abk-jabatan").innerHTML = makeOpts(["jabatan", "profesi", "sdmk", "nomenklatur"]);
    document.getElementById("map-abk-kebutuhan").innerHTML = makeOpts(["abk", "kebutuhan", "butuh", "standar", "ideal"]);
    document.getElementById("map-abk-rekom").innerHTML = makeOpts(["rekom", "kemenkes", "formasi", "kuota"]);
    document.getElementById("mapper-preview-info").innerText = `Terdeteksi ${parsed.rows.length} baris data & ${parsed.headers.length} kolom dari file "${file.name}". Sesuaikan pemetaan kolom di bawah jika format berubah:`;
    document.getElementById("mapper-modal").classList.replace("hidden", "flex");
    ev.target.value = "";
  };
  reader.readAsText(file);
};

PANDAWA_APP.confirmDynamicABKImport = function() {
  const iUnit = +document.getElementById("map-abk-unit").value;
  const iJab = +document.getElementById("map-abk-jabatan").value;
  const iKeb = +document.getElementById("map-abk-kebutuhan").value;
  const iRek = +document.getElementById("map-abk-rekom").value;

  if (iUnit < 0 || iJab < 0) return alert("Kolom Unit Kerja dan Nama Jabatan wajib dipilih!");
  let count = 0;
  this.dynamicImportState.rows.forEach((r, idx) => {
    const unit = r[iUnit], jabatan = r[iJab];
    if (!unit || !jabatan) return;
    const kebutuhanABK = iKeb >= 0 ? (parseInt(r[iKeb], 10) || 0) : 0;
    const rekomKemenkes = iRek >= 0 ? (parseInt(r[iRek], 10) || 0) : 0;
    const exIdx = this.state.standarABK.findIndex(x => x.unit === unit && x.jabatan.toLowerCase() === jabatan.toLowerCase());
    if (exIdx >= 0) Object.assign(this.state.standarABK[exIdx], { kebutuhanABK, rekomKemenkes });
    else this.state.standarABK.push({ id: "abk-" + Date.now() + "-" + idx, unit, jabatan, kebutuhanABK, rekomKemenkes });
    count++;
  });
  this.saveStorage();
  this.renderAll();
  document.getElementById("mapper-modal").classList.replace("flex", "hidden");
  alert(`Sukses! ${count} baris data ABK berhasil dipetakan dan masuk ke Peta Jabatan.`);
};

// Penyempurnaan Final (100%): Pembaca Excel .xlsx/.xls Langsung, Normalisasi Unit & Reset Data Simulasi
PANDAWA_APP.normalizeUnitName = function(raw) {
  if (!raw) return "";
  const clean = String(raw).trim().toLowerCase().replace(/^uptd\s+/i, "").replace(/^puskesmas\s+/i, "");
  const allUnits = [...window.PANDAWA_REF.unitDinkes, ...window.PANDAWA_REF.unitPuskesmas];
  const exact = allUnits.find(u => u.toLowerCase() === String(raw).trim().toLowerCase());
  if (exact) return exact;
  const fuzzy = allUnits.find(u => u.toLowerCase().includes(clean) && clean.length >= 4);
  return fuzzy || String(raw).trim();
};

PANDAWA_APP.readSpreadsheetFile = function(file, callback) {
  const ext = file.name.split(".").pop().toLowerCase();
  if ((ext === "xlsx" || ext === "xls") && window.XLSX) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const wb = window.XLSX.read(new Uint8Array(e.target.result), { type: "array" });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const csvText = window.XLSX.utils.sheet_to_csv(sheet);
      callback(csvText);
    };
    reader.readAsArrayBuffer(file);
  } else {
    const reader = new FileReader();
    reader.onload = () => callback(reader.result);
    reader.readAsText(file);
  }
};

PANDAWA_APP.importStandarABKCSV = function(ev) {
  const file = ev.target.files[0];
  if (!file) return;
  this.readSpreadsheetFile(file, (csvText) => {
    const parsed = this.parseCSVSmart(csvText);
    if (!parsed.headers.length) return alert("File Excel/CSV kosong atau tidak terbaca.");
    this.dynamicImportState = parsed;

    const makeOpts = (keywords) => {
      let selected = parsed.headers.findIndex(h => keywords.some(k => h.toLowerCase().includes(k)));
      return `<option value="-1">-- Abaikan / Kosong --</option>` + parsed.headers.map((h, i) => `<option value="${i}" ${i === selected ? "selected" : ""}>Kolom ${i+1}: ${h || "(Tanpa Judul)"}</option>`).join("");
    };

    document.getElementById("map-abk-unit").innerHTML = makeOpts(["unit", "puskesmas", "bidang", "faskes", "lokasi"]);
    document.getElementById("map-abk-jabatan").innerHTML = makeOpts(["jabatan", "profesi", "sdmk", "nomenklatur"]);
    document.getElementById("map-abk-kebutuhan").innerHTML = makeOpts(["abk", "kebutuhan", "butuh", "standar", "ideal"]);
    document.getElementById("map-abk-rekom").innerHTML = makeOpts(["rekom", "kemenkes", "formasi", "kuota"]);
    document.getElementById("mapper-preview-info").innerText = `Terdeteksi ${parsed.rows.length} baris & ${parsed.headers.length} kolom dari "${file.name}". Sesuaikan pemetaan kolom di bawah jika format berbeda:`;
    document.getElementById("mapper-modal").classList.replace("hidden", "flex");
    ev.target.value = "";
  });
};

const _origConfirmABK = PANDAWA_APP.confirmDynamicABKImport.bind(PANDAWA_APP);
PANDAWA_APP.confirmDynamicABKImport = function() {
  const iUnit = +document.getElementById("map-abk-unit").value;
  if (iUnit >= 0) {
    this.dynamicImportState.rows = this.dynamicImportState.rows.map(r => {
      r[iUnit] = this.normalizeUnitName(r[iUnit]);
      return r;
    });
  }
  _origConfirmABK();
};

PANDAWA_APP.resetDataSimulasi = function() {
  if (!confirm("PERINGATAN: Ini akan menghapus seluruh data contoh/simulasi saat ini agar Anda bisa mulai mengisi data riil dari nol. Lanjutkan?")) return;
  if (!confirm("Pastikan Anda sudah mengunduh Backup (.JSON) jika ada data penting. Klik OK untuk mengosongkan database sekarang.")) return;
  this.state.pegawai = [];
  this.state.standarABK = [];
  this.saveStorage();
  this.renderAll();
  alert("Database berhasil dikosongkan! Aplikasi siap diisi data riil Dinkes P2KB Kabupaten Kupang.");
};

// Audit Trail & Dukungan Excel Langsung pada Import Massal Pegawai
PANDAWA_APP.logActivity = function(aksi) {
  const logs = JSON.parse(localStorage.getItem("pandawa_audit_v1") || "[]");
  const waktu = new Date().toLocaleString("id-ID", { timeZone: "Asia/Makassar" });
  logs.unshift(`[${waktu} WITA] Admin UP: ${aksi}`);
  localStorage.setItem("pandawa_audit_v1", JSON.stringify(logs.slice(0, 100)));
  this.renderAuditLog();
};

PANDAWA_APP.renderAuditLog = function() {
  const box = document.getElementById("audit-log-box");
  if (!box) return;
  const logs = JSON.parse(localStorage.getItem("pandawa_audit_v1") || "[]");
  box.innerHTML = logs.length ? logs.map(l => `<div>• ${l}</div>`).join("") : "Belum ada aktivitas tercatat.";
};

PANDAWA_APP.handleImportCSV = function(ev) {
  const file = ev.target.files[0];
  if (!file) return;
  this.readSpreadsheetFile(file, (csvText) => {
    const fakeEvent = { target: { files: [new File([csvText], "import.csv", { type: "text/csv" })] } };
    window.EXPORT_MODULE.importCSVFile(fakeEvent, (rows) => {
      if (!rows.length) return alert("Tidak ada baris data pegawai yang terbaca.");
      rows.forEach(r => { r.unitPenempatan = this.normalizeUnitName(r.unitPenempatan); });
      this.state.pegawai = [...rows, ...this.state.pegawai];
      this.saveStorage();
      this.renderAll();
      this.logActivity(`Import massal ${rows.length} pegawai dari file ${file.name}`);
      alert(`Berhasil mengimpor ${rows.length} data pegawai dari Excel/CSV!`);
    });
  });
};

const _origSaveAudit = PANDAWA_APP.savePegawai.bind(PANDAWA_APP);
PANDAWA_APP.savePegawai = async function(e) {
  const nama = document.getElementById("inp-nama").value;
  const isEdit = !!this.state.editingId;
  await _origSaveAudit(e);
  this.logActivity(`${isEdit ? "Memperbarui data/SK" : "Menambahkan pegawai baru"}: ${nama}`);
};

const _origRenderAudit = PANDAWA_APP.renderAll.bind(PANDAWA_APP);
PANDAWA_APP.renderAll = function() {
  _origRenderAudit();
  this.renderAuditLog();
};
