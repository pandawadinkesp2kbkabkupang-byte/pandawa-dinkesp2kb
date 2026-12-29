window.PANDAWA_APP = {
  state: { pegawai: [], standarABK: [], cutoffDate: "2026-12-31", editingId: null },
  dynamicMode: "ABK",
  dynamicImportState: { headers: [], rows: [] },
  charts: { status: null, abk: null },
  init() {
    const p = localStorage.getItem("pandawa_pegawai_v1"), a = localStorage.getItem("pandawa_abk_v1");
    this.state.pegawai = p ? JSON.parse(p) : [...(window.DEFAULT_PEGAWAI || [])];
    this.state.standarABK = a ? JSON.parse(a) : [...(window.PANDAWA_REF.standarABK || [])];
    this.saveStorage(); this.populateDropdowns(); this.renderAll();
  },
  // Notifikasi lintas-menu: log aktivitas + badge belum dibaca
  pushNotification(area, judul, meta) {
    const list = JSON.parse(localStorage.getItem("pandawa_notif_v1") || "[]");
    list.unshift({ waktu: new Date().toLocaleString("id-ID"), area, judul, meta: meta || "", dibaca: false });
    localStorage.setItem("pandawa_notif_v1", JSON.stringify(list.slice(0, 200)));
    const badge = document.getElementById("notif-badge");
    if (badge) badge.innerText = String(list.filter(x => !x.dibaca).length).slice(0, 2);
  },
  renderNotifications() {
    const box = document.getElementById("notif-feed-box"); if (!box) return;
    const list = JSON.parse(localStorage.getItem("pandawa_notif_v1") || "[]");
    const unread = list.filter(x => !x.dibaca).length;
    const badge = document.getElementById("notif-badge"); if (badge) { badge.innerText = String(unread).slice(0,2); badge.classList.toggle("hidden", unread === 0); }
    box.innerHTML = list.slice(0, 20).map(n => `<div class="p-3 border-b text-xs flex justify-between items-start">${n.dibaca ? "" : '<span class="w-2 h-2 rounded-full bg-red-500 self-start mt-2"></span>'}<div><div class="font-bold">${n.judul}</div><div class="text-[10px] text-slate-500">${n.area} • ${n.meta}</div><div class="text-[10px] text-slate-400">${n.waktu}</div></div></div>`).join("") || `<div class="p-4 text-center text-slate-400 text-xs">Belum ada aktivitas.</div>`;
  },
  saveStorage() {
    localStorage.setItem("pandawa_pegawai_v1", JSON.stringify(this.state.pegawai));
    localStorage.setItem("pandawa_abk_v1", JSON.stringify(this.state.standarABK));
  },
  isDinkesUnit(p) {
    const u = (p.unitPenempatan || "").toLowerCase();
    if (u.includes("labkesda") || u.includes("laboratorium") || u.includes("puskesmas")) return false;
    return p.kategoriUnit === "Dinkes" || window.PANDAWA_REF.unitDinkes.slice(0, 9).includes(p.unitPenempatan);
  },
  normalizeUnitName(raw) {
    if (!raw) return "";
    const clean = String(raw).trim().toLowerCase().replace(/^uptd\s+/i, "").replace(/^puskesmas\s+/i, "");
    const all = [...window.PANDAWA_REF.unitDinkes, ...window.PANDAWA_REF.unitPuskesmas];
    return all.find(u => u.toLowerCase() === String(raw).trim().toLowerCase()) || all.find(u => u.toLowerCase().includes(clean) && clean.length >= 4) || String(raw).trim();
  },
  populateDropdowns() {
    const ref = window.PANDAWA_REF; if (!ref) return;
    const allUnits = [...ref.unitDinkes, ...ref.unitPuskesmas];
    const opts = allUnits.map(u => `<option value="${u}">${u}</option>`).join("");
    ["filter-unit", "abk-filter-unit"].forEach(id => { if (document.getElementById(id)) document.getElementById(id).innerHTML = `<option value="ALL">Semua Unit (36)</option>` + opts; });
    ["inp-unit", "abk-inp-unit"].forEach(id => { if (document.getElementById(id)) document.getElementById(id).innerHTML = opts; });
    if (document.getElementById("list-jabatan") && ref.kamusJabatan) document.getElementById("list-jabatan").innerHTML = ref.kamusJabatan.map(j => `<option value="${j}">`).join("");
    if (document.getElementById("list-golongan") && ref.golonganList) document.getElementById("list-golongan").innerHTML = ref.golonganList.map(g => `<option value="${g.split(" - ")[0]}">${g}</option>`).join("");
    if (document.getElementById("list-unit-asal")) document.getElementById("list-unit-asal").innerHTML = opts;
  },
  addYears(dStr, yrs) { if (!dStr) return ""; const d = new Date(dStr); if (isNaN(d)) return ""; d.setFullYear(d.getFullYear() + yrs); return d.toISOString().split("T")[0]; },
  hitungTglBUP(tgl, u) { if (!tgl) return ""; const d = new Date(tgl); if (isNaN(d)) return ""; d.setFullYear(d.getFullYear() + (+u || 58)); d.setMonth(d.getMonth() + 1, 1); return d.toISOString().split("T")[0]; },
  diffDays(t, b) { const dt = new Date(t), db = new Date(b); return (isNaN(dt) || isNaN(db)) ? 9999 : Math.ceil((dt - db) / 86400000); },
  isTubelAktif(p, c) { return p.tubelMulai && p.tubelSelesai && c >= p.tubelMulai && c <= p.tubelSelesai; },
  formatRp(n) { return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n || 0); },
  renderAll() {
    const cutEl = document.getElementById("cutoff-date"); if (cutEl) this.state.cutoffDate = cutEl.value;
    const c = this.state.cutoffDate, rFilter = document.getElementById("radar-filter-type")?.value || "ALL";
    let kgb = 0, kontrak = 0, strDue = 0; const alerts = [];
    this.state.pegawai.forEach(p => {
      if ((p.statusPegawai === "PNS" || p.statusPegawai === "PPPK") && p.tmtKgbTerakhir && p.statusKgb !== "Ditunda") {
        const next = this.addYears(p.tmtKgbTerakhir, 2), sisa = this.diffDays(next, c);
        if (sisa <= 90) { kgb++; alerts.push({ type: "KGB", sisa, nama: p.nama, sub: p.nip, unit: p.unitPenempatan, tgl: next, id: p.id }); }
      }
      if (p.statusPegawai === "PPPK" && p.kontrakBerakhir) { const sisa = this.diffDays(p.kontrakBerakhir, c); if (sisa <= 180) { kontrak++; alerts.push({ type: "KONTRAK", sisa, nama: p.nama, sub: p.nip, unit: p.unitPenempatan, tgl: p.kontrakBerakhir, id: p.id }); } }
      if (p.strExp) { const sisa = this.diffDays(p.strExp, c); if (sisa <= 90) { strDue++; alerts.push({ type: "STR", sisa, nama: p.nama, sub: p.jabatan, unit: p.unitPenempatan, tgl: p.strExp, id: p.id }); } }
      if (p.statusPegawai === "PNS" && p.tglLahir) { const bup = this.hitungTglBUP(p.tglLahir, p.bupUsia || 58), sisa = this.diffDays(bup, c); if (sisa <= 365) alerts.push({ type: "PENSIUN", sisa, nama: p.nama, sub: p.jabatan, unit: p.unitPenempatan, tgl: bup, id: p.id }); }
    });
    alerts.sort((a, b) => a.sisa - b.sisa); window._lastRadarAlerts = alerts;
    const rb = document.getElementById("radar-table-body");
    if (rb) rb.innerHTML = alerts.filter(a => rFilter === "ALL" || a.type === rFilter).map(a => `<tr class="hover:bg-slate-50"><td class="px-4 py-2 font-bold">${a.nama}<div class="text-xs text-slate-500 font-normal">${a.sub}</div></td><td class="px-4 py-2">${a.unit}</td><td class="px-4 py-2 font-bold">${a.tgl}</td><td class="px-4 py-2"><span class="px-2 py-0.5 rounded-full font-bold ${a.sisa<0?'bg-red-600 text-white':'bg-amber-100 text-amber-900'}">${a.sisa<0?'TERLAMBAT':a.type} (${Math.abs(a.sisa)} hr)</span></td><td class="px-4 py-2"><button onclick="PANDAWA_APP.openEditPegawai('${a.id}')" class="bg-teal-700 text-white px-2.5 py-1 rounded font-bold cursor-pointer">Tindak Lanjuti</button></td></tr>`).join("") || `<tr><td colspan="5" class="p-4 text-center text-slate-500">Tidak ada jadwal jatuh tempo.</td></tr>`;

    const all = this.state.pegawai, dCnt = all.filter(p => this.isDinkesUnit(p)).length, ndCnt = all.length - dCnt;
    if (document.getElementById("stat-total")) document.getElementById("stat-total").innerHTML = `${all.length}<span class="block text-[11px] font-bold text-teal-800 mt-1">Dinkes: ${dCnt} · Non-Dinkes (Lab & PKM): ${ndCnt}</span>`;
    if (document.getElementById("stat-kgb")) document.getElementById("stat-kgb").innerText = kgb;
    if (document.getElementById("stat-kontrak")) document.getElementById("stat-kontrak").innerText = `${strDue} STR / ${kontrak} Ktrk`;
    if (document.getElementById("stat-abk")) document.getElementById("stat-abk").innerText = this.renderPetaJabatan();
    if (document.getElementById("cnt-pgw-all")) document.getElementById("cnt-pgw-all").innerText = all.length;
    if (document.getElementById("cnt-pgw-dinkes")) document.getElementById("cnt-pgw-dinkes").innerText = dCnt;
    if (document.getElementById("cnt-pgw-pkm")) document.getElementById("cnt-pgw-pkm").innerText = ndCnt;
    if (document.getElementById("cnt-keu-split")) document.getElementById("cnt-keu-split").innerText = `Dinas Kesehatan: ${all.filter(p => this.isDinkesUnit(p) && p.statusPegawai !== "Non-ASN").length} ASN | Non-Dinkes (Labkesda & 26 Puskesmas): ${all.filter(p => !this.isDinkesUnit(p) && p.statusPegawai !== "Non-ASN").length} ASN`;
    if (document.getElementById("cnt-abk-split")) document.getElementById("cnt-abk-split").innerText = `SDM Aktif: Dinkes (${dCnt}) · Non-Dinkes / Labkesda & PKM (${ndCnt})`;
    this.renderPegawaiTable(); this.renderKeuanganTable(); this.renderRekapUnit(); this.renderCharts(); this.renderNotifications();
  },
  renderCharts() {
    if (!window.Chart) return;
    const ctxS = document.getElementById("chart-status-pegawai"), ctxA = document.getElementById("chart-abk-gap");
    if (ctxS) { if (this.charts.status) this.charts.status.destroy(); this.charts.status = new Chart(ctxS, { type: "doughnut", data: { labels: ["PNS", "PPPK", "Non-ASN"], datasets: [{ data: [this.state.pegawai.filter(p => p.statusPegawai === "PNS").length, this.state.pegawai.filter(p => p.statusPegawai === "PPPK").length, this.state.pegawai.filter(p => p.statusPegawai === "Non-ASN").length], backgroundColor: ["#0f766e", "#f59e0b", "#64748b"] }] }, options: { responsive: true, maintainAspectRatio: false, cutout: "65%" } }); }
    if (ctxA) { const top = this.state.standarABK.slice(0, 6); if (this.charts.abk) this.charts.abk.destroy(); this.charts.abk = new Chart(ctxA, { type: "bar", data: { labels: top.map(i => i.jabatan.slice(0, 18)), datasets: [{ label: "Eksisting", data: top.map(i => this.state.pegawai.filter(p => p.unitPenempatan === i.unit && p.jabatan.toLowerCase() === i.jabatan.toLowerCase()).length), backgroundColor: "#0d9488" }, { label: "Standar ABK", data: top.map(i => i.kebutuhanABK), backgroundColor: "#cbd5e1" }] }, options: { responsive: true, maintainAspectRatio: false } }); }
  },
  renderRekapUnit() {
    const tb = document.getElementById("rekap-unit-body"); if (!tb) return;
    const kat = document.getElementById("rekap-filter-kat")?.value || "ALL", showEmpty = document.getElementById("rekap-show-empty")?.checked || false;
    let units = [...window.PANDAWA_REF.unitDinkes, ...window.PANDAWA_REF.unitPuskesmas];
    if (kat === "DINKES") units = window.PANDAWA_REF.unitDinkes.slice(0, 9);
    if (kat === "NONDINKES") units = [window.PANDAWA_REF.unitDinkes[9], ...window.PANDAWA_REF.unitPuskesmas];
    let html = "", tPns = 0, tPppk = 0, tNon = 0, tAll = 0;
    units.forEach(u => { const l = this.state.pegawai.filter(p => p.unitPenempatan === u); if (!showEmpty && l.length === 0) return; const pns = l.filter(p => p.statusPegawai === "PNS").length, pppk = l.filter(p => p.statusPegawai === "PPPK").length, non = l.filter(p => p.statusPegawai === "Non-ASN").length; tPns += pns; tPppk += pppk; tNon += non; tAll += l.length; html += `<tr><td class="px-4 py-2 font-semibold">${u}</td><td class="px-4 py-2 text-center">${pns}</td><td class="px-4 py-2 text-center">${pppk}</td><td class="px-4 py-2 text-center">${non}</td><td class="px-4 py-2 text-center font-bold text-teal-800">${l.length}</td></tr>`; });
    tb.innerHTML = html + `<tr class="bg-teal-900 text-white font-bold"><td class="px-4 py-2">TOTAL</td><td class="px-4 py-2 text-center">${tPns}</td><td class="px-4 py-2 text-center">${tPppk}</td><td class="px-4 py-2 text-center">${tNon}</td><td class="px-4 py-2 text-center text-amber-300">${tAll}</td></tr>`;
  },
  filterPegawaiByCluster(c) { window._pgwCluster = c; this.renderPegawaiTable(); },
  renderPegawaiTable() {
    const tb = document.getElementById("pegawai-table-body"); if (!tb) return;
    const u = document.getElementById("filter-unit")?.value || "ALL", q = (document.getElementById("search-pegawai")?.value || "").toLowerCase(), cl = window._pgwCluster || "ALL";
    tb.innerHTML = this.state.pegawai.filter(p => (cl === "ALL" ? true : (cl === "DINKES" ? this.isDinkesUnit(p) : !this.isDinkesUnit(p))) && (u === "ALL" || p.unitPenempatan === u) && (p.nama.toLowerCase().includes(q) || p.nip.includes(q))).map(p => `<tr class="hover:bg-slate-50"><td class="px-4 py-2 font-bold">${p.nama}<div class="text-xs text-slate-500 font-normal">${p.nip}</div></td><td class="px-4 py-2">${p.statusPegawai}</td><td class="px-4 py-2 font-semibold">${p.unitPenempatan}</td><td class="px-4 py-2">${p.jabatan}</td><td class="px-4 py-2">${p.golRuang}</td><td class="px-4 py-2 space-x-2"><button onclick="PANDAWA_APP.openEditPegawai('${p.id}')" class="text-teal-700 font-bold cursor-pointer">Edit</button><button onclick="PANDAWA_APP.deletePegawai('${p.id}')" class="text-red-600 font-bold cursor-pointer">Hapus</button><button onclick="PANDAWA_APP.mutasiSPPTCepat('${p.id}')" class="text-blue-700 font-bold cursor-pointer">SPPT</button></td></tr>`).join("") || `<tr><td colspan="6" class="p-4 text-center text-slate-500">Data tidak ditemukan.</td></tr>`;
  },
  renderKeuanganTable() {
    const tb = document.getElementById("keuangan-table-body"); if (!tb) return;
    tb.innerHTML = this.state.pegawai.filter(p => p.statusPegawai !== "Non-ASN").map(p => `<tr><td class="px-4 py-2 text-xs">${p.tglUpdate}</td><td class="px-4 py-2 font-bold">${p.nama}<div class="text-xs text-slate-500 font-normal">${p.nip}</div></td><td class="px-4 py-2">${p.unitPenempatan}</td><td class="px-4 py-2 text-xs">${p.noSkTerakhir}</td><td class="px-4 py-2 text-xs">${this.formatRp(p.gajiLama)} ➔ <b class="text-teal-700">${this.formatRp(p.gajiBaru)}</b></td><td class="px-4 py-2"><button onclick="PANDAWA_APP.cetakNotaKGB('${p.id}')" class="text-blue-700 font-bold underline cursor-pointer">Cetak Nota</button></td></tr>`).join("") || `<tr><td colspan="6" class="p-4 text-center text-slate-500">Belum ada data ASN.</td></tr>`;
  },
  renderPetaJabatan() {
    const tb = document.getElementById("abk-table-body"); if (!tb) return 0;
    const fUnit = document.getElementById("abk-filter-unit")?.value || "ALL", fStatus = document.getElementById("abk-filter-status")?.value || "ALL", fSearch = (document.getElementById("abk-search-jabatan")?.value || "").toLowerCase();
    let kurang = 0, sEks = 0, sAbk = 0, sRek = 0, sUsul = 0, html = "";
    this.state.standarABK.forEach(i => {
      const eks = this.state.pegawai.filter(p => p.unitPenempatan === i.unit && p.jabatan.toLowerCase() === i.jabatan.toLowerCase()).length, sel = eks - i.kebutuhanABK;
      if (sel < 0) kurang += sel;
      if ((fUnit !== "ALL" && i.unit !== fUnit) || (fSearch && !i.jabatan.toLowerCase().includes(fSearch)) || (fStatus === "KURANG" && sel >= 0) || (fStatus === "LEBIH" && sel <= 0)) return;
      const usul = sel < 0 ? Math.max(0, Math.abs(sel) - (i.rekomKemenkes || 0)) : 0;
      sEks += eks; sAbk += i.kebutuhanABK; sRek += (i.rekomKemenkes || 0); sUsul += usul;
      html += `<tr><td class="px-4 py-2 font-semibold">${i.unit}</td><td class="px-4 py-2">${i.jabatan}</td><td class="px-4 py-2 text-center font-bold">${eks}</td><td class="px-4 py-2 text-center font-bold">${i.kebutuhanABK}</td><td class="px-4 py-2 text-center font-bold ${sel<0?'text-red-600':'text-teal-700'}">${sel}</td><td class="px-4 py-2">Rekom: ${i.rekomKemenkes||0} | Usul: <b>${usul}</b></td><td class="px-4 py-2 space-x-1"><button onclick="PANDAWA_APP.editABKItem('${i.id}')" class="text-teal-700 font-bold cursor-pointer">Edit</button><button onclick="PANDAWA_APP.deleteABKItem('${i.id}')" class="text-red-600 font-bold cursor-pointer">Hapus</button></td></tr>`;
    });
    tb.innerHTML = html || `<tr><td colspan="7" class="p-4 text-center text-slate-500">Tidak ada data Peta Jabatan.</td></tr>`;
    if (document.getElementById("sum-abk-eks")) document.getElementById("sum-abk-eks").innerText = sEks;
    if (document.getElementById("sum-abk-std")) document.getElementById("sum-abk-std").innerText = sAbk;
    if (document.getElementById("sum-abk-rekom")) document.getElementById("sum-abk-rekom").innerText = sRek;
    if (document.getElementById("sum-abk-usul")) document.getElementById("sum-abk-usul").innerText = sUsul;
    return kurang;
  },
  openNewPegawai() { this.state.editingId = null; document.getElementById("form-pegawai").reset(); document.getElementById("pegawai-modal").classList.replace("hidden", "flex"); },
  openEditPegawai(id) { const p = this.state.pegawai.find(x => x.id === id); if (!p) return; this.state.editingId = id; ["nama","nip","status","gol","jabatan","unit","tmt-kgb","gaji-lama","gaji-baru","nosk"].forEach(k => { const map = {nama:p.nama,nip:p.nip,status:p.statusPegawai,gol:p.golRuang,jabatan:p.jabatan,unit:p.unitPenempatan,"tmt-kgb":p.tmtKgbTerakhir,"gaji-lama":p.gajiLama,"gaji-baru":p.gajiBaru,nosk:p.noSkTerakhir}; if(document.getElementById("inp-"+k)) document.getElementById("inp-"+k).value = map[k] ?? ""; }); document.getElementById("pegawai-modal").classList.replace("hidden", "flex"); },
  closeModal() { document.getElementById("pegawai-modal").classList.replace("flex", "hidden"); },
  savePegawai(e) { e.preventDefault(); const g = id => document.getElementById(id)?.value || ""; const payload = { id: this.state.editingId || "PGW-" + Date.now(), nama: g("inp-nama"), nip: g("inp-nip"), nik: g("inp-nik"), tglLahir: g("inp-tgl-lahir"), jenisKelamin: g("inp-jk"), statusPegawai: g("inp-status"), pangkat: g("inp-pangkat"), golRuang: g("inp-gol"), jabatan: g("inp-jabatan"), pendidikan: g("inp-pend"), jurusan: g("inp-jurusan"), tmtCpnsPppk: g("inp-tmt-awal"), tmtKgbTerakhir: g("inp-tmt-kgb"), statusKgb: g("inp-status-kgb") || "Normal", gajiLama: +g("inp-gaji-lama"), gajiBaru: +g("inp-gaji-baru"), noSkTerakhir: g("inp-nosk"), kontrakBerakhir: g("inp-kontrak"), strExp: g("inp-str"), bupUsia: +g("inp-bup") || 58, tubelMulai: g("inp-tubel-mulai"), tubelSelesai: g("inp-tubel-selesai"), spptTanggal: g("inp-sppt-tgl"), spptAsalPuskesmas: g("inp-sppt-asal"), kategoriUnit: g("inp-kategori"), unitPenempatan: g("inp-unit"), tempatBertugas: g("inp-pustu"), keterangan: g("inp-ket"), tglUpdate: new Date().toISOString().split("T")[0] }; if (this.state.editingId) { const i = this.state.pegawai.findIndex(x => x.id === this.state.editingId); this.state.pegawai[i] = payload; } else this.state.pegawai.unshift(payload); this.saveStorage(); this.closeModal(); this.pushNotification("SK & Pegawai", `Simpan: ${payload.nama}`, payload.unitPenempatan); this.renderAll(); },
  deletePegawai(id) { if (confirm("Hapus data?")) { this.state.pegawai = this.state.pegawai.filter(x => x.id !== id); this.saveStorage(); this.renderAll(); } },
  mutasiSPPTCepat(id) { const p = this.state.pegawai.find(x => x.id === id); if (!p) return; const t = prompt(`Unit tujuan SPPT untuk ${p.nama}:`, p.unitPenempatan); if (t && t !== p.unitPenempatan) { p.unitPenempatan = this.normalizeUnitName(t); p.spptTanggal = this.state.cutoffDate; this.saveStorage(); this.pushNotification("Mutasi SPPT", p.nama, p.unitPenempatan); this.renderAll(); } },
  cetakNotaKGB(id) { const p = this.state.pegawai.find(x => x.id === id); if (!p) return; const w = window.open(""); w.document.write(`<h3>NOTA PENGANTAR KGB</h3><p>${p.nama} (${p.nip})<br/>Gaji Baru: ${this.formatRp(p.gajiBaru)}</p><script>window.print()<\/script>`); },
  addStandarABK(e) { e.preventDefault(); const unit = document.getElementById("abk-inp-unit").value, jabatan = document.getElementById("abk-inp-jabatan").value.trim(), kebutuhanABK = +document.getElementById("abk-inp-kebutuhan").value, rekomKemenkes = +document.getElementById("abk-inp-rekom").value || 0; const idx = this.state.standarABK.findIndex(x => x.unit === unit && x.jabatan.toLowerCase() === jabatan.toLowerCase()); if (idx >= 0) Object.assign(this.state.standarABK[idx], { kebutuhanABK, rekomKemenkes }); else this.state.standarABK.push({ id: "abk-" + Date.now(), unit, jabatan, kebutuhanABK, rekomKemenkes }); this.saveStorage(); this.pushNotification("Peta Jabatan", jabatan, unit); this.renderAll(); e.target.reset(); },
  editABKItem(id) { const i = this.state.standarABK.find(x => x.id === id); if (i) { document.getElementById("abk-inp-unit").value = i.unit; document.getElementById("abk-inp-jabatan").value = i.jabatan; document.getElementById("abk-inp-kebutuhan").value = i.kebutuhanABK; document.getElementById("abk-inp-rekom").value = i.rekomKemenkes || 0; } },
  deleteABKItem(id) { if (confirm("Hapus standar ABK?")) { this.state.standarABK = this.state.standarABK.filter(x => x.id !== id); this.saveStorage(); this.renderAll(); } },
  toggleRekapJabatanKabupaten() { const b = document.getElementById("rekap-jabatan-kab-box"); if (!b) return; b.classList.toggle("hidden"); const m = {}; this.state.standarABK.forEach(i => { const k = i.jabatan.trim(); if (!m[k]) m[k] = { j: k, e: 0, s: 0 }; m[k].e += this.state.pegawai.filter(p => p.unitPenempatan === i.unit && p.jabatan.toLowerCase() === k.toLowerCase()).length; m[k].s += i.kebutuhanABK; }); b.innerHTML = Object.values(m).map(r => `<div class="text-xs py-1 border-b">${r.j}: Eksisting <b>${r.e}</b> / ABK <b>${r.s}</b></div>`).join(""); },
  generateRekomendasiRedistribusi() { const b = document.getElementById("redistribusi-box"); if (!b) return; const a = this.state.standarABK.map(i => ({ ...i, sel: this.state.pegawai.filter(p => p.unitPenempatan === i.unit && p.jabatan.toLowerCase() === i.jabatan.toLowerCase()).length - i.kebutuhanABK })); b.innerHTML = a.filter(x => x.sel < 0).map(k => `<div class="p-2 bg-amber-50 rounded text-xs">Kekurangan ${k.jabatan} di <b>${k.unit}</b>: ${Math.abs(k.sel)} orang.</div>`).join("") || "Formasi seimbang."; },
  markAllNotifsRead() { localStorage.setItem("pandawa_notif_v1", JSON.stringify(JSON.parse(localStorage.getItem("pandawa_notif_v1") || "[]").map(x => ({ ...x, dibaca: true })))); this.renderNotifications(); },
  exportNotifExcel() { window.EXPORT_MODULE.exportMultiSheetXLSX([{ sheetName: "Log", title: "LOG NOTIFIKASI", subtitle: "PANDAWA", headers: ["WAKTU", "AREA", "JUDUL"], rows: JSON.parse(localStorage.getItem("pandawa_notif_v1") || "[]").map(n => [n.waktu, n.area, n.judul]) }], "NOTIFIKASI.xlsx"); },
  resetDataSimulasi() { if (confirm("Kosongkan database?")) { this.state.pegawai = []; this.state.standarABK = []; this.saveStorage(); this.renderAll(); } },
  restoreDatabaseJSON(ev) { const f = ev.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { const p = JSON.parse(r.result); if (p.data) { this.state.pegawai = p.data.pegawai || []; this.state.standarABK = p.data.standarABK || []; this.saveStorage(); this.renderAll(); } }; r.readAsText(f); }
};

// Mode Topbar Horizontal Ramping untuk Seluruh 7 Menu (anti flex-row / anti overflow)
window.applyAdaptiveLayout = function(tabName) {
  const app = document.getElementById("app-view");
  if (!app) return;
  const aside = app.querySelector("aside");
  if (aside) aside.className = "bg-teal-950 text-white w-full flex flex-wrap items-center justify-between px-4 py-2.5 gap-2 shadow-md sticky top-0 z-30";
  if (tabName === "dashboard" && window.PANDAWA_APP && PANDAWA_APP.renderCharts) setTimeout(() => PANDAWA_APP.renderCharts(), 80);
};

window.PANDAWA_APP.exportMenuKeuangan = function () {
  const rows = this.state.pegawai.filter(p => p.statusPegawai !== "Non-ASN").map((p, i) => [i + 1, p.nama, p.nip, p.unitPenempatan, p.gajiLama || 0, p.gajiBaru || 0, p.noSkTerakhir || "", p.tglUpdate || ""]);
  window.EXPORT_MODULE.exportMultiSheetXLSX([{ sheetName: "KEUANGAN", title: "REKAP KGB & KEUANGAN", subtitle: "PANDAWA-DINKESP2KB", headers: ["NO", "NAMA", "NIP", "UNIT", "GAJI LAMA", "GAJI BARU", "NO SK", "TGL UPDATE"], rows }], "KEUANGAN_KGB_PANDAWA.xlsx");
};

window.PANDAWA_APP.exportKertasKerjaRenbut = function () {
  const rows = this.state.standarABK.map((i, idx) => [idx + 1, i.unit, i.jabatan, this.state.pegawai.filter(p => p.unitPenempatan === i.unit && p.jabatan.toLowerCase() === i.jabatan.toLowerCase()).length, i.kebutuhanABK, i.rekomKemenkes || 0]);
  window.EXPORT_MODULE.exportMultiSheetXLSX([{ sheetName: "RENBUT", title: "KERTAS KERJA RENBUT & ABK", subtitle: "PANDAWA-DINKESP2KB", headers: ["NO", "UNIT", "JABATAN", "EKSISTING", "ABK", "REKOM KEMENKES"], rows }], "KERTAS_KERJA_RENBUT_PANDAWA.xlsx");
};

window.PANDAWA_APP.confirmUniversalImport = function () { const modal = document.getElementById("mapper-modal"); if (modal) modal.classList.replace("flex", "hidden"); };

window.PANDAWA_APP.openUniversalMapper = function (ev, mode) {
  const f = ev.target.files && ev.target.files[0]; if (!f) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      if (!window.XLSX) { alert("Pustaka Excel belum siap, coba beberapa detik lagi."); return; }
      const wb = window.XLSX.read(reader.result, { type: "array" });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const data = window.XLSX.utils.sheet_to_json(ws, { header: 1, defval: "" });
      if (!data.length) { alert("File kosong."); return; }
      const headers = data[0].map(h => String(h).trim());
      const idxOf = keys => headers.findIndex(h => keys.some(k => h.toLowerCase().includes(k)));
      if (mode === "ABK") {
        const uI = idxOf(["unit", "unit kerja"]), jI = idxOf(["jabatan"]), kI = idxOf(["kebutuhan", "abk"]), rI = idxOf(["rekom", "kemenkes"]);
        data.slice(1).forEach(r => {
          const unit = String(r[uI] ?? "").trim(); const jabatan = String(r[jI] ?? "").trim(); if (!unit || !jabatan) return;
          const kebutuhanABK = Number(r[kI] || 0) || 0, rekomKemenkes = Number(r[rI] || 0) || 0;
          const i = this.state.standarABK.findIndex(x => x.unit === unit && x.jabatan.toLowerCase() === jabatan.toLowerCase());
          if (i >= 0) Object.assign(this.state.standarABK[i], { kebutuhanABK, rekomKemenkes });
          else this.state.standarABK.push({ id: "abk-" + Date.now() + Math.floor(Math.random() * 999), unit, jabatan, kebutuhanABK, rekomKemenkes });
        });
      } else if (mode === "KEUANGAN") {
        const nI = idxOf(["nip"]), glI = idxOf(["gaji lama"]), gbI = idxOf(["gaji baru"]), skI = idxOf(["no sk", "nomor sk", "sk"]);
        data.slice(1).forEach(r => {
          const nip = String(r[nI] ?? "").trim(); if (!nip) return;
          const p = this.state.pegawai.find(x => String(x.nip).trim() === nip); if (!p) return;
          if (glI >= 0 && r[glI]) p.gajiLama = Number(String(r[glI]).replace(/[^0-9]/g, "")) || p.gajiLama;
          if (gbI >= 0 && r[gbI]) p.gajiBaru = Number(String(r[gbI]).replace(/[^0-9]/g, "")) || p.gajiBaru;
          if (skI >= 0 && r[skI]) p.noSkTerakhir = String(r[skI]);
          p.tglUpdate = new Date().toISOString().split("T")[0];
        });
      } else {
        const nI = idxOf(["nama"]), pI = idxOf(["nip"]), uI = idxOf(["unit"]), jI = idxOf(["jabatan"]), sI = idxOf(["status"]);
        data.slice(1).forEach(r => {
          const nama = String(r[nI] ?? "").trim(); if (!nama) return;
          const unit = this.normalizeUnitName(String(r[uI] ?? "").trim());
          this.state.pegawai.unshift({ id: "PGW-IMP-" + Date.now() + Math.floor(Math.random() * 999), nama, nip: String(r[pI] ?? "").trim(), statusPegawai: String(r[sI] ?? "PNS").trim() || "PNS", unitPenempatan: unit, jabatan: String(r[jI] ?? "").trim(), kategoriUnit: unit.includes("Puskesmas") ? "Puskesmas" : (unit.includes("Laboratorium") ? "Labkesda" : "Dinkes"), tglUpdate: new Date().toISOString().split("T")[0] });
        });
      }
      this.saveStorage(); this.renderAll();
      this.pushNotification("Impor Excel", "Impor data " + mode + " berhasil diproses", f.name);
      alert("Impor data " + mode + " berhasil!");
    } catch (err) { alert("Gagal membaca file: " + err.message); }
    if (ev.target) ev.target.value = "";
  };
  reader.readAsArrayBuffer(f);
};

window.PANDAWA_APP.downloadTemplateABK = function () {
  const rows = this.state.standarABK.map(i => [i.unit, i.jabatan, i.kebutuhanABK, i.rekomKemenkes || 0]);
  window.EXPORT_MODULE.exportMultiSheetXLSX([{ sheetName: "TEMPLATE ABK", title: "TEMPLATE IMPOR ABK", subtitle: "PANDAWA-DINKESP2KB", headers: ["UNIT", "JABATAN", "KEBUTUHAN ABK", "REKOM KEMENKES"], rows }], "TEMPLATE_ABK_PANDAWA.xlsx");
};


// Fungsi ekspor multi-sheet & impor dinamis untuk seluruh 7 tab
window.PANDAWA_APP.closePegawaiModal = function () { this.closeModal(); };
window.PANDAWA_APP.logActivity = function (msg) { this.pushNotification("Sistem", String(msg || ""), ""); };

window.PANDAWA_APP.exportMenuDashboard = function () {
  const alerts = window._lastRadarAlerts || [];
  window.EXPORT_MODULE.exportMultiSheetXLSX([{ sheetName: "RADAR DINI", title: "RADAR PERINGATAN DINI", subtitle: "PANDAWA-DINKESP2KB", headers: ["JENIS", "NAMA", "NIP/JABATAN", "UNIT", "TANGGAL", "SISA HARI"], rows: alerts.map(a => [a.type, a.nama, a.sub, a.unit, a.tgl, a.sisa < 0 ? "TERLAMBAT" : a.sisa]) }], "RADAR_DINI_PANDAWA.xlsx");
};

window.PANDAWA_APP.exportMenuPegawai = function () {
  const rows = this.state.pegawai.map((p, i) => [i + 1, p.nama, p.nip, p.statusPegawai, p.unitPenempatan, p.jabatan, p.kategoriUnit]);
  window.EXPORT_MODULE.exportMultiSheetXLSX([{ sheetName: "PEGAWAI", title: "DATA PEGAWAI", subtitle: "PANDAWA-DINKESP2KB", headers: ["NO", "NAMA", "NIP", "STATUS", "UNIT", "JABATAN", "KATEGORI"], rows }], "DATA_PEGAWAI_PANDAWA.xlsx");
};
