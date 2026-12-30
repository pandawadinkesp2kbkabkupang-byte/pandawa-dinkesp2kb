window.PANDAWA_LAYANAN = {
  subTab: "kp",
  pensiunRange: 5,

  getStore(k) { return JSON.parse(localStorage.getItem(k) || "[]"); },
  setStore(k, v) { localStorage.setItem(k, JSON.stringify(v)); },

  switchSub(t) {
    this.subTab = t;
    ["kp", "cuti", "mutasi", "pensiun"].forEach(x => {
      const b = document.getElementById("sub-btn-" + x);
      if (b) {
        b.className = x === t
          ? "bg-teal-700 text-white px-3 py-1.5 rounded-lg cursor-pointer"
          : "bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded-lg cursor-pointer";
      }
    });
    this.render();
  },

  nextGolongan(g) {
    const list = ["I/a","I/b","I/c","I/d","II/a","II/b","II/c","II/d","III/a","III/b","III/c","III/d","IV/a","IV/b","IV/c","IV/d","IV/e"];
    const norm = String(g || "").trim().replace(/^3([a-d])$/i, "III/$1").replace(/^2([a-d])$/i, "II/$1").replace(/^4([a-e])$/i, "IV/$1");
    const i = list.findIndex(x => x.toLowerCase() === norm.toLowerCase());
    return (i >= 0 && i < list.length - 1) ? list[i + 1] : (norm || "III/b");
  },

  terbitkanSKPangkat(pgwId) {
    const p = PANDAWA_APP.state.pegawai.find(x => x.id === pgwId);
    if (!p) return;
    const golBaru = this.nextGolongan(p.golRuang);
    const noSk = prompt(`Terbitkan SK Kenaikan Pangkat untuk ${p.nama}\nGolongan Lama: ${p.golRuang} ➔ Baru: ${golBaru}\nMasukkan Nomor SK BKD/Bupati:`, `823.3/${Math.floor(100+Math.random()*899)}/KP/BKD/2026`);
    if (!noSk) return;
    p.golRuang = golBaru;
    p.noSkTerakhir = noSk;
    p.tmtKgbTerakhir = PANDAWA_APP.state.cutoffDate;
    p.tglUpdate = new Date().toISOString().split("T")[0];
    PANDAWA_APP.saveStorage();
    if (PANDAWA_APP.pushNotification) PANDAWA_APP.pushNotification("Kenaikan Pangkat", `SK Terbit: ${p.nama} (${golBaru})`, noSk);
    PANDAWA_APP.renderAll();
    this.render();
    alert(`SK Kenaikan Pangkat Terbit! Golongan ${p.nama} otomatis diperbarui menjadi ${golBaru} di Master Pegawai.`);
  },

  addCuti(e) {
    e.preventDefault();
    const pgwId = document.getElementById("cuti-pgw").value;
    const p = PANDAWA_APP.state.pegawai.find(x => x.id === pgwId);
    if (!p) return;
    const jenis = document.getElementById("cuti-jenis").value;
    const mulai = document.getElementById("cuti-mulai").value;
    const selesai = document.getElementById("cuti-selesai").value;
    const hari = Math.max(1, parseInt(document.getElementById("cuti-hari").value, 10) || 1);
    const alasan = document.getElementById("cuti-alasan").value.trim();

    const list = this.getStore("pandawa_cuti_v1");
    list.unshift({ id: "CT-" + Date.now(), pgwId: p.id, nama: p.nama, nip: p.nip, unit: p.unitPenempatan, jenis, mulai, selesai, hari, alasan, status: "Menunggu", noSurat: "" });
    this.setStore("pandawa_cuti_v1", list);
    if (PANDAWA_APP.pushNotification) PANDAWA_APP.pushNotification("Cuti & Izin", `Pengajuan ${jenis}: ${p.nama}`, `${hari} hari kerja (${mulai})`);
    this.render();
  },

  setStatusCuti(id, status) {
    const list = this.getStore("pandawa_cuti_v1");
    const item = list.find(x => x.id === id);
    if (!item) return;
    item.status = status;
    if (status === "Disetujui" && !item.noSurat) item.noSurat = `850/${Math.floor(100+Math.random()*899)}/CUTI/DINKES/2026`;
    this.setStore("pandawa_cuti_v1", list);
    this.render();
  },
  addMutasi(e) {
    e.preventDefault();
    const pgwId = document.getElementById("mut-pgw").value;
    const p = PANDAWA_APP.state.pegawai.find(x => x.id === pgwId);
    if (!p) return;
    const jenis = document.getElementById("mut-jenis").value, tujuan = document.getElementById("mut-tujuan").value;
    const tmt = document.getElementById("mut-tmt").value, ket = document.getElementById("mut-ket").value.trim();
    const list = this.getStore("pandawa_mutasi_v1");
    list.unshift({ id: "MT-" + Date.now(), pgwId: p.id, nama: p.nama, nip: p.nip, jenis, asal: p.unitPenempatan, tujuan, tmt, ket, status: "Verifikasi Dinkes", noSk: "" });
    this.setStore("pandawa_mutasi_v1", list);
    this.render();
  },
  terbitkanSKMutasi(id) {
    const list = this.getStore("pandawa_mutasi_v1"), m = list.find(x => x.id === id);
    if (!m) return;
    m.status = "SK Terbit"; m.noSk = `821.2/${Math.floor(100+Math.random()*899)}/PLT-SPPT/DINKES/2026`;
    this.setStore("pandawa_mutasi_v1", list);
    const p = PANDAWA_APP.state.pegawai.find(x => x.id === m.pgwId);
    if (p) {
      p.spptAsalPuskesmas = p.unitPenempatan; p.unitPenempatan = PANDAWA_APP.normalizeUnitName(m.tujuan);
      p.tempatBertugas = m.tujuan; p.spptTanggal = m.tmt;
      if (m.jenis.includes("Plt")) p.keterangan = `${m.jenis} (${m.tujuan})`;
      PANDAWA_APP.saveStorage(); PANDAWA_APP.renderAll();
    }
    this.render();
    alert("SK Mutasi/Penugasan Terbit! Otomatis tersinkron ke Master Pegawai & Peta Jabatan.");
  },
  render() {
    const box = document.getElementById("layanan-content-box");
    if (!box || !window.PANDAWA_APP) return;
    const pgw = PANDAWA_APP.state.pegawai, c = PANDAWA_APP.state.cutoffDate;
    const pgwOpts = pgw.map(p => `<option value="${p.id}">${p.nama} (${p.unitPenempatan})</option>`).join("");
    const unitOpts = [...PANDAWA_REF.unitDinkes, ...PANDAWA_REF.unitPuskesmas].map(u => `<option value="${u}">${u}</option>`).join("");

    if (this.subTab === "kp") {
      const pns = pgw.filter(p => p.statusPegawai === "PNS" || String(p.nip || "").replace(/\D/g, "").length >= 18);
      box.innerHTML = `<div class="bg-amber-50/70 border border-amber-200 p-4 rounded-xl"><h4 class="font-extrabold text-xs text-amber-900 mb-2">Kandidat Potensial Kenaikan Pangkat (TMT Pangkat ≥ 4 Tahun)</h4><div class="flex flex-wrap gap-2">${pns.slice(0,8).map(p => `<span class="bg-white border border-amber-300 px-3 py-1 rounded-lg text-xs"><b>${p.nama}</b> · ${p.golRuang || "-"} ➔ <b>${this.nextGolongan(p.golRuang)}</b></span>`).join("") || "<span class='text-xs text-slate-500'>Belum ada data PNS.</span>"}</div></div><div class="bg-white rounded-xl border overflow-x-auto"><table class="w-full text-left text-xs"><thead class="bg-teal-900 text-white"><tr><th class="px-4 py-2.5">Pegawai & NIP</th><th class="px-4 py-2.5">Unit Kerja</th><th class="px-4 py-2.5">Perubahan Golongan</th><th class="px-4 py-2.5">No. SK</th><th class="px-4 py-2.5">Aksi</th></tr></thead><tbody class="divide-y">${pns.map(p => `<tr><td class="px-4 py-2 font-bold">${p.nama}<div class="text-[11px] font-normal text-slate-500">${p.nip}</div></td><td class="px-4 py-2">${p.unitPenempatan}</td><td class="px-4 py-2 font-bold">${p.golRuang || "-"} ➔ <span class="text-teal-700">${this.nextGolongan(p.golRuang)}</span></td><td class="px-4 py-2">${p.noSkTerakhir || "-"}</td><td class="px-4 py-2"><button onclick="PANDAWA_LAYANAN.terbitkanSKPangkat('${p.id}')" class="bg-teal-700 text-white font-bold px-3 py-1 rounded-lg cursor-pointer">Majukan / Terbitkan SK</button></td></tr>`).join("")}</tbody></table></div>`;
    } else if (this.subTab === "cuti") {
      const list = this.getStore("pandawa_cuti_v1");
      box.innerHTML = `<form onsubmit="PANDAWA_LAYANAN.addCuti(event)" class="bg-white p-4 rounded-xl border grid grid-cols-1 md:grid-cols-6 gap-2 text-xs items-end"><div class="md:col-span-2"><label class="font-bold block mb-1">Pegawai</label><select id="cuti-pgw" class="w-full border rounded p-2">${pgwOpts}</select></div><div><label class="font-bold block mb-1">Jenis Cuti</label><select id="cuti-jenis" class="w-full border rounded p-2"><option>Cuti Tahunan</option><option>Cuti Melahirkan</option><option>Cuti Sakit</option><option>Cuti Alasan Penting</option></select></div><div><label class="font-bold block mb-1">Mulai</label><input type="date" id="cuti-mulai" required value="${c}" class="w-full border rounded p-2" /></div><div><label class="font-bold block mb-1">Selesai</label><input type="date" id="cuti-selesai" required value="${c}" class="w-full border rounded p-2" /></div><div><label class="font-bold block mb-1">Hari</label><input type="number" id="cuti-hari" min="1" max="90" value="3" class="w-full border rounded p-2" /></div><div class="md:col-span-5"><input type="text" id="cuti-alasan" required placeholder="Alasan cuti / izin..." class="w-full border rounded p-2" /></div><button type="submit" class="bg-teal-700 text-white font-bold py-2 rounded-lg cursor-pointer">+ Ajukan Cuti</button></form><div class="bg-white rounded-xl border overflow-x-auto"><table class="w-full text-left text-xs"><thead class="bg-teal-900 text-white"><tr><th class="px-4 py-2">Pegawai</th><th class="px-4 py-2">Jenis & Alasan</th><th class="px-4 py-2">Tanggal</th><th class="px-4 py-2 text-center">Sisa Tahunan (12 Hr)</th><th class="px-4 py-2">Status</th><th class="px-4 py-2">Aksi</th></tr></thead><tbody class="divide-y">${list.map(x => { const sisa = Math.max(0, 12 - list.filter(i => i.pgwId === x.pgwId && i.jenis === "Cuti Tahunan" && i.status === "Disetujui").reduce((a, b) => a + b.hari, 0)); return `<tr><td class="px-4 py-2 font-bold">${x.nama}</td><td class="px-4 py-2"><b>${x.jenis}</b>: ${x.alasan}</td><td class="px-4 py-2">${x.mulai} s/d ${x.selesai} (${x.hari} hr)</td><td class="px-4 py-2 text-center font-extrabold text-teal-800">${sisa} hr</td><td class="px-4 py-2"><b>${x.status}</b> ${x.noSurat}</td><td class="px-4 py-2 space-x-1"><button onclick="PANDAWA_LAYANAN.setStatusCuti('${x.id}','Disetujui')" class="text-emerald-700 font-bold cursor-pointer">✓ Setujui</button><button onclick="PANDAWA_LAYANAN.setStatusCuti('${x.id}','Ditolak')" class="text-red-600 font-bold cursor-pointer">✕ Tolak</button></td></tr>`; }).join("") || `<tr><td colspan="6" class="p-4 text-center text-slate-500">Belum ada data pengajuan cuti.</td></tr>`}</tbody></table></div>`;
    } else if (this.subTab === "mutasi") {
      const list = this.getStore("pandawa_mutasi_v1");
      box.innerHTML = `<form onsubmit="PANDAWA_LAYANAN.addMutasi(event)" class="bg-white p-4 rounded-xl border grid grid-cols-1 md:grid-cols-5 gap-2 text-xs items-end"><div><label class="font-bold block mb-1">Pegawai</label><select id="mut-pgw" class="w-full border rounded p-2">${pgwOpts}</select></div><div><label class="font-bold block mb-1">Jenis</label><select id="mut-jenis" class="w-full border rounded p-2"><option>Mutasi / Rotasi Nakes</option><option>Penugasan Plt / Plh Kapus</option><option>SPPT Sementara</option><option>Tugas Belajar</option></select></div><div><label class="font-bold block mb-1">Unit Tujuan</label><select id="mut-tujuan" class="w-full border rounded p-2">${unitOpts}</select></div><div><label class="font-bold block mb-1">TMT</label><input type="date" id="mut-tmt" value="${c}" class="w-full border rounded p-2" /></div><button type="submit" class="bg-teal-700 text-white font-bold py-2 rounded-lg cursor-pointer">+ Catat</button><div class="md:col-span-5"><input type="text" id="mut-ket" placeholder="Keterangan (misal: Plt. Kepala Puskesmas Tarus)..." class="w-full border rounded p-2" /></div></form><div class="bg-white rounded-xl border overflow-x-auto"><table class="w-full text-left text-xs"><thead class="bg-teal-900 text-white"><tr><th class="px-4 py-2">Pegawai</th><th class="px-4 py-2">Asal ➔ Tujuan</th><th class="px-4 py-2">TMT & SK</th><th class="px-4 py-2">Status</th><th class="px-4 py-2">Aksi</th></tr></thead><tbody class="divide-y">${list.map(m => `<tr><td class="px-4 py-2 font-bold">${m.nama}<div class="text-[11px] font-normal text-teal-700">${m.jenis}</div></td><td class="px-4 py-2">${m.asal} ➔ <b>${m.tujuan}</b></td><td class="px-4 py-2">${m.tmt} <span class="text-[10px]">${m.noSk}</span></td><td class="px-4 py-2 font-bold">${m.status}</td><td class="px-4 py-2">${m.status!=='SK Terbit'?`<button onclick="PANDAWA_LAYANAN.terbitkanSKMutasi('${m.id}')" class="bg-teal-700 text-white font-bold px-2.5 py-1 rounded cursor-pointer">Terbitkan SK</button>`:"Tersinkron"}</td></tr>`).join("") || `<tr><td colspan="5" class="p-4 text-center text-slate-500">Belum ada catatan mutasi / Plt.</td></tr>`}</tbody></table></div>`;
    } else {
      this.renderPensiunDUK(box, pgw, c);
    }
  },
  renderPensiunDUK(box, pgw, c) {
    const yrs = this.pensiunRange;
    const penList = pgw.filter(p => p.tglLahir).map(p => {
      const bup = PANDAWA_APP.hitungTglBUP(p.tglLahir, p.bupUsia || 58);
      const sisaHr = PANDAWA_APP.diffDays(bup, c);
      return { ...p, bup, sisaHr, sisaThn: (sisaHr / 365).toFixed(1) };
    }).filter(x => yrs === 99 || x.sisaHr <= yrs * 365).sort((a, b) => a.sisaHr - b.sisaHr);

    const btns = [1, 3, 5, 99].map(y => `<button onclick="PANDAWA_LAYANAN.pensiunRange=${y};PANDAWA_LAYANAN.render()" class="px-3 py-1 rounded-lg cursor-pointer ${yrs===y?'bg-teal-700 text-white':'bg-slate-100 text-slate-700'}">${y===99?'Semua':y+' Tahun'}</button>`).join("");
    const rows = penList.map(x => `<tr><td class="px-4 py-2 font-bold">${x.nama}<div class="text-[11px] font-normal text-slate-500">${x.nip}</div></td><td class="px-4 py-2">${x.jabatan} · ${x.unitPenempatan}</td><td class="px-4 py-2">${x.tglLahir} (${x.bupUsia || 58} thn)</td><td class="px-4 py-2 font-bold text-red-700">${x.bup}</td><td class="px-4 py-2 font-bold">${x.sisaHr<0?'Sudah BUP':x.sisaThn+' tahun lagi'}</td></tr>`).join("");

    box.innerHTML = `<div class="bg-white p-3.5 rounded-xl border flex flex-wrap justify-between items-center gap-2 text-xs"><div class="flex gap-1.5 font-bold">${btns}</div><button onclick="PANDAWA_APP.exportDUKExcel()" class="bg-indigo-700 text-white font-bold px-3.5 py-1.5 rounded-lg cursor-pointer">📊 Unduh DUK PNS (.XLSX)</button></div><div class="bg-white rounded-xl border overflow-x-auto"><table class="w-full text-left text-xs"><thead class="bg-teal-900 text-white"><tr><th class="px-4 py-2">Pegawai & NIP</th><th class="px-4 py-2">Jabatan & Unit Kerja</th><th class="px-4 py-2">Tgl Lahir / BUP</th><th class="px-4 py-2">TMT Pensiun</th><th class="px-4 py-2">Sisa Waktu</th></tr></thead><tbody class="divide-y">${rows || `<tr><td colspan="5" class="p-4 text-center text-slate-500">Tidak ada proyeksi pensiun dalam rentang ini.</td></tr>`}</tbody></table></div>`;
  }
};

// Integrasi Otomatis Warning 4 Layanan ASN (KP, Cuti, Mutasi/Plt, Pensiun BUP) ke Dashboard Utama
PANDAWA_LAYANAN.updateDashboardWarnings = function() {
  const box = document.getElementById("dash-layanan-warnings");
  if (!box || !window.PANDAWA_APP) return;

  const pgw = PANDAWA_APP.state.pegawai;
  const c = PANDAWA_APP.state.cutoffDate;
  const pnsCount = pgw.filter(p => p.statusPegawai === "PNS" || String(p.nip || "").replace(/\D/g, "").length >= 18).length;
  const cutiPending = this.getStore("pandawa_cuti_v1").filter(x => x.status === "Menunggu").length;
  const mutasiPending = this.getStore("pandawa_mutasi_v1").filter(x => x.status !== "SK Terbit").length;
  const pen1Thn = pgw.filter(p => p.tglLahir && PANDAWA_APP.diffDays(PANDAWA_APP.hitungTglBUP(p.tglLahir, p.bupUsia || 58), c) <= 365).length;

  box.innerHTML = `
    <div onclick="switchTab('layanan');PANDAWA_LAYANAN.switchSub('kp')" class="bg-amber-50 border-l-4 border-l-amber-500 border border-amber-200 p-3 rounded-xl cursor-pointer hover:bg-amber-100/70 transition">
      <div class="flex justify-between items-center font-extrabold text-amber-900"><span>⚠️ WARNING KENAIKAN PANGKAT</span><span class="bg-amber-500 text-white px-2 py-0.5 rounded-full">${pnsCount}</span></div>
      <p class="text-[11px] text-amber-800 mt-1">Kandidat PNS siap verifikasi & penerbitan SK KP.</p>
    </div>
    <div onclick="switchTab('layanan');PANDAWA_LAYANAN.switchSub('cuti')" class="bg-sky-50 border-l-4 border-l-sky-600 border border-sky-200 p-3 rounded-xl cursor-pointer hover:bg-sky-100/70 transition">
      <div class="flex justify-between items-center font-extrabold text-sky-900"><span>⚠️ WARNING CUTI & IZIN</span><span class="bg-sky-600 text-white px-2 py-0.5 rounded-full">${cutiPending}</span></div>
      <p class="text-[11px] text-sky-800 mt-1">${cutiPending > 0 ? cutiPending + " pengajuan cuti menunggu persetujuan." : "Semua pengajuan cuti telah diproses."}</p>
    </div>
    <div onclick="switchTab('layanan');PANDAWA_LAYANAN.switchSub('mutasi')" class="bg-purple-50 border-l-4 border-l-purple-600 border border-purple-200 p-3 rounded-xl cursor-pointer hover:bg-purple-100/70 transition">
      <div class="flex justify-between items-center font-extrabold text-purple-900"><span>⚠️ WARNING MUTASI & PLT/PLH</span><span class="bg-purple-600 text-white px-2 py-0.5 rounded-full">${mutasiPending}</span></div>
      <p class="text-[11px] text-purple-800 mt-1">${mutasiPending > 0 ? mutasiPending + " usulan mutasi/Plt belum terbit SK." : "Semua SK mutasi/Plt telah terbit."}</p>
    </div>
    <div onclick="switchTab('layanan');PANDAWA_LAYANAN.switchSub('pensiun')" class="bg-red-50 border-l-4 border-l-red-600 border border-red-200 p-3 rounded-xl cursor-pointer hover:bg-red-100/70 transition">
      <div class="flex justify-between items-center font-extrabold text-red-900"><span>⚠️ WARNING PENSIUN & DUK</span><span class="bg-red-600 text-white px-2 py-0.5 rounded-full">${pen1Thn}</span></div>
      <p class="text-[11px] text-red-800 mt-1">Pegawai memasuki BUP ≤ 1 tahun dari Cut-Off.</p>
    </div>`;
};

const _origRenderAllWarn = PANDAWA_APP.renderAll.bind(PANDAWA_APP);
PANDAWA_APP.renderAll = function() {
  _origRenderAllWarn();
  if (window.PANDAWA_LAYANAN) PANDAWA_LAYANAN.updateDashboardWarnings();
};

// Integrasi Peringatan Layanan ASN (KP, Cuti Menunggu, Mutasi/Plt Belum SK) ke Tabel Radar Peringatan Dini
const _origRenderAllRadar = PANDAWA_APP.renderAll.bind(PANDAWA_APP);
PANDAWA_APP.renderAll = function() {
  _origRenderAllRadar();
  const rb = document.getElementById("radar-table-body");
  const rFilter = document.getElementById("radar-filter-type")?.value || "ALL";
  if (!rb || !window.PANDAWA_LAYANAN) return;

  const extraAlerts = [];
  // 1. Cuti menunggu persetujuan
  PANDAWA_LAYANAN.getStore("pandawa_cuti_v1").filter(x => x.status === "Menunggu").forEach(ct => {
    extraAlerts.push({ type: "CUTI", sisa: 0, nama: ct.nama, sub: `${ct.jenis} (${ct.hari} hr)`, unit: ct.unit, tgl: ct.mulai, action: `switchTab('layanan');PANDAWA_LAYANAN.switchSub('cuti')` });
  });
  // 2. Mutasi / Plt / Plh menunggu penerbitan SK
  PANDAWA_LAYANAN.getStore("pandawa_mutasi_v1").filter(x => x.status !== "SK Terbit").forEach(mt => {
    extraAlerts.push({ type: "MUTASI/PLT", sisa: 0, nama: mt.nama, sub: `${mt.jenis} ➔ ${mt.tujuan}`, unit: mt.asal, tgl: mt.tmt, action: `switchTab('layanan');PANDAWA_LAYANAN.switchSub('mutasi')` });
  });
  // 3. Kandidat Kenaikan Pangkat PNS (TMT >= 4 tahun / mendekati)
  this.state.pegawai.filter(p => (p.statusPegawai === "PNS" || String(p.nip || "").replace(/\D/g, "").length >= 18) && p.tmtCpnsPppk).forEach(p => {
    const dt = this.parseAnyDate ? this.parseAnyDate(p.tmtCpnsPppk) : new Date(p.tmtCpnsPppk);
    const dc = this.parseAnyDate ? this.parseAnyDate(this.state.cutoffDate) : new Date(this.state.cutoffDate);
    if (dt && dc && (dc - dt) / 86400000 >= 1460) {
      extraAlerts.push({ type: "PANGKAT (KP)", sisa: 0, nama: p.nama, sub: `${p.golRuang || "-"} ➔ ${PANDAWA_LAYANAN.nextGolongan(p.golRuang)}`, unit: p.unitPenempatan, tgl: this.state.cutoffDate, action: `switchTab('layanan');PANDAWA_LAYANAN.switchSub('kp')` });
    }
  });

  const combined = [...extraAlerts, ...(window._lastRadarAlerts || [])];
  window._lastRadarAlerts = combined;

  const filtered = combined.filter(a => rFilter === "ALL" || a.type.includes(rFilter));
  rb.innerHTML = filtered.map(a => {
    const btnAct = a.action ? a.action : `PANDAWA_APP.openEditPegawai('${a.id}')`;
    const badgeCls = a.sisa < 0 ? "bg-red-600 text-white" : a.action ? "bg-purple-100 text-purple-900" : "bg-amber-100 text-amber-900";
    const badgeTxt = a.sisa < 0 ? `TERLAMBAT (${Math.abs(a.sisa)} hr)` : a.action ? `${a.type} (MENUNGGU)` : `${a.type} (${a.sisa} hr)`;
    return `<tr class="hover:bg-slate-50"><td class="px-4 py-2 font-bold">${a.nama}<div class="text-xs text-slate-500 font-normal">${a.sub}</div></td><td class="px-4 py-2">${a.unit}</td><td class="px-4 py-2 font-bold">${a.tgl}</td><td class="px-4 py-2"><span class="px-2 py-0.5 rounded-full font-bold ${badgeCls}">${badgeTxt}</span></td><td class="px-4 py-2"><button onclick="${btnAct}" class="bg-teal-700 text-white px-2.5 py-1 rounded font-bold cursor-pointer">Tindak Lanjuti</button></td></tr>`;
  }).join("") || `<tr><td colspan="5" class="p-4 text-center text-slate-500">Tidak ada jadwal jatuh tempo.</td></tr>`;
};
