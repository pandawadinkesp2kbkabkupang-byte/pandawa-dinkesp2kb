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
        // Mapping untuk struktur Excel Master Pegawai yang baru
        const nI = idxOf(["nama pegawai"]), pI = idxOf(["nip"]), tglLI = idxOf(["tanggal lahir"]), jkI = idxOf(["jenis kelamin"]),
              pangI = idxOf(["pangkat"]), golI = idxOf(["gol.ruang"]), jabI = idxOf(["jabatan"]), pendI = idxOf(["pendidikan"]),
              jurI = idxOf(["jurusan"]), tmtI = idxOf(["tmt cpns"]), tubMI = idxOf(["tanggal mulai"]), tubSI = idxOf(["tanggal selesai"]),
              spptTI = idxOf(["tanggal sppt"]), spptAI = idxOf(["asal puskesmas"]), tempI = idxOf(["tempat bertugas"]), ketI = idxOf(["keterangan"]);
        
        data.slice(2).forEach(r => { // Mulai dari baris ke-3 karena header dua baris
          const nama = String(r[nI] ?? "").trim(); if (!nama) return;
          const unit = this.normalizeUnitName(String(r[tempI] ?? "").trim());
          this.state.pegawai.unshift({
            id: "PGW-IMP-" + Date.now() + Math.floor(Math.random() * 999),
            nama, nip: String(r[pI] ?? "").trim(), tglLahir: String(r[tglLI] ?? "").trim(), jenisKelamin: String(r[jkI] ?? "").trim(),
            pangkat: String(r[pangI] ?? "").trim(), golRuang: String(r[golI] ?? "").trim(), jabatan: String(r[jabI] ?? "").trim(),
            pendidikan: String(r[pendI] ?? "").trim(), jurusan: String(r[jurI] ?? "").trim(), tmtCpnsPppk: String(r[tmtI] ?? "").trim(),
            tubelMulai: String(r[tubMI] ?? "").trim(), tubelSelesai: String(r[tubSI] ?? "").trim(),
            spptTanggal: String(r[spptTI] ?? "").trim(), spptAsalPuskesmas: String(r[spptAI] ?? "").trim(),
            unitPenempatan: unit, tempatBertugas: String(r[tempI] ?? "").trim(), keterangan: String(r[ketI] ?? "").trim(),
            statusPegawai: "PNS", kategoriUnit: unit.includes("Puskesmas") ? "Puskesmas" : (unit.includes("Laboratorium") ? "Labkesda" : "Dinkes"),
            tglUpdate: new Date().toISOString().split("T")[0]
          });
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


PANDAWA_APP.openUniversalMapper = function(ev, mode) {
  const f = ev.target.files[0]; if (!f) return;
  this.dynamicMode = mode;
  const rd = new FileReader();
  rd.onload = e => {
    let rawRows = [];
    if ((f.name.endsWith(".xlsx") || f.name.endsWith(".xls")) && window.XLSX) {
      const wb = window.XLSX.read(new Uint8Array(e.target.result), { type: "array" });
      rawRows = window.XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: "" });
    } else {
      const txt = new TextDecoder().decode(e.target.result);
      const lines = txt.split(/\r?\n/).filter(l => l.trim() !== "");
      const sep = (lines[0].match(/;/g) || []).length > (lines[0].match(/,/g) || []).length ? ";" : ",";
      rawRows = lines.map(l => l.split(sep).map(c => c.replace(/^"|"$/g, "").trim()));
    }
    let hIdx = rawRows.findIndex(r => r.some(c => /nama\s*pegawai|nip|jabatan|tempat\s*bertugas/i.test(String(c))));
    if (hIdx < 0) hIdx = 0;
    const headers = rawRows[hIdx].map(c => String(c).trim());
    const rows = rawRows.slice(hIdx + 1).map(r => r.map(c => String(c).trim())).filter(r => {
      const joined = r.join("");
      if (!joined || /^\d+$/.test(joined)) return false;
      if (r.some(c => /^\(\*/.test(c))) return false;
      return true;
    });
    this.dynamicImportState = { headers, rows };
    const pick = kw => {
      const i = headers.findIndex(h => kw.some(k => h.toLowerCase().includes(k)));
      return `<option value="-1">-- Abaikan --</option>` + headers.map((h, idx) => `<option value="${idx}" ${idx === i ? "selected" : ""}>Kolom ${idx+1}: ${h || "(Kosong)"}</option>`).join("");
    };
    const fb = document.getElementById("universal-mapper-fields");
    if (mode === "PEGAWAI") {
      fb.innerHTML = `<div class="grid grid-cols-2 gap-2 text-xs">
        <div><label class="font-bold">1. Nama Pegawai *</label><select id="m-f1" class="w-full border p-1.5 rounded">${pick(["nama"])}</select></div>
        <div><label class="font-bold">2. NIP / NI PPPK</label><select id="m-f2" class="w-full border p-1.5 rounded">${pick(["nip"])}</select></div>
        <div><label class="font-bold">3. Jabatan *</label><select id="m-f3" class="w-full border p-1.5 rounded">${pick(["jabatan"])}</select></div>
        <div><label class="font-bold">4. Unit / Tempat Bertugas *</label><select id="m-f4" class="w-full border p-1.5 rounded">${pick(["tempat","unit","puskesmas","bidang"])}</select></div>
        <div><label class="font-bold">5. Golongan</label><select id="m-f5" class="w-full border p-1.5 rounded">${pick(["gol","pangkat"])}</select></div>
        <div><label class="font-bold">6. TMT Awal / KGB</label><select id="m-f6" class="w-full border p-1.5 rounded">${pick(["tmt","kgb"])}</select></div>
      </div>`;
    } else if (mode === "ABK") {
      fb.innerHTML = `<div><label class="font-bold">Unit *</label><select id="m-f1" class="w-full border p-2 rounded">${pick(["unit","puskesmas","bidang"])}</select></div><div><label class="font-bold">Jabatan *</label><select id="m-f2" class="w-full border p-2 rounded">${pick(["jabatan"])}</select></div><div><label class="font-bold">Standar ABK</label><select id="m-f3" class="w-full border p-2 rounded">${pick(["abk","kebutuhan"])}</select></div><div><label class="font-bold">Rekom</label><select id="m-f4" class="w-full border p-2 rounded">${pick(["rekom"])}</select></div>`;
    } else {
      fb.innerHTML = `<div><label class="font-bold">NIP *</label><select id="m-f1" class="w-full border p-2 rounded">${pick(["nip"])}</select></div><div><label class="font-bold">Gaji Baru *</label><select id="m-f2" class="w-full border p-2 rounded">${pick(["gaji baru","gaji"])}</select></div><div><label class="font-bold">No SK</label><select id="m-f3" class="w-full border p-2 rounded">${pick(["sk"])}</select></div><div><label class="font-bold">TMT</label><select id="m-f4" class="w-full border p-2 rounded">${pick(["tmt"])}</select></div>`;
    }
    document.getElementById("mapper-preview-info").innerText = "File " + f.name + " terbaca (" + rows.length + " baris data siap masuk).";
    document.getElementById("mapper-modal").classList.replace("hidden", "flex");
    ev.target.value = "";
  };
  rd.readAsArrayBuffer(f);
};

PANDAWA_APP.confirmUniversalImport = function() {
  const rows = this.dynamicImportState.rows;
  let masuk = 0;
  if (this.dynamicMode === "PEGAWAI") {
    const g = id => +(document.getElementById(id)?.value ?? -1);
    const iN = g("m-f1"), iNip = g("m-f2"), iJ = g("m-f3"), iU = g("m-f4"), iG = g("m-f5"), iT = g("m-f6");
    if (iN < 0) return alert("Pilih Kolom Nama Pegawai");
    rows.forEach((r, idx) => {
      const nama = r[iN] || "";
      if (!nama || nama.toUpperCase().includes("NAMA PEGAWAI")) return;
      const nip = iNip >= 0 && r[iNip] ? r[iNip] : "-";
      const uNorm = this.normalizeUnitName(iU >= 0 && r[iU] ? r[iU] : "UPTD Puskesmas Naibonat");
      this.state.pegawai.unshift({
        id: "PGW-" + Date.now() + "-" + idx, nama, nip,
        statusPegawai: nip.replace(/\D/g, "").length >= 18 ? "PNS" : "PPPK",
        golRuang: iG >= 0 && r[iG] ? r[iG] : "-",
        jabatan: iJ >= 0 && r[iJ] ? r[iJ] : "-",
        tmtCpnsPppk: iT >= 0 && r[iT] ? r[iT] : "",
        tmtKgbTerakhir: iT >= 0 && r[iT] ? r[iT] : "",
        kategoriUnit: uNorm.toLowerCase().includes("puskesmas") ? "Puskesmas" : "Dinkes",
        unitPenempatan: uNorm, tglUpdate: new Date().toISOString().split("T")[0]
      });
      masuk++;
    });
  } else if (this.dynamicMode === "ABK") {
    const i1 = +document.getElementById("m-f1").value, i2 = +document.getElementById("m-f2").value, i3 = +document.getElementById("m-f3").value, i4 = +document.getElementById("m-f4").value;
    rows.forEach((r, idx) => {
      if (i1 >= 0 && i2 >= 0 && r[i1] && r[i2]) {
        this.state.standarABK.push({ id: "abk-" + Date.now() + idx, unit: this.normalizeUnitName(r[i1]), jabatan: r[i2], kebutuhanABK: +r[i3] || 0, rekomKemenkes: +r[i4] || 0 });
        masuk++;
      }
    });
  } else {
    const i1 = +document.getElementById("m-f1").value, i2 = +document.getElementById("m-f2").value;
    rows.forEach(r => {
      const p = this.state.pegawai.find(x => x.nip.replace(/\D/g, "") === String(r[i1] || "").replace(/\D/g, ""));
      if (p) { p.gajiLama = p.gajiBaru || p.gajiLama; p.gajiBaru = +String(r[i2]).replace(/\D/g, "") || p.gajiBaru; masuk++; }
    });
  }
  this.saveStorage();
  document.getElementById("mapper-modal").classList.replace("flex", "hidden");
  this.renderAll();
  alert("Berhasil: " + masuk + " data masuk ke tabel.");
};

// Bagian 2: Render 16 Kolom Tabel Master Pegawai Sesuai Excel
PANDAWA_APP.renderPegawaiTable = function() {
  const tb = document.getElementById("pegawai-table-body");
  if (!tb) return;
  const u = document.getElementById("filter-unit")?.value || "ALL";
  const q = (document.getElementById("search-pegawai")?.value || "").toLowerCase();
  const cl = window._pgwCluster || "ALL";
  const filtered = this.state.pegawai.filter(p =>
    (cl === "ALL" ? true : (cl === "DINKES" ? this.isDinkesUnit(p) : !this.isDinkesUnit(p))) &&
    (u === "ALL" || p.unitPenempatan === u) &&
    ((p.nama || "").toLowerCase().includes(q) || (p.nip || "").includes(q))
  );
  tb.innerHTML = filtered.map((p, idx) => {
    const tubel = (p.tubelMulai || p.tubelSelesai) ? `${p.tubelMulai || "-"} s/d ${p.tubelSelesai || "-"}` : "-";
    const sppt = (p.spptTanggal || p.spptAsalPuskesmas) ? `${p.spptTanggal || ""} (${p.spptAsalPuskesmas || "-"})` : "-";
    return `<tr class="hover:bg-slate-50 whitespace-nowrap"><td class="px-3 py-2 text-center">${idx + 1}</td><td class="px-3 py-2 font-bold">${p.nama || "-"}</td><td class="px-3 py-2">${p.tglLahir || "-"}</td><td class="px-3 py-2 text-center">${p.jenisKelamin || "-"}</td><td class="px-3 py-2 font-mono">${p.nip || "-"}</td><td class="px-3 py-2">${p.pangkat || "-"}</td><td class="px-3 py-2 font-semibold">${p.golRuang || "-"}</td><td class="px-3 py-2">${p.jabatan || "-"}</td><td class="px-3 py-2">${p.pendidikan || "-"}</td><td class="px-3 py-2">${p.jurusan || "-"}</td><td class="px-3 py-2">${p.tmtCpnsPppk || p.tmtKgbTerakhir || "-"}</td><td class="px-3 py-2 text-xs">${tubel}</td><td class="px-3 py-2 text-xs">${sppt}</td><td class="px-3 py-2 font-semibold text-teal-800">${p.tempatBertugas || p.unitPenempatan || "-"}</td><td class="px-3 py-2 text-xs">${p.keterangan || p.statusPegawai || "-"}</td><td class="px-3 py-2 space-x-2"><button onclick="PANDAWA_APP.openEditPegawai('${p.id}')" class="text-teal-700 font-bold cursor-pointer">Edit</button><button onclick="PANDAWA_APP.deletePegawai('${p.id}')" class="text-red-600 font-bold cursor-pointer">Hapus</button><button onclick="PANDAWA_APP.mutasiSPPTCepat('${p.id}')" class="text-blue-700 font-bold cursor-pointer">SPPT</button></td></tr>`;
  }).join("") || `<tr><td colspan="16" class="p-4 text-center text-slate-500">Data tidak ditemukan.</td></tr>`;
};

// Bagian 3: Pembaca & Pemeta Otomatis Kolom Excel
PANDAWA_APP.openUniversalMapper = function(ev, mode) {
  const f = ev.target.files[0]; if (!f) return;
  this.dynamicMode = mode;
  const rd = new FileReader();
  rd.onload = e => {
    let rawRows = [];
    if ((f.name.endsWith(".xlsx") || f.name.endsWith(".xls")) && window.XLSX) {
      const wb = window.XLSX.read(new Uint8Array(e.target.result), { type: "array" });
      rawRows = window.XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: "" });
    } else {
      const txt = new TextDecoder().decode(e.target.result);
      const lines = txt.split(/\r?\n/).filter(l => l.trim() !== "");
      const sep = (lines[0].match(/;/g) || []).length > (lines[0].match(/,/g) || []).length ? ";" : ",";
      rawRows = lines.map(l => l.split(sep).map(c => c.replace(/^"|"$/g, "").trim()));
    }
    let hIdx = rawRows.findIndex(r => r.some(c => /nama\s*pegawai|nip|jabatan|tempat\s*bertugas/i.test(String(c))));
    if (hIdx < 0) hIdx = 0;
    const rowMain = rawRows[hIdx].map(c => String(c).trim()), rowSub = (rawRows[hIdx + 1] || []).map(c => String(c).trim());
    const hasSub = rowSub.some(c => /^\(\*|tanggal mulai|asal puskesmas/i.test(c));
    const headers = rowMain.map((h, i) => [h, (hasSub && rowSub[i] && !rowSub[i].startsWith("(*")) ? rowSub[i] : ""].filter(Boolean).join(" - ") || ("Kolom " + (i + 1)));
    const rows = rawRows.slice(hasSub ? hIdx + 2 : hIdx + 1).map(r => r.map(c => String(c).trim())).filter(r => r.join("") && !/^\d+$/.test(r.join("")));
    this.dynamicImportState = { headers, rows };
    const pick = kw => `<option value="-1">-- Abaikan --</option>` + headers.map((h, idx) => `<option value="${idx}" ${idx === headers.findIndex(x => kw.some(k => x.toLowerCase().includes(k))) ? "selected" : ""}>Kolom ${idx+1}: ${h}</option>`).join("");
    const fb = document.getElementById("universal-mapper-fields");
    if (mode === "PEGAWAI") {
      fb.innerHTML = `<div class="grid grid-cols-2 md:grid-cols-3 gap-2 text-xs">
        <div><label class="font-bold">1. Nama *</label><select id="m-f1" class="w-full border p-1 rounded">${pick(["nama pegawai","nama"])}</select></div>
        <div><label class="font-bold">2. Tgl Lahir</label><select id="m-f2" class="w-full border p-1 rounded">${pick(["tanggal lahir","lahir"])}</select></div>
        <div><label class="font-bold">3. JK</label><select id="m-f3" class="w-full border p-1 rounded">${pick(["jenis kelamin","jk"])}</select></div>
        <div><label class="font-bold">4. NIP</label><select id="m-f4" class="w-full border p-1 rounded">${pick(["nip"])}</select></div>
        <div><label class="font-bold">5. Pangkat</label><select id="m-f5" class="w-full border p-1 rounded">${pick(["pangkat"])}</select></div>
        <div><label class="font-bold">6. Gol.Ruang</label><select id="m-f6" class="w-full border p-1 rounded">${pick(["gol.ruang","gol"])}</select></div>
        <div><label class="font-bold">7. Jabatan *</label><select id="m-f7" class="w-full border p-1 rounded">${pick(["jabatan"])}</select></div>
        <div><label class="font-bold">8. Pendidikan</label><select id="m-f8" class="w-full border p-1 rounded">${pick(["pendidikan"])}</select></div>
        <div><label class="font-bold">9. Jurusan</label><select id="m-f9" class="w-full border p-1 rounded">${pick(["jurusan"])}</select></div>
        <div><label class="font-bold">10. TMT Awal</label><select id="m-f10" class="w-full border p-1 rounded">${pick(["tmt"])}</select></div>
        <div><label class="font-bold">11. Tubel Mulai</label><select id="m-f11" class="w-full border p-1 rounded">${pick(["tanggal mulai","mulai"])}</select></div>
        <div><label class="font-bold">12. Tubel Selesai</label><select id="m-f12" class="w-full border p-1 rounded">${pick(["tanggal selesai","selesai"])}</select></div>
        <div><label class="font-bold">13. Tgl SPPT</label><select id="m-f13" class="w-full border p-1 rounded">${pick(["tanggal sppt","sppt"])}</select></div>
        <div><label class="font-bold">14. Asal PKM</label><select id="m-f14" class="w-full border p-1 rounded">${pick(["asal puskesmas","asal"])}</select></div>
        <div><label class="font-bold">15. Tempat Tugas *</label><select id="m-f15" class="w-full border p-1 rounded">${pick(["tempat bertugas","bidang","unit"])}</select></div>
        <div><label class="font-bold">16. Keterangan</label><select id="m-f16" class="w-full border p-1 rounded">${pick(["keterangan"])}</select></div>
      </div>`;
    } else if (mode === "ABK") {
      fb.innerHTML = `<div><label class="font-bold">Unit *</label><select id="m-f1" class="w-full border p-2 rounded">${pick(["unit","puskesmas","bidang"])}</select></div><div><label class="font-bold">Jabatan *</label><select id="m-f2" class="w-full border p-2 rounded">${pick(["jabatan"])}</select></div><div><label class="font-bold">ABK</label><select id="m-f3" class="w-full border p-2 rounded">${pick(["abk","kebutuhan"])}</select></div><div><label class="font-bold">Rekom</label><select id="m-f4" class="w-full border p-2 rounded">${pick(["rekom"])}</select></div>`;
    } else {
      fb.innerHTML = `<div><label class="font-bold">NIP *</label><select id="m-f1" class="w-full border p-2 rounded">${pick(["nip"])}</select></div><div><label class="font-bold">Gaji Baru *</label><select id="m-f2" class="w-full border p-2 rounded">${pick(["gaji baru","gaji"])}</select></div>`;
    }
    document.getElementById("mapper-preview-info").innerText = "File " + f.name + " (" + rows.length + " baris data) siap diimpor.";
    document.getElementById("mapper-modal").classList.replace("hidden", "flex");
    ev.target.value = "";
  };
  rd.readAsArrayBuffer(f);
};

// Bagian 4: Simpan Pemetaan Excel Sesuai 16 Kolom Master Pegawai
PANDAWA_APP.confirmUniversalImport = function() {
  const rows = this.dynamicImportState.rows;
  let masuk = 0;
  if (this.dynamicMode === "PEGAWAI") {
    const val = (r, id) => { const idx = +(document.getElementById(id)?.value ?? -1); return idx >= 0 && r[idx] ? r[idx] : ""; };
    rows.forEach((r, idx) => {
      const nama = val(r, "m-f1");
      if (!nama || nama.toUpperCase().includes("NAMA PEGAWAI")) return;
      const nip = val(r, "m-f4") || "-";
      const tempatRaw = val(r, "m-f15") || "UPTD Puskesmas Naibonat";
      const uNorm = this.normalizeUnitName(tempatRaw);
      this.state.pegawai.unshift({
        id: "PGW-" + Date.now() + "-" + idx, nama, tglLahir: val(r, "m-f2"), jenisKelamin: val(r, "m-f3") || "-", nip,
        statusPegawai: nip.replace(/\D/g, "").length >= 18 ? "PNS" : "PPPK",
        pangkat: val(r, "m-f5") || "-", golRuang: val(r, "m-f6") || "-", jabatan: val(r, "m-f7") || "-",
        pendidikan: val(r, "m-f8") || "-", jurusan: val(r, "m-f9") || "-",
        tmtCpnsPppk: val(r, "m-f10"), tmtKgbTerakhir: val(r, "m-f10"),
        tubelMulai: val(r, "m-f11"), tubelSelesai: val(r, "m-f12"),
        spptTanggal: val(r, "m-f13"), spptAsalPuskesmas: val(r, "m-f14"),
        kategoriUnit: uNorm.toLowerCase().includes("puskesmas") ? "Puskesmas" : "Dinkes",
        unitPenempatan: uNorm, tempatBertugas: tempatRaw, keterangan: val(r, "m-f16"),
        tglUpdate: new Date().toISOString().split("T")[0]
      });
      masuk++;
    });
  } else if (this.dynamicMode === "ABK") {
    const i1 = +document.getElementById("m-f1").value, i2 = +document.getElementById("m-f2").value, i3 = +document.getElementById("m-f3").value, i4 = +document.getElementById("m-f4").value;
    rows.forEach((r, idx) => { if (i1 >= 0 && i2 >= 0 && r[i1] && r[i2]) { this.state.standarABK.push({ id: "abk-" + Date.now() + idx, unit: this.normalizeUnitName(r[i1]), jabatan: r[i2], kebutuhanABK: +r[i3] || 0, rekomKemenkes: +r[i4] || 0 }); masuk++; } });
  } else {
    const i1 = +document.getElementById("m-f1").value, i2 = +document.getElementById("m-f2").value;
    rows.forEach(r => { const p = this.state.pegawai.find(x => x.nip.replace(/\D/g, "") === String(r[i1] || "").replace(/\D/g, "")); if (p) { p.gajiLama = p.gajiBaru || p.gajiLama; p.gajiBaru = +String(r[i2]).replace(/\D/g, "") || p.gajiBaru; masuk++; } });
  }
  this.saveStorage();
  document.getElementById("mapper-modal").classList.replace("flex", "hidden");
  this.renderAll();
  alert("Berhasil: " + masuk + " data masuk sesuai struktur kolom Excel.");
};

// Mesin Dashboard Interaktif Khusus Menu Master Pegawai
PANDAWA_APP.filterPegawaiSub = function(sub) {
  window._pgwSubFilter = sub;
  this.renderPegawaiTable();
};

PANDAWA_APP.updatePegawaiInternalDash = function(baseList) {
  const pns = baseList.filter(p => p.statusPegawai === "PNS").length;
  const pppk = baseList.filter(p => p.statusPegawai === "PPPK").length;
  const non = baseList.filter(p => p.statusPegawai === "Non-ASN").length;
  if (document.getElementById("pgw-dash-asn")) document.getElementById("pgw-dash-asn").innerText = `PNS: ${pns} · PPPK: ${pppk} · Non: ${non}`;

  const s1 = baseList.filter(p => /s1|s2|d\s*iv|d4|prof|dokter|ners/i.test(p.pendidikan || "")).length;
  const d3 = baseList.filter(p => /d\s*iii|d3/i.test(p.pendidikan || "")).length;
  const lain = Math.max(0, baseList.length - s1 - d3);
  if (document.getElementById("pgw-dash-edu")) document.getElementById("pgw-dash-edu").innerText = `S1/Prof: ${s1} · D-III: ${d3} · Lain: ${lain}`;

  const tubel = baseList.filter(p => p.tubelMulai || p.tubelSelesai).length;
  const sppt = baseList.filter(p => p.spptTanggal || p.spptAsalPuskesmas).length;
  const inc = baseList.filter(p => !p.nip || p.nip === "-" || !p.golRuang || p.golRuang === "-" || !p.tglLahir).length;

  if (document.getElementById("pgw-dash-tubel")) document.getElementById("pgw-dash-tubel").innerText = tubel;
  if (document.getElementById("pgw-dash-sppt")) document.getElementById("pgw-dash-sppt").innerText = sppt;
  if (document.getElementById("pgw-dash-inc")) document.getElementById("pgw-dash-inc").innerText = inc;
};

const _origPgwTbl = PANDAWA_APP.renderPegawaiTable.bind(PANDAWA_APP);
PANDAWA_APP.renderPegawaiTable = function() {
  const u = document.getElementById("filter-unit")?.value || "ALL";
  const q = (document.getElementById("search-pegawai")?.value || "").toLowerCase();
  const cl = window._pgwCluster || "ALL";
  const sub = window._pgwSubFilter || "ALL";

  const baseList = this.state.pegawai.filter(p =>
    (cl === "ALL" ? true : (cl === "DINKES" ? this.isDinkesUnit(p) : !this.isDinkesUnit(p))) &&
    (u === "ALL" || p.unitPenempatan === u) &&
    ((p.nama || "").toLowerCase().includes(q) || (p.nip || "").includes(q))
  );
  this.updatePegawaiInternalDash(baseList);

  const tb = document.getElementById("pegawai-table-body");
  if (!tb) return;
  const filtered = baseList.filter(p => {
    if (sub === "TUBEL") return !!(p.tubelMulai || p.tubelSelesai);
    if (sub === "SPPT") return !!(p.spptTanggal || p.spptAsalPuskesmas);
    if (sub === "INCOMPLETE") return !p.nip || p.nip === "-" || !p.golRuang || p.golRuang === "-" || !p.tglLahir;
    return true;
  });

  tb.innerHTML = filtered.map((p, idx) => {
    const tubel = (p.tubelMulai || p.tubelSelesai) ? `${p.tubelMulai || "-"} s/d ${p.tubelSelesai || "-"}` : "-";
    const sppt = (p.spptTanggal || p.spptAsalPuskesmas) ? `${p.spptTanggal || ""} (${p.spptAsalPuskesmas || "-"})` : "-";
    return `<tr class="hover:bg-slate-50 whitespace-nowrap"><td class="px-3 py-2 text-center">${idx + 1}</td><td class="px-3 py-2 font-bold">${p.nama || "-"}</td><td class="px-3 py-2">${p.tglLahir || "-"}</td><td class="px-3 py-2 text-center">${p.jenisKelamin || "-"}</td><td class="px-3 py-2 font-mono">${p.nip || "-"}</td><td class="px-3 py-2">${p.pangkat || "-"}</td><td class="px-3 py-2 font-semibold">${p.golRuang || "-"}</td><td class="px-3 py-2">${p.jabatan || "-"}</td><td class="px-3 py-2">${p.pendidikan || "-"}</td><td class="px-3 py-2">${p.jurusan || "-"}</td><td class="px-3 py-2">${p.tmtCpnsPppk || p.tmtKgbTerakhir || "-"}</td><td class="px-3 py-2 text-xs">${tubel}</td><td class="px-3 py-2 text-xs">${sppt}</td><td class="px-3 py-2 font-semibold text-teal-800">${p.tempatBertugas || p.unitPenempatan || "-"}</td><td class="px-3 py-2 text-xs">${p.keterangan || p.statusPegawai || "-"}</td><td class="px-3 py-2 space-x-2"><button onclick="PANDAWA_APP.openEditPegawai('${p.id}')" class="text-teal-700 font-bold cursor-pointer">Edit</button><button onclick="PANDAWA_APP.deletePegawai('${p.id}')" class="text-red-600 font-bold cursor-pointer">Hapus</button><button onclick="PANDAWA_APP.mutasiSPPTCepat('${p.id}')" class="text-blue-700 font-bold cursor-pointer">SPPT</button></td></tr>`;
  }).join("") || `<tr><td colspan="16" class="p-4 text-center text-slate-500">Data tidak ditemukan.</td></tr>`;
};

// Fitur Canggih Master Pegawai: Anti-Duplikat, Aksi Massal (SPPT/Hapus) & Reset Filter
PANDAWA_APP.resetPegawaiFilters = function() {
  window._pgwCluster = "ALL";
  window._pgwSubFilter = "ALL";
  if (document.getElementById("filter-unit")) document.getElementById("filter-unit").value = "ALL";
  if (document.getElementById("search-pegawai")) document.getElementById("search-pegawai").value = "";
  this.renderPegawaiTable();
};

PANDAWA_APP.deduplicatePegawai = function() {
  const seen = new Set();
  const before = this.state.pegawai.length;
  this.state.pegawai = this.state.pegawai.filter(p => {
    const key = `${(p.nama || "").trim().toLowerCase()}|${(p.nip || "").trim()}|${(p.tglLahir || "").trim()}|${(p.golRuang || "").trim()}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const removed = before - this.state.pegawai.length;
  this.saveStorage();
  this.renderAll();
  alert(removed > 0 ? `Selesai! ${removed} data duplikat berhasil dibersihkan.` : "Tidak ditemukan data duplikat.");
};

PANDAWA_APP.toggleAllPgwCheck = function(master) {
  document.querySelectorAll(".pgw-row-chk").forEach(cb => cb.checked = master.checked);
  this.updateBulkBar();
};

PANDAWA_APP.updateBulkBar = function() {
  const checked = Array.from(document.querySelectorAll(".pgw-row-chk:checked"));
  const bar = document.getElementById("pgw-bulk-bar");
  if (!bar) return;
  bar.classList.toggle("hidden", checked.length === 0);
  if (document.getElementById("pgw-bulk-count")) document.getElementById("pgw-bulk-count").innerText = checked.length;
};

PANDAWA_APP.bulkMutasiSPPT = function() {
  const ids = Array.from(document.querySelectorAll(".pgw-row-chk:checked")).map(c => c.value);
  if (!ids.length) return;
  const tujuan = prompt(`Mutasi SPPT Massal untuk ${ids.length} pegawai terpilih.\nMasukkan Unit / Puskesmas Tujuan:`);
  if (!tujuan || !tujuan.trim()) return;
  const uNorm = this.normalizeUnitName(tujuan);
  this.state.pegawai.forEach(p => {
    if (ids.includes(p.id)) {
      p.spptAsalPuskesmas = p.unitPenempatan;
      p.unitPenempatan = uNorm;
      p.tempatBertugas = tujuan.trim();
      p.spptTanggal = this.state.cutoffDate;
    }
  });
  this.saveStorage();
  this.pushNotification("Mutasi SPPT", `SPPT Massal (${ids.length} Pegawai)`, `Dipindahkan ke ${uNorm}`);
  this.renderAll();
};

PANDAWA_APP.bulkDeletePegawai = function() {
  const ids = Array.from(document.querySelectorAll(".pgw-row-chk:checked")).map(c => c.value);
  if (!ids.length || !confirm(`Hapus permanen ${ids.length} pegawai yang dipilih?`)) return;
  this.state.pegawai = this.state.pegawai.filter(p => !ids.includes(p.id));
  this.saveStorage();
  this.renderAll();
};

PANDAWA_APP.showPegawaiDetail = function(id) {
  const p = this.state.pegawai.find(x => x.id === id);
  if (!p) return;
  const nextKgb = p.tmtKgbTerakhir ? this.addYears(p.tmtKgbTerakhir, 2) : "-";
  const bupTgl = p.tglLahir ? this.hitungTglBUP(p.tglLahir, p.bupUsia || 58) : "-";
  alert(
    `PROFIL LENGKAP PEGAWAI\n` +
    `----------------------------------------\n` +
    `Nama          : ${p.nama}\n` +
    `NIP           : ${p.nip || "-"}\n` +
    `Tgl Lahir / JK: ${p.tglLahir || "-"} (${p.jenisKelamin || "-"})\n` +
    `Pangkat / Gol : ${p.pangkat || "-"} / ${p.golRuang || "-"}\n` +
    `Jabatan       : ${p.jabatan || "-"}\n` +
    `Pendidikan    : ${p.pendidikan || "-"} (${p.jurusan || "-"})\n` +
    `Unit Tugas    : ${p.unitPenempatan} (${p.tempatBertugas || "-"})\n` +
    `TMT Awal/KGB  : ${p.tmtCpnsPppk || "-"} | Estimasi KGB Berikutnya: ${nextKgb}\n` +
    `Estimasi BUP  : ${bupTgl}\n` +
    `Tugas Belajar : ${p.tubelMulai || "-"} s/d ${p.tubelSelesai || "-"}\n` +
    `Riwayat SPPT  : ${p.spptTanggal || "-"} (Asal: ${p.spptAsalPuskesmas || "-"})`
  );
};

PANDAWA_APP.renderPegawaiTable = function() {
  const u = document.getElementById("filter-unit")?.value || "ALL";
  const q = (document.getElementById("search-pegawai")?.value || "").toLowerCase();
  const cl = window._pgwCluster || "ALL";
  const sub = window._pgwSubFilter || "ALL";

  const baseList = this.state.pegawai.filter(p =>
    (cl === "ALL" ? true : (cl === "DINKES" ? this.isDinkesUnit(p) : !this.isDinkesUnit(p))) &&
    (u === "ALL" || p.unitPenempatan === u) &&
    ((p.nama || "").toLowerCase().includes(q) || (p.nip || "").includes(q))
  );
  this.updatePegawaiInternalDash(baseList);

  const tb = document.getElementById("pegawai-table-body");
  if (!tb) return;
  const filtered = baseList.filter(p => {
    if (sub === "TUBEL") return !!(p.tubelMulai || p.tubelSelesai);
    if (sub === "SPPT") return !!(p.spptTanggal || p.spptAsalPuskesmas);
    if (sub === "INCOMPLETE") return !p.nip || p.nip === "-" || !p.golRuang || p.golRuang === "-" || !p.tglLahir;
    return true;
  });

  tb.innerHTML = filtered.map((p, idx) => {
    const tubel = (p.tubelMulai || p.tubelSelesai) ? `${p.tubelMulai || "-"} s/d ${p.tubelSelesai || "-"}` : "-";
    const sppt = (p.spptTanggal || p.spptAsalPuskesmas) ? `${p.spptTanggal || ""} (${p.spptAsalPuskesmas || "-"})` : "-";
    return `<tr class="hover:bg-teal-50/40 whitespace-nowrap">
      <td class="px-3 py-2 text-center"><input type="checkbox" value="${p.id}" onchange="PANDAWA_APP.updateBulkBar()" class="pgw-row-chk" /></td>
      <td class="px-3 py-2 text-center">${idx + 1}</td>
      <td class="px-3 py-2 font-bold text-teal-900 underline cursor-pointer" onclick="PANDAWA_APP.showPegawaiDetail('${p.id}')">${p.nama || "-"}</td>
      <td class="px-3 py-2">${p.tglLahir || "-"}</td>
      <td class="px-3 py-2 text-center">${p.jenisKelamin || "-"}</td>
      <td class="px-3 py-2 font-mono">${p.nip || "-"}</td>
      <td class="px-3 py-2">${p.pangkat || "-"}</td>
      <td class="px-3 py-2 font-semibold">${p.golRuang || "-"}</td>
      <td class="px-3 py-2">${p.jabatan || "-"}</td>
      <td class="px-3 py-2">${p.pendidikan || "-"}</td>
      <td class="px-3 py-2">${p.jurusan || "-"}</td>
      <td class="px-3 py-2">${p.tmtCpnsPppk || p.tmtKgbTerakhir || "-"}</td>
      <td class="px-3 py-2 text-xs">${tubel}</td>
      <td class="px-3 py-2 text-xs">${sppt}</td>
      <td class="px-3 py-2 font-semibold text-teal-800">${p.tempatBertugas || p.unitPenempatan || "-"}</td>
      <td class="px-3 py-2 text-xs">${p.keterangan || p.statusPegawai || "-"}</td>
      <td class="px-3 py-2 space-x-2">
        <button onclick="PANDAWA_APP.openEditPegawai('${p.id}')" class="text-teal-700 font-bold cursor-pointer">Edit</button>
        <button onclick="PANDAWA_APP.deletePegawai('${p.id}')" class="text-red-600 font-bold cursor-pointer">Hapus</button>
        <button onclick="PANDAWA_APP.mutasiSPPTCepat('${p.id}')" class="text-blue-700 font-bold cursor-pointer">SPPT</button>
      </td>
    </tr>`;
  }).join("") || `<tr><td colspan="17" class="p-4 text-center text-slate-500">Data tidak ditemukan.</td></tr>`;
  if (document.getElementById("pgw-check-all")) document.getElementById("pgw-check-all").checked = false;
  this.updateBulkBar();
};

// Mesin Pembaca & Penyelaras Semua Format Tanggal Excel (Serial Excel, DD/MM/YYYY, DD-MM-YYYY, YYYY/MM/DD, Nama Bulan ID/EN)
PANDAWA_APP.normalizeFlexibleDate = function(raw) {
  if (raw === null || raw === undefined) return "";
  const str = String(raw).trim();
  if (!str || str === "-") return "";

  // 1. Jika angka serial tanggal Excel murni (misal: 45123 atau 35207)
  if (/^\d{4,5}(\.\d+)?$/.test(str)) {
    const num = Math.floor(parseFloat(str));
    if (num > 1000 && num < 100000) {
      const utcDays = num - 25569;
      const d = new Date(utcDays * 86400 * 1000);
      if (!isNaN(d)) {
        const dd = String(d.getUTCDate()).padStart(2, "0");
        const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
        const yyyy = d.getUTCFullYear();
        return `${dd}-${mm}-${yyyy}`;
      }
    }
  }

  // 2. Jika format YYYY-MM-DD atau YYYY/MM/DD -> ubah tampilannya rapi DD-MM-YYYY
  const ymd = str.match(/^(\d{4})[\/\-\.](\d{1,2})[\/\-\.](\d{1,2})$/);
  if (ymd) {
    return `${ymd[3].padStart(2, "0")}-${ymd[2].padStart(2, "0")}-${ymd[1]}`;
  }

  // 3. Jika format DD/MM/YYYY atau DD-MM-YYYY atau DD.MM.YYYY
  const dmy = str.match(/^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{2,4})$/);
  if (dmy) {
    const yr = dmy[3].length === 2 ? (parseInt(dmy[3], 10) > 40 ? "19" + dmy[3] : "20" + dmy[3]) : dmy[3];
    return `${dmy[1].padStart(2, "0")}-${dmy[2].padStart(2, "0")}-${yr}`;
  }

  // 4. Jika teks bulan Indonesia/Inggris (misal: "22 MEI 1996" atau "22 Desember 2026")
  const bulanMap = {
    januari: "01", jan: "01", februari: "02", feb: "02", maret: "03", mar: "03",
    april: "04", apr: "04", mei: "05", may: "05", juni: "06", jun: "06",
    juli: "07", jul: "07", agustus: "08", agu: "08", ags: "08", aug: "08",
    september: "09", sep: "09", oktober: "10", okt: "10", oct: "10",
    november: "11", nov: "11", desember: "12", des: "12", dec: "12"
  };
  const txtMatch = str.toLowerCase().match(/^(\d{1,2})[\s\-\/]+([a-z]+)[\s\-\/,]+(\d{2,4})$/);
  if (txtMatch && bulanMap[txtMatch[2]]) {
    const yr = txtMatch[3].length === 2 ? "19" + txtMatch[3] : txtMatch[3];
    return `${txtMatch[1].padStart(2, "0")}-${bulanMap[txtMatch[2]]}-${yr}`;
  }

  return str;
};

// Hubungkan pembaca tanggal fleksibel ke Impor Excel Master Pegawai
const _origConfirmFlexDate = PANDAWA_APP.confirmUniversalImport.bind(PANDAWA_APP);
PANDAWA_APP.confirmUniversalImport = function() {
  if (this.dynamicMode === "PEGAWAI" && this.dynamicImportState && Array.isArray(this.dynamicImportState.rows)) {
    const dateIds = ["m-f2", "m-f10", "m-f11", "m-f12", "m-f13"];
    const colIndexes = dateIds.map(id => +(document.getElementById(id)?.value ?? -1)).filter(i => i >= 0);
    this.dynamicImportState.rows.forEach(r => {
      colIndexes.forEach(ci => {
        if (r[ci] !== undefined && r[ci] !== "") {
          r[ci] = this.normalizeFlexibleDate(r[ci]);
        }
      });
    });
  }
  _origConfirmFlexDate();
};

// Fitur Canggih Master Pegawai Tahap 2: Smart Upsert Impor, Sortir Kolom, Paginasi & Template Excel
PANDAWA_APP.pgwState = { page: 1, pageSize: 25, sortKey: "", sortAsc: true };

PANDAWA_APP.changePgwPageSize = function(sz) { this.pgwState.pageSize = +sz || 25; this.pgwState.page = 1; this.renderPegawaiTable(); };
PANDAWA_APP.stepPgwPage = function(dir) { this.pgwState.page = Math.max(1, this.pgwState.page + dir); this.renderPegawaiTable(); };
PANDAWA_APP.sortPegawaiBy = function(key) {
  if (this.pgwState.sortKey === key) this.pgwState.sortAsc = !this.pgwState.sortAsc;
  else { this.pgwState.sortKey = key; this.pgwState.sortAsc = true; }
  this.renderPegawaiTable();
};

PANDAWA_APP.downloadTemplatePegawai = function() {
  window.EXPORT_MODULE.exportMultiSheetXLSX([{
    sheetName: "Format Pegawai Puskesmas",
    title: "FORMAT PEMUTAKHIRAN DATA PEGAWAI PUSKESMAS & DINKES",
    subtitle: "Isi sesuai kolom di bawah (tanggal bebas format: DD-MM-YYYY atau DD/MM/YYYY)",
    headers: ["NO", "NAMA PEGAWAI", "TANGGAL LAHIR", "JENIS KELAMIN", "NIP", "PANGKAT", "GOL.RUANG", "JABATAN", "PENDIDIKAN", "JURUSAN", "TMT CPNS/PPPK", "TGL MULAI TUBEL", "TGL SELESAI TUBEL", "TANGGAL SPPT", "ASAL PUSKESMAS", "TEMPAT BERTUGAS", "KETERANGAN"],
    rows: [[1, "NAMA PEGAWAI CONTOH", "22-05-1996", "L", "199605222023071001", "Penata Muda", "III/a", "Perawat Ahli Pertama", "S1", "Keperawatan", "01-07-2023", "", "", "", "", "UPTD Puskesmas Naibonat", "PNS"]]
  }], "FORMAT_IMPOR_PEGAWAI_PANDAWA.xlsx");
};

// Upgrade Smart Upsert (Cegah Duplikat NIP/Nama Otomatis Saat Impor Excel Pegawai)
const _origConfirmUpsert = PANDAWA_APP.confirmUniversalImport.bind(PANDAWA_APP);
PANDAWA_APP.confirmUniversalImport = function() {
  if (this.dynamicMode !== "PEGAWAI") return _origConfirmUpsert();
  const rows = this.dynamicImportState.rows;
  const val = (r, id) => { const idx = +(document.getElementById(id)?.value ?? -1); return idx >= 0 && r[idx] !== undefined ? String(r[idx]).trim() : ""; };
  let added = 0, updated = 0;

  rows.forEach((r, idx) => {
    const nama = val(r, "m-f1");
    if (!nama || nama.toUpperCase().includes("NAMA PEGAWAI")) return;
    const tglLahir = this.normalizeFlexibleDate(val(r, "m-f2"));
    const nip = val(r, "m-f4") || "-";
    const nipClean = nip.replace(/\D/g, "");
    const tempatRaw = val(r, "m-f15") || "UPTD Puskesmas Naibonat";
    const uNorm = this.normalizeUnitName(tempatRaw);
    const tmtVal = this.normalizeFlexibleDate(val(r, "m-f10"));

    // Cek apakah pegawai sudah ada (berdasarkan Nama + Tgl Lahir + Golongan atau NIP unik)
    const exIdx = this.state.pegawai.findIndex(p =>
      (p.nama || "").trim().toLowerCase() === nama.toLowerCase() &&
      (p.tglLahir || "") === tglLahir &&
      (nipClean.length >= 8 ? (p.nip || "").replace(/\D/g, "") === nipClean : true)
    );

    const record = {
      id: exIdx >= 0 ? this.state.pegawai[exIdx].id : "PGW-" + Date.now() + "-" + idx,
      nama, tglLahir, jenisKelamin: val(r, "m-f3") || "-", nip,
      statusPegawai: nipClean.length >= 18 ? "PNS" : "PPPK",
      pangkat: val(r, "m-f5") || "-", golRuang: val(r, "m-f6") || "-", jabatan: val(r, "m-f7") || "-",
      pendidikan: val(r, "m-f8") || "-", jurusan: val(r, "m-f9") || "-",
      tmtCpnsPppk: tmtVal, tmtKgbTerakhir: tmtVal,
      tubelMulai: this.normalizeFlexibleDate(val(r, "m-f11")),
      tubelSelesai: this.normalizeFlexibleDate(val(r, "m-f12")),
      spptTanggal: this.normalizeFlexibleDate(val(r, "m-f13")),
      spptAsalPuskesmas: val(r, "m-f14"),
      kategoriUnit: uNorm.toLowerCase().includes("puskesmas") ? "Puskesmas" : "Dinkes",
      unitPenempatan: uNorm, tempatBertugas: tempatRaw, keterangan: val(r, "m-f16"),
      tglUpdate: new Date().toISOString().split("T")[0]
    };

    if (exIdx >= 0) { this.state.pegawai[exIdx] = { ...this.state.pegawai[exIdx], ...record }; updated++; }
    else { this.state.pegawai.unshift(record); added++; }
  });

  this.saveStorage();
  document.getElementById("mapper-modal").classList.replace("flex", "hidden");
  this.renderAll();
  alert(`Impor Selesai!\n• Data Baru: ${added}\n• Data Lama Diperbarui (Anti-Duplikat): ${updated}`);
};

// Perbarui Render Tabel Master Pegawai dengan Paginasi & Sortir
const _origRenderPgwFinal = PANDAWA_APP.renderPegawaiTable.bind(PANDAWA_APP);
PANDAWA_APP.renderPegawaiTable = function() {
  const u = document.getElementById("filter-unit")?.value || "ALL";
  const q = (document.getElementById("search-pegawai")?.value || "").toLowerCase();
  const cl = window._pgwCluster || "ALL";
  const sub = window._pgwSubFilter || "ALL";

  const baseList = this.state.pegawai.filter(p =>
    (cl === "ALL" ? true : (cl === "DINKES" ? this.isDinkesUnit(p) : !this.isDinkesUnit(p))) &&
    (u === "ALL" || p.unitPenempatan === u) &&
    ((p.nama || "").toLowerCase().includes(q) || (p.nip || "").includes(q))
  );
  this.updatePegawaiInternalDash(baseList);

  let filtered = baseList.filter(p => {
    if (sub === "TUBEL") return !!(p.tubelMulai || p.tubelSelesai);
    if (sub === "SPPT") return !!(p.spptTanggal || p.spptAsalPuskesmas);
    if (sub === "INCOMPLETE") return !p.nip || p.nip === "-" || !p.golRuang || p.golRuang === "-" || !p.tglLahir;
    return true;
  });

  if (this.pgwState.sortKey) {
    const k = this.pgwState.sortKey, dir = this.pgwState.sortAsc ? 1 : -1;
    filtered = [...filtered].sort((a, b) => String(a[k] || "").localeCompare(String(b[k] || ""), "id") * dir);
  }

  const totalRows = filtered.length;
  const maxPage = Math.max(1, Math.ceil(totalRows / this.pgwState.pageSize));
  if (this.pgwState.page > maxPage) this.pgwState.page = maxPage;
  const start = (this.pgwState.page - 1) * this.pgwState.pageSize;
  const paged = filtered.slice(start, start + this.pgwState.pageSize);

  if (document.getElementById("pgw-page-info")) {
    document.getElementById("pgw-page-info").innerText = totalRows > 0
      ? `Menampilkan ${start + 1}–${Math.min(start + paged.length, totalRows)} dari ${totalRows} pegawai (Hal ${this.pgwState.page}/${maxPage})`
      : "0 pegawai";
  }

  const tb = document.getElementById("pegawai-table-body");
  if (!tb) return;
  tb.innerHTML = paged.map((p, idx) => {
    const tubel = (p.tubelMulai || p.tubelSelesai) ? `${p.tubelMulai || "-"} s/d ${p.tubelSelesai || "-"}` : "-";
    const sppt = (p.spptTanggal || p.spptAsalPuskesmas) ? `${p.spptTanggal || ""} (${p.spptAsalPuskesmas || "-"})` : "-";
    return `<tr class="hover:bg-teal-50/40 whitespace-nowrap">
      <td class="px-3 py-2 text-center"><input type="checkbox" value="${p.id}" onchange="PANDAWA_APP.updateBulkBar()" class="pgw-row-chk" /></td>
      <td class="px-3 py-2 text-center">${start + idx + 1}</td>
      <td class="px-3 py-2 font-bold text-teal-900 underline cursor-pointer" onclick="PANDAWA_APP.showPegawaiDetail('${p.id}')">${p.nama || "-"}</td>
      <td class="px-3 py-2">${p.tglLahir || "-"}</td>
      <td class="px-3 py-2 text-center">${p.jenisKelamin || "-"}</td>
      <td class="px-3 py-2 font-mono">${p.nip || "-"}</td>
      <td class="px-3 py-2">${p.pangkat || "-"}</td>
      <td class="px-3 py-2 font-semibold">${p.golRuang || "-"}</td>
      <td class="px-3 py-2">${p.jabatan || "-"}</td>
      <td class="px-3 py-2">${p.pendidikan || "-"}</td>
      <td class="px-3 py-2">${p.jurusan || "-"}</td>
      <td class="px-3 py-2">${p.tmtCpnsPppk || p.tmtKgbTerakhir || "-"}</td>
      <td class="px-3 py-2 text-xs">${tubel}</td>
      <td class="px-3 py-2 text-xs">${sppt}</td>
      <td class="px-3 py-2 font-semibold text-teal-800">${p.tempatBertugas || p.unitPenempatan || "-"}</td>
      <td class="px-3 py-2 text-xs">${p.keterangan || p.statusPegawai || "-"}</td>
      <td class="px-3 py-2 space-x-2">
        <button onclick="PANDAWA_APP.openEditPegawai('${p.id}')" class="text-teal-700 font-bold cursor-pointer">Edit</button>
        <button onclick="PANDAWA_APP.deletePegawai('${p.id}')" class="text-red-600 font-bold cursor-pointer">Hapus</button>
        <button onclick="PANDAWA_APP.mutasiSPPTCepat('${p.id}')" class="text-blue-700 font-bold cursor-pointer">SPPT</button>
      </td>
    </tr>`;
  }).join("") || `<tr><td colspan="17" class="p-4 text-center text-slate-500">Data tidak ditemukan.</td></tr>`;
  if (document.getElementById("pgw-check-all")) document.getElementById("pgw-check-all").checked = false;
  this.updateBulkBar();
};

// Superior Interactive Master Pegawai: Modal Profil Mewah, Inline Quick-Edit & Pencarian Multi-Kolom
PANDAWA_APP.showPegawaiDetail = function(id) {
  const p = this.state.pegawai.find(x => x.id === id);
  if (!p) return;
  const nextKgb = p.tmtKgbTerakhir ? this.addYears(p.tmtKgbTerakhir, 2) : "-";
  const bupTgl = p.tglLahir ? this.hitungTglBUP(p.tglLahir, p.bupUsia || 58) : "-";

  document.getElementById("prof-modal-name").innerText = p.nama || "-";
  document.getElementById("prof-modal-body").innerHTML = `
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div class="bg-slate-50 p-3 rounded-xl border"><span class="text-[10px] text-slate-500 font-bold block">NIP / STATUS</span><b class="text-sm font-mono">${p.nip || "-"}</b> <span class="ml-1 bg-teal-100 text-teal-900 px-2 py-0.5 rounded font-bold">${p.statusPegawai || "-"}</span></div>
      <div class="bg-slate-50 p-3 rounded-xl border"><span class="text-[10px] text-slate-500 font-bold block">PANGKAT / GOL. RUANG</span><b class="text-sm">${p.pangkat || "-"} (${p.golRuang || "-"})</b></div>
      <div class="bg-slate-50 p-3 rounded-xl border"><span class="text-[10px] text-slate-500 font-bold block">JABATAN & PENDIDIKAN</span><b>${p.jabatan || "-"}</b><span class="block text-slate-600 mt-0.5">${p.pendidikan || "-"} • ${p.jurusan || "-"}</span></div>
      <div class="bg-slate-50 p-3 rounded-xl border"><span class="text-[10px] text-slate-500 font-bold block">TEMPAT BERTUGAS</span><b class="text-teal-800">${p.tempatBertugas || p.unitPenempatan || "-"}</b><span class="block text-slate-500 mt-0.5">Tgl Lahir: ${p.tglLahir || "-"} (${p.jenisKelamin || "-"})</span></div>
    </div>
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
      <div class="bg-amber-50/80 border border-amber-200 p-3 rounded-xl"><span class="text-[10px] font-extrabold text-amber-900 block">PROYEKSI KGB & PENSIUN BUP</span><p class="mt-1">TMT Awal/KGB: <b>${p.tmtCpnsPppk || "-"}</b><br/>Estimasi KGB Berikutnya: <b class="text-teal-800">${nextKgb}</b><br/>Estimasi Pensiun BUP: <b class="text-red-700">${bupTgl}</b></p></div>
      <div class="bg-sky-50/80 border border-sky-200 p-3 rounded-xl"><span class="text-[10px] font-extrabold text-sky-900 block">RIWAYAT TUGAS BELAJAR & SPPT</span><p class="mt-1">Tugas Belajar: <b>${p.tubelMulai || "-"} s/d ${p.tubelSelesai || "-"}</b><br/>Tgl SPPT: <b>${p.spptTanggal || "-"}</b> (Asal: ${p.spptAsalPuskesmas || "-"})</p></div>
    </div>`;

  document.getElementById("prof-btn-edit").onclick = () => {
    document.getElementById("pgw-profile-modal").classList.replace("flex", "hidden");
    this.openEditPegawai(p.id);
  };
  document.getElementById("prof-btn-print").onclick = () => {
    const w = window.open("", "_blank");
    w.document.write(`<html><body style="font-family:Arial,sans-serif;padding:28px;line-height:1.6;"><h3>PEMERINTAH KABUPATEN KUPANG<br/>DINAS KESEHATAN, PENGENDALIAN PENDUDUK DAN KB</h3><hr/><h4>BIODATA KEPEGAWAIAN</h4><p><b>Nama:</b> ${p.nama}<br/><b>NIP:</b> ${p.nip}<br/><b>Tgl Lahir / JK:</b> ${p.tglLahir || "-"} / ${p.jenisKelamin || "-"}<br/><b>Pangkat / Gol:</b> ${p.pangkat || "-"} / ${p.golRuang || "-"}<br/><b>Jabatan:</b> ${p.jabatan || "-"}<br/><b>Pendidikan / Jurusan:</b> ${p.pendidikan || "-"} / ${p.jurusan || "-"}<br/><b>Unit Tugas:</b> ${p.tempatBertugas || p.unitPenempatan}<br/><b>Estimasi KGB Berikutnya:</b> ${nextKgb}<br/><b>Estimasi Pensiun BUP:</b> ${bupTgl}</p><script>window.print()<\/script></body></html>`);
    w.document.close();
  };
  document.getElementById("pgw-profile-modal").classList.replace("hidden", "flex");
};

PANDAWA_APP.inlineQuickEdit = function(id, field) {
  const p = this.state.pegawai.find(x => x.id === id);
  if (!p) return;
  const label = field === "jabatan" ? "Jabatan" : "Tempat Bertugas / Unit";
  const baru = prompt(`Edit Cepat ${label} untuk ${p.nama}:`, p[field] || p.unitPenempatan || "");
  if (baru === null || !baru.trim()) return;
  if (field === "jabatan") {
    p.jabatan = baru.trim();
  } else {
    p.tempatBertugas = baru.trim();
    p.unitPenempatan = this.normalizeUnitName(baru.trim());
  }
  p.tglUpdate = new Date().toISOString().split("T")[0];
  this.saveStorage();
  this.pushNotification("Master Pegawai", `Edit Cepat ${label}: ${p.nama}`, baru.trim());
  this.renderAll();
};

PANDAWA_APP.renderPegawaiTable = function() {
  const u = document.getElementById("filter-unit")?.value || "ALL";
  const q = (document.getElementById("search-pegawai")?.value || "").toLowerCase().trim();
  const cl = window._pgwCluster || "ALL";
  const sub = window._pgwSubFilter || "ALL";

  const baseList = this.state.pegawai.filter(p => {
    const matchCluster = cl === "ALL" ? true : (cl === "DINKES" ? this.isDinkesUnit(p) : !this.isDinkesUnit(p));
    const matchUnit = u === "ALL" || p.unitPenempatan === u;
    const blob = `${p.nama} ${p.nip} ${p.jabatan} ${p.golRuang} ${p.jurusan} ${p.tempatBertugas} ${p.unitPenempatan}`.toLowerCase();
    return matchCluster && matchUnit && (!q || blob.includes(q));
  });
  this.updatePegawaiInternalDash(baseList);

  let filtered = baseList.filter(p => {
    if (sub === "TUBEL") return !!(p.tubelMulai || p.tubelSelesai);
    if (sub === "SPPT") return !!(p.spptTanggal || p.spptAsalPuskesmas);
    if (sub === "INCOMPLETE") return !p.nip || p.nip === "-" || !p.golRuang || p.golRuang === "-" || !p.tglLahir;
    return true;
  });

  if (this.pgwState.sortKey) {
    const k = this.pgwState.sortKey, dir = this.pgwState.sortAsc ? 1 : -1;
    filtered = [...filtered].sort((a, b) => String(a[k] || "").localeCompare(String(b[k] || ""), "id") * dir);
  }

  const totalRows = filtered.length;
  const maxPage = Math.max(1, Math.ceil(totalRows / this.pgwState.pageSize));
  if (this.pgwState.page > maxPage) this.pgwState.page = maxPage;
  const start = (this.pgwState.page - 1) * this.pgwState.pageSize;
  const paged = filtered.slice(start, start + this.pgwState.pageSize);

  if (document.getElementById("pgw-page-info")) {
    document.getElementById("pgw-page-info").innerText = totalRows > 0
      ? `Menampilkan ${start + 1}–${Math.min(start + paged.length, totalRows)} dari ${totalRows} pegawai (Hal ${this.pgwState.page}/${maxPage})`
      : "0 pegawai";
  }

  const tb = document.getElementById("pegawai-table-body");
  if (!tb) return;
  tb.innerHTML = paged.map((p, idx) => {
    const tubel = (p.tubelMulai || p.tubelSelesai) ? `${p.tubelMulai || "-"} s/d ${p.tubelSelesai || "-"}` : "-";
    const sppt = (p.spptTanggal || p.spptAsalPuskesmas) ? `${p.spptTanggal || ""} (${p.spptAsalPuskesmas || "-"})` : "-";
    return `<tr class="hover:bg-teal-50/50 whitespace-nowrap transition">
      <td class="px-3 py-2 text-center"><input type="checkbox" value="${p.id}" onchange="PANDAWA_APP.updateBulkBar()" class="pgw-row-chk" /></td>
      <td class="px-3 py-2 text-center">${start + idx + 1}</td>
      <td class="px-3 py-2 font-bold text-teal-900 underline cursor-pointer" title="Klik untuk lihat Kartu Profil Lengkap" onclick="PANDAWA_APP.showPegawaiDetail('${p.id}')">${p.nama || "-"}</td>
      <td class="px-3 py-2">${p.tglLahir || "-"}</td>
      <td class="px-3 py-2 text-center">${p.jenisKelamin || "-"}</td>
      <td class="px-3 py-2 font-mono">${p.nip || "-"}</td>
      <td class="px-3 py-2">${p.pangkat || "-"}</td>
      <td class="px-3 py-2 font-semibold">${p.golRuang || "-"}</td>
      <td class="px-3 py-2 cursor-pointer hover:bg-amber-50" title="Klik ganda untuk edit cepat Jabatan" ondblclick="PANDAWA_APP.inlineQuickEdit('${p.id}','jabatan')">${p.jabatan || "-"}</td>
      <td class="px-3 py-2">${p.pendidikan || "-"}</td>
      <td class="px-3 py-2">${p.jurusan || "-"}</td>
      <td class="px-3 py-2">${p.tmtCpnsPppk || p.tmtKgbTerakhir || "-"}</td>
      <td class="px-3 py-2 text-xs">${tubel}</td>
      <td class="px-3 py-2 text-xs">${sppt}</td>
      <td class="px-3 py-2 font-semibold text-teal-800 cursor-pointer hover:bg-amber-50" title="Klik ganda untuk edit cepat Tempat Bertugas" ondblclick="PANDAWA_APP.inlineQuickEdit('${p.id}','tempatBertugas')">${p.tempatBertugas || p.unitPenempatan || "-"}</td>
      <td class="px-3 py-2 text-xs">${p.keterangan || p.statusPegawai || "-"}</td>
      <td class="px-3 py-2 space-x-2">
        <button onclick="PANDAWA_APP.openEditPegawai('${p.id}')" class="text-teal-700 font-bold cursor-pointer">Edit</button>
        <button onclick="PANDAWA_APP.deletePegawai('${p.id}')" class="text-red-600 font-bold cursor-pointer">Hapus</button>
        <button onclick="PANDAWA_APP.mutasiSPPTCepat('${p.id}')" class="text-blue-700 font-bold cursor-pointer">SPPT</button>
      </td>
    </tr>`;
  }).join("") || `<tr><td colspan="17" class="p-4 text-center text-slate-500">Data tidak ditemukan.</td></tr>`;
  if (document.getElementById("pgw-check-all")) document.getElementById("pgw-check-all").checked = false;
  this.updateBulkBar();
};

// Penyelarasan 100% Struktur File Format & Hasil Ekspor Master Pegawai Sesuai File Asli Impor
PANDAWA_APP._buildPegawaiExcelSheet = function(sheetName, titleText, listData) {
  const wb = window.XLSX.utils.book_new();
  const aoa = [
    [titleText],
    [],
    ["NO", "NAMA PEGAWAI", "TANGGAL LAHIR", "JENIS KELAMIN", "NIP", "PANGKAT", "GOL.RUANG", "JABATAN", "PENDIDIKAN", "JURUSAN", "TMT CPNS/ AWAL BERTUGAS (PPPK)", "TUGAS BELAJAR", "", "SPPT", "", "TEMPAT BERTUGAS", "KETERANGAN"],
    ["", "", "", "", "", "(*SESUAI SK TERAKHIR)", "(*SESUAI SK TERAKHIR)", "(*SESUAI SK TERAKHIR)", "*JENJANG PENDIDIKAN (D III, S1, dst)", "(*KEBIDANAN, KEPERAWATAN DLL)", "(*TULIS TANGGAL)", "TANGGAL MULAI", "TANGGAL SELESAI", "TANGGAL SPPT", "ASAL PUSKESMAS", "*TULIS NAMA PUSKESMAS/PUSTU", ""]
  ];

  listData.forEach((p, idx) => {
    aoa.push([
      idx + 1,
      p.nama || "",
      p.tglLahir || "",
      p.jenisKelamin || "",
      p.nip || "",
      p.pangkat || "",
      p.golRuang || "",
      p.jabatan || "",
      p.pendidikan || "",
      p.jurusan || "",
      p.tmtCpnsPppk || p.tmtKgbTerakhir || "",
      p.tubelMulai || "",
      p.tubelSelesai || "",
      p.spptTanggal || "",
      p.spptAsalPuskesmas || "",
      p.tempatBertugas || p.unitPenempatan || "",
      p.keterangan || p.statusPegawai || ""
    ]);
  });

  const ws = window.XLSX.utils.aoa_to_sheet(aoa);
  ws["!merges"] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 16 } },
    { s: { r: 2, c: 11 }, e: { r: 2, c: 12 } },
    { s: { r: 2, c: 13 }, e: { r: 2, c: 14 } }
  ];
  ws["!cols"] = [
    { wch: 5 }, { wch: 28 }, { wch: 15 }, { wch: 8 }, { wch: 22 }, { wch: 18 }, { wch: 12 },
    { wch: 26 }, { wch: 14 }, { wch: 18 }, { wch: 16 }, { wch: 15 }, { wch: 15 },
    { wch: 15 }, { wch: 20 }, { wch: 26 }, { wch: 20 }
  ];
  window.XLSX.utils.book_append_sheet(wb, ws, sheetName);
  return wb;
};

PANDAWA_APP.downloadTemplatePegawai = function() {
  if (!window.XLSX) return alert("Pustaka Excel belum siap.");
  const sample = [{
    nama: "NAMA PEGAWAI CONTOH", tglLahir: "22-05-1996", jenisKelamin: "L", nip: "199605222023071001",
    pangkat: "Penata Muda", golRuang: "III/a", jabatan: "Perawat Ahli Pertama", pendidikan: "S1",
    jurusan: "Keperawatan", tmtCpnsPppk: "01-07-2023", tubelMulai: "", tubelSelesai: "",
    spptTanggal: "", spptAsalPuskesmas: "", tempatBertugas: "NAIBONAT", keterangan: "PNS"
  }];
  const wb = this._buildPegawaiExcelSheet("UPDATE DATA PEGAWAI", "UPDATE DATA PEGAWAI PUSKESMAS .......", sample);
  window.XLSX.writeFile(wb, "FORMAT_UPDATE_DATA_PEGAWAI_PANDAWA.xlsx");
};

PANDAWA_APP.exportMenuPegawai = function() {
  if (!window.XLSX) return alert("Pustaka Excel belum siap.");
  const u = document.getElementById("filter-unit")?.value || "ALL";
  const q = (document.getElementById("search-pegawai")?.value || "").toLowerCase().trim();
  const cl = window._pgwCluster || "ALL";

  const exportList = this.state.pegawai.filter(p => {
    const matchCluster = cl === "ALL" ? true : (cl === "DINKES" ? this.isDinkesUnit(p) : !this.isDinkesUnit(p));
    const matchUnit = u === "ALL" || p.unitPenempatan === u;
    const blob = `${p.nama} ${p.nip} ${p.jabatan} ${p.golRuang} ${p.jurusan} ${p.tempatBertugas} ${p.unitPenempatan}`.toLowerCase();
    return matchCluster && matchUnit && (!q || blob.includes(q));
  });

  const labelUnit = u !== "ALL" ? u.toUpperCase() : "DINAS KESEHATAN & PUSKESMAS KAB. KUPANG";
  const wb = this._buildPegawaiExcelSheet("DATA PEGAWAI", `UPDATE DATA PEGAWAI ${labelUnit}`, exportList);
  window.XLSX.writeFile(wb, `UPDATE_DATA_PEGAWAI_PANDAWA_${this.state.cutoffDate}.xlsx`);
};

// Wajib Sama 100%: File Hasil Ekspor & Template Excel Master Pegawai Identik dengan File Impor Asli
PANDAWA_APP._buildPegawaiExcelSheet = function(sheetName, titleText, listData) {
  const wb = window.XLSX.utils.book_new();
  const savedTitle = localStorage.getItem("pandawa_last_pgw_title");
  const finalTitle = titleText || savedTitle || "UPDATE DATA PEGAWAI PUSKESMAS .......";

  const aoa = [
    [finalTitle],
    ["", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", ""],
    ["NO", "NAMA PEGAWAI", "TANGGAL LAHIR", "JENIS KELAMIN", "NIP", "PANGKAT", "GOL.RUANG", "JABATAN", "PENDIDIKAN", "JURUSAN", "TMT CPNS/ AWAL BERTUGAS (PPPK)", "TUGAS BELAJAR", "", "SPPT", "", "TEMPAT BERTUGAS ", "KETERANGAN "],
    ["", "", "", "", "", "(*SESUAI SK TERAKHIR)", "(*SESUAI SK TERAKHIR)", "(*SESUAI SK TERAKHIR)", "*JENJANG PENDIDIKAN (D III, S1, dst)", "(*KEBIDANAN, KEPERAWATAN DLL)", "(*TULIS TANGGAL)", "TANGGAL MULAI", "TANGGAL SELESAI", "TANGGAL SPPT", "ASAL PUSKESMAS", "*TULIS NAMA PUSKESMAS/PUSTU", ""]
  ];

  listData.forEach((p, idx) => {
    aoa.push([
      idx + 1,
      p.nama || "",
      p.tglLahir || "",
      p.jenisKelamin || "",
      p.nip || "",
      p.pangkat || "",
      p.golRuang || "",
      p.jabatan || "",
      p.pendidikan || "",
      p.jurusan || "",
      p.tmtCpnsPppk || p.tmtKgbTerakhir || "",
      p.tubelMulai || "",
      p.tubelSelesai || "",
      p.spptTanggal || "",
      p.spptAsalPuskesmas || "",
      p.tempatBertugas || p.unitPenempatan || "",
      p.keterangan || p.statusPegawai || ""
    ]);
  });

  const ws = window.XLSX.utils.aoa_to_sheet(aoa);
  ws["!merges"] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 16 } },
    { s: { r: 2, c: 11 }, e: { r: 2, c: 12 } },
    { s: { r: 2, c: 13 }, e: { r: 2, c: 14 } }
  ];
  ws["!cols"] = [
    { wch: 5 }, { wch: 28 }, { wch: 15 }, { wch: 12 }, { wch: 22 }, { wch: 18 }, { wch: 12 },
    { wch: 26 }, { wch: 16 }, { wch: 20 }, { wch: 18 }, { wch: 15 }, { wch: 15 },
    { wch: 15 }, { wch: 20 }, { wch: 26 }, { wch: 20 }
  ];
  window.XLSX.utils.book_append_sheet(wb, ws, sheetName);
  return wb;
};

PANDAWA_APP.downloadTemplatePegawai = function() {
  if (!window.XLSX) return alert("Pustaka Excel belum siap.");
  const sample = [{
    nama: "CONTOH NAMA PEGAWAI", tglLahir: "22-05-1996", jenisKelamin: "L", nip: "198902302017061002",
    pangkat: "Penata Muda", golRuang: "3A", jabatan: "PERAWAT", pendidikan: "S1",
    jurusan: "PERAWAT", tmtCpnsPppk: "01-07-2023", tubelMulai: "", tubelSelesai: "",
    spptTanggal: "", spptAsalPuskesmas: "", tempatBertugas: "NAIBONAT", keterangan: "PNS"
  }];
  const wb = this._buildPegawaiExcelSheet("Sheet1", "UPDATE DATA PEGAWAI PUSKESMAS .......", sample);
  window.XLSX.writeFile(wb, "TEMPLATE_UPDATE_DATA_PEGAWAI_PANDAWA.xlsx");
};

PANDAWA_APP.exportMenuPegawai = function() {
  if (!window.XLSX) return alert("Pustaka Excel belum siap.");
  const u = document.getElementById("filter-unit")?.value || "ALL";
  const q = (document.getElementById("search-pegawai")?.value || "").toLowerCase().trim();
  const cl = window._pgwCluster || "ALL";

  const exportList = this.state.pegawai.filter(p => {
    const matchCluster = cl === "ALL" ? true : (cl === "DINKES" ? this.isDinkesUnit(p) : !this.isDinkesUnit(p));
    const matchUnit = u === "ALL" || p.unitPenempatan === u;
    const blob = `${p.nama} ${p.nip} ${p.jabatan} ${p.golRuang} ${p.jurusan} ${p.tempatBertugas} ${p.unitPenempatan}`.toLowerCase();
    return matchCluster && matchUnit && (!q || blob.includes(q));
  });

  const titleUnit = u !== "ALL" ? `UPDATE DATA PEGAWAI ${u.toUpperCase()}` : "UPDATE DATA PEGAWAI PUSKESMAS .......";
  const wb = this._buildPegawaiExcelSheet("Sheet1", titleUnit, exportList);
  window.XLSX.writeFile(wb, `UPDATE_DATA_PEGAWAI_PANDAWA_${this.state.cutoffDate}.xlsx`);
};

// Finalisasi Master Pegawai: Sinkronisasi Penuh Form Edit 16 Kolom & Lencana Visual Tubel/SPPT
PANDAWA_APP.openEditPegawai = function(id) {
  const p = this.state.pegawai.find(x => x.id === id);
  if (!p) return;
  this.state.editingId = id;
  if (document.getElementById("modal-title")) document.getElementById("modal-title").innerText = `Perbarui Data Pegawai: ${p.nama}`;

  const map = {
    "inp-nama": p.nama, "inp-nip": p.nip, "inp-nik": p.nik, "inp-tgl-lahir": p.tglLahir,
    "inp-jk": p.jenisKelamin, "inp-status": p.statusPegawai, "inp-pangkat": p.pangkat,
    "inp-gol": p.golRuang, "inp-jabatan": p.jabatan, "inp-pend": p.pendidikan,
    "inp-jurusan": p.jurusan, "inp-tmt-awal": p.tmtCpnsPppk, "inp-tmt-kgb": p.tmtKgbTerakhir,
    "inp-status-kgb": p.statusKgb || "Normal", "inp-gaji-lama": p.gajiLama || 0,
    "inp-gaji-baru": p.gajiBaru || 0, "inp-nosk": p.noSkTerakhir,
    "inp-kontrak": p.kontrakBerakhir, "inp-str": p.strExp, "inp-bup": p.bupUsia || 58,
    "inp-tubel-mulai": p.tubelMulai, "inp-tubel-selesai": p.tubelSelesai,
    "inp-sppt-tgl": p.spptTanggal, "inp-sppt-asal": p.spptAsalPuskesmas,
    "inp-kategori": p.kategoriUnit, "inp-unit": p.unitPenempatan,
    "inp-pustu": p.tempatBertugas, "inp-ket": p.keterangan
  };
  Object.entries(map).forEach(([k, v]) => {
    const el = document.getElementById(k);
    if (el) el.value = v ?? "";
  });
  document.getElementById("pegawai-modal").classList.replace("hidden", "flex");
};

const _origRenderPgwBadge = PANDAWA_APP.renderPegawaiTable.bind(PANDAWA_APP);
PANDAWA_APP.renderPegawaiTable = function() {
  _origRenderPgwBadge();
  const tb = document.getElementById("pegawai-table-body");
  if (!tb) return;
  tb.querySelectorAll("tr").forEach(tr => {
    const cells = tr.querySelectorAll("td");
    if (cells.length < 15) return;
    if (cells[12].innerText.trim() !== "-") {
      cells[12].innerHTML = `<span class="bg-purple-100 text-purple-900 font-bold px-2 py-0.5 rounded-full">${cells[12].innerText}</span>`;
    }
    if (cells[13].innerText.trim() !== "-") {
      cells[13].innerHTML = `<span class="bg-sky-100 text-sky-900 font-bold px-2 py-0.5 rounded-full">${cells[13].innerText}</span>`;
    }
  });
};

// Penyempurnaan Final Peta Jabatan & Renbut: Integrasi Penuh dengan Seluruh Data Master Pegawai
PANDAWA_APP.parseAnyDate = function(str) {
  if (!str) return null;
  const s = String(str).trim();
  const dmy = s.match(/^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{4})$/);
  if (dmy) return new Date(`${dmy[3]}-${dmy[2].padStart(2,"0")}-${dmy[1].padStart(2,"0")}T00:00:00`);
  const ymd = s.match(/^(\d{4})[\/\-\.](\d{1,2})[\/\-\.](\d{1,2})$/);
  if (ymd) return new Date(`${ymd[1]}-${ymd[2].padStart(2,"0")}-${ymd[3].padStart(2,"0")}T00:00:00`);
  const d = new Date(s);
  return isNaN(d) ? null : d;
};

PANDAWA_APP.hitungTglBUP = function(tgl, u) {
  const d = this.parseAnyDate(tgl);
  if (!d) return "";
  d.setFullYear(d.getFullYear() + (+u || 58));
  d.setMonth(d.getMonth() + 1, 1);
  return d.toISOString().split("T")[0];
};

PANDAWA_APP.diffDays = function(t, b) {
  const dt = this.parseAnyDate(t), db = this.parseAnyDate(b);
  return (!dt || !db) ? 9999 : Math.ceil((dt - db) / 86400000);
};

PANDAWA_APP.isTubelAktif = function(p, c) {
  const dm = this.parseAnyDate(p.tubelMulai), ds = this.parseAnyDate(p.tubelSelesai), dc = this.parseAnyDate(c);
  if (!dm || !ds || !dc) return false;
  return dc >= dm && dc <= ds;
};

PANDAWA_APP.syncJabatanFromPegawai = function() {
  let baru = 0;
  this.state.pegawai.forEach(p => {
    const u = this.normalizeUnitName(p.unitPenempatan || p.tempatBertugas);
    const j = (p.jabatan || "").trim();
    if (!u || !j || j === "-") return;
    const ada = this.state.standarABK.some(x => x.unit === u && x.jabatan.toLowerCase() === j.toLowerCase());
    if (!ada) {
      this.state.standarABK.push({ id: "abk-" + Date.now() + "-" + baru, unit: u, jabatan: j, kebutuhanABK: 0, rekomKemenkes: 0 });
      baru++;
    }
  });
  this.saveStorage();
  this.renderAll();
  alert(baru > 0 ? `Sinkronisasi Berhasil: ${baru} jabatan/unit baru dari Master Pegawai ditambahkan ke Peta Jabatan.` : "Seluruh jabatan dari Master Pegawai sudah terhubung di Peta Jabatan.");
};

PANDAWA_APP.inspectJabatanHolders = function(unit, jabatan) {
  const semua = this.state.pegawai.filter(p => p.unitPenempatan === unit && (p.jabatan || "").toLowerCase() === jabatan.toLowerCase());
  if (!semua.length) return alert(`Belum ada pegawai di Master Pegawai yang mengisi jabatan ${jabatan} pada ${unit}.`);
  const rincian = semua.map((p, i) => {
    const tubel = this.isTubelAktif(p, this.state.cutoffDate) ? " [SEDANG TUBEL - NONAKTIF ABK]" : "";
    const bup = p.tglLahir ? this.hitungTglBUP(p.tglLahir, p.bupUsia || 58) : "";
    const pen = (p.statusPegawai === "PNS" && bup && this.diffDays(bup, this.state.cutoffDate) <= 365) ? ` [PENSIUN BUP: ${bup}]` : "";
    return `${i + 1}. ${p.nama} (${p.nip || "-"}) • ${p.golRuang || "-"}${tubel}${pen}`;
  }).join("\n");
  alert(`PENGISI JABATAN: ${jabatan.toUpperCase()}\nUnit: ${unit}\n----------------------------------------\n${rincian}`);
};

PANDAWA_APP.inlineEditABK = function(id, field) {
  const item = this.state.standarABK.find(x => x.id === id);
  if (!item) return;
  const label = field === "kebutuhanABK" ? "Standar Kebutuhan ABK (K)" : "Kuota Rekomendasi Kemenkes";
  const val = prompt(`Ubah Cepat ${label}\n${item.jabatan} (${item.unit}):`, item[field] || 0);
  if (val === null || isNaN(parseInt(val, 10))) return;
  item[field] = Math.max(0, parseInt(val, 10));
  this.saveStorage();
  this.renderAll();
};

PANDAWA_APP.renderPetaJabatan = function() {
  const tb = document.getElementById("abk-table-body");
  if (!tb) return 0;
  const fKlaster = document.getElementById("abk-filter-klaster")?.value || "ALL";
  const fUnit = document.getElementById("abk-filter-unit")?.value || "ALL";
  const fStatus = document.getElementById("abk-filter-status")?.value || "ALL";
  const fSearch = (document.getElementById("abk-search-jabatan")?.value || "").toLowerCase();

  let kurang = 0, sEks = 0, sAbk = 0, sRek = 0, sUsul = 0, html = "";
  this.state.standarABK.forEach(i => {
    const isDinkes = this.isDinkesUnit({ unitPenempatan: i.unit });
    if (fKlaster === "DINKES" && !isDinkes) return;
    if (fKlaster === "NONDINKES" && isDinkes) return;

    const aktifList = this.state.pegawai.filter(p => p.unitPenempatan === i.unit && (p.jabatan || "").toLowerCase() === i.jabatan.toLowerCase() && !this.isTubelAktif(p, this.state.cutoffDate));
    const eks = aktifList.length;
    const pen = aktifList.filter(p => p.statusPegawai === "PNS" && p.tglLahir && this.diffDays(this.hitungTglBUP(p.tglLahir, p.bupUsia || 58), this.state.cutoffDate) <= 365).length;
    const sel = eks - i.kebutuhanABK;
    if (sel < 0) kurang += sel;

    if ((fUnit !== "ALL" && i.unit !== fUnit) || (fSearch && !i.jabatan.toLowerCase().includes(fSearch) && !i.unit.toLowerCase().includes(fSearch))) return;
    if ((fStatus === "KURANG" && sel >= 0) || (fStatus === "LEBIH" && sel <= 0) || (fStatus === "IDEAL" && sel !== 0) || (fStatus === "PENSIUN" && pen === 0)) return;

    const usul = sel < 0 ? Math.max(0, Math.abs(sel) - (i.rekomKemenkes || 0)) : 0;
    sEks += eks; sAbk += i.kebutuhanABK; sRek += (i.rekomKemenkes || 0); sUsul += usul;

    const badge = sel < 0 ? `<span class="bg-red-100 text-red-800 px-2 py-0.5 rounded-full font-bold">${sel} (Kurang)</span>` : sel > 0 ? `<span class="bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full font-bold">+${sel} (Lebih)</span>` : `<span class="bg-teal-100 text-teal-800 px-2 py-0.5 rounded-full font-bold">0 (Ideal)</span>`;
    const penTag = pen > 0 ? `<span class="ml-1.5 bg-purple-100 text-purple-800 px-2 py-0.5 rounded-full text-[10px] font-bold">⚠ ${pen} Pensiun</span>` : "";
    const tl = sel < 0 ? `Rekom: <b class="cursor-pointer underline text-blue-700" title="Klik ganda untuk ubah kuota Rekom Kemenkes" ondblclick="PANDAWA_APP.inlineEditABK('${i.id}','rekomKemenkes')">${i.rekomKemenkes || 0}</b> | Usul Baru: <b class="text-red-700">${usul}</b>` : sel > 0 ? "Kandidat SPPT Keluar" : "Terpenuhi";

    html += `<tr class="hover:bg-teal-50/40">
      <td class="px-4 py-2 font-semibold">${i.unit}</td>
      <td class="px-4 py-2">${i.jabatan}${penTag}</td>
      <td class="px-4 py-2 text-center"><button onclick="PANDAWA_APP.inspectJabatanHolders('${i.unit}','${i.jabatan}')" class="font-extrabold text-teal-800 underline cursor-pointer" title="Klik untuk melihat nama pegawai pengisi jabatan">${eks}</button></td>
      <td class="px-4 py-2 text-center font-bold cursor-pointer hover:bg-amber-50" title="Klik ganda untuk ubah cepat angka ABK" ondblclick="PANDAWA_APP.inlineEditABK('${i.id}','kebutuhanABK')">${i.kebutuhanABK}</td>
      <td class="px-4 py-2 text-center">${badge}</td>
      <td class="px-4 py-2">${tl}</td>
      <td class="px-4 py-2 space-x-1"><button onclick="PANDAWA_APP.editABKItem('${i.id}')" class="text-teal-700 font-bold cursor-pointer">Edit</button><button onclick="PANDAWA_APP.deleteABKItem('${i.id}')" class="text-red-600 font-bold cursor-pointer">Hapus</button></td>
    </tr>`;
  });

  tb.innerHTML = html || `<tr><td colspan="7" class="p-4 text-center text-slate-500">Tidak ada data Peta Jabatan.</td></tr>`;
  if (document.getElementById("sum-abk-eks")) document.getElementById("sum-abk-eks").innerText = sEks;
  if (document.getElementById("sum-abk-std")) document.getElementById("sum-abk-std").innerText = sAbk;
  if (document.getElementById("sum-abk-rekom")) document.getElementById("sum-abk-rekom").innerText = sRek;
  if (document.getElementById("sum-abk-usul")) document.getElementById("sum-abk-usul").innerText = sUsul;
  return kurang;
};

// Otomatis Muat 102 Formasi Dinkes & Labkesda + Tampilkan Nama Pengisi Jabatan Saat Dipilih
const _origInitPetaAuto = PANDAWA_APP.init.bind(PANDAWA_APP);
PANDAWA_APP.init = function() {
  _origInitPetaAuto();
  let changed = false;
  if (window.DINKES_PETA_JABATAN_MASTER) {
    window.DINKES_PETA_JABATAN_MASTER.forEach((m, idx) => {
      if (!this.state.standarABK.some(x => x.unit === m.unit && x.jabatan.toLowerCase() === m.jabatan.toLowerCase())) {
        this.state.standarABK.push({ id: "abk-dk-" + idx, unit: m.unit, jabatan: m.jabatan, kebutuhanABK: m.kebutuhanABK, rekomKemenkes: m.rekomKemenkes || 0 });
        changed = true;
      }
    });
  }
  this.state.pegawai.forEach((p, idx) => {
    const u = this.normalizeUnitName(p.unitPenempatan || p.tempatBertugas);
    const j = (p.jabatan || "").trim();
    if (u && j && j !== "-" && !this.state.standarABK.some(x => x.unit === u && x.jabatan.toLowerCase() === j.toLowerCase())) {
      this.state.standarABK.push({ id: "abk-pgw-" + idx, unit: u, jabatan: j, kebutuhanABK: 0, rekomKemenkes: 0 });
      changed = true;
    }
  });
  if (changed) { this.saveStorage(); this.renderAll(); }
};

const _origRenderPetaAutoHolders = PANDAWA_APP.renderPetaJabatan.bind(PANDAWA_APP);
PANDAWA_APP.renderPetaJabatan = function() {
  const res = _origRenderPetaAutoHolders();
  const fUnit = document.getElementById("abk-filter-unit")?.value || "ALL";
  const fSearch = (document.getElementById("abk-search-jabatan")?.value || "").trim().toLowerCase();
  const tbl = document.getElementById("abk-table-body")?.closest("div");
  if (!tbl) return res;

  let holderBox = document.getElementById("abk-live-holders-box");
  if (!holderBox) {
    holderBox = document.createElement("div");
    holderBox.id = "abk-live-holders-box";
    holderBox.className = "bg-teal-50/80 border border-teal-200 rounded-xl p-3 text-xs mt-3";
    tbl.insertAdjacentElement("afterend", holderBox);
  }

  if (fUnit === "ALL" && !fSearch) {
    holderBox.classList.add("hidden");
  } else {
    const matchedPgw = this.state.pegawai.filter(p =>
      (fUnit === "ALL" || p.unitPenempatan === fUnit) &&
      (!fSearch || (p.jabatan || "").toLowerCase().includes(fSearch) || (p.nama || "").toLowerCase().includes(fSearch))
    );
    holderBox.classList.remove("hidden");
    holderBox.innerHTML = `<div class="font-extrabold text-teal-900 mb-1.5">👥 Daftar Pegawai Pengisi Jabatan Terfilter (${matchedPgw.length} Orang di Master Pegawai):</div>` +
      (matchedPgw.length
        ? `<div class="flex flex-wrap gap-1.5">${matchedPgw.map(p => {
            const tubel = this.isTubelAktif(p, this.state.cutoffDate) ? " <span class='text-purple-700 font-bold'>[Tubel]</span>" : "";
            return `<span class="bg-white border border-teal-200 px-2.5 py-1 rounded-lg shadow-2xs"><b>${p.nama}</b> (${p.jabatan} · ${p.unitPenempatan})${tubel}</span>`;
          }).join("")}</div>`
        : `<p class="text-slate-500">Belum ada pegawai di Master Pegawai untuk unit/jabatan ini.</p>`);
  }
  return res;
};

// Finalisasi Paripurna Peta Jabatan & Renbut (Bagian 2A: Paginasi & Kelas Jabatan)
PANDAWA_APP.abkState = { page: 1, pageSize: 25 };
PANDAWA_APP.changeAbkPageSize = function(sz) { this.abkState.pageSize = +sz || 25; this.abkState.page = 1; this.renderPetaJabatan(); };
PANDAWA_APP.stepAbkPage = function(dir) { this.abkState.page = Math.max(1, this.abkState.page + dir); this.renderPetaJabatan(); };

PANDAWA_APP.getKelasJabatan = function(unit, jabatan) {
  const m = (window.DINKES_PETA_JABATAN_MASTER || []).find(x => x.unit === unit && x.jabatan.toLowerCase() === (jabatan || "").toLowerCase());
  if (m && m.kl) return m.kl;
  const j = (jabatan || "").toLowerCase();
  if (j.includes("madya")) return 11;
  if (j.includes("muda") || j.includes("dokter") || j.includes("kepala")) return 9;
  if (j.includes("pertama") || j.includes("penyelia")) return 8;
  if (j.includes("mahir") || j.includes("penata layanan") || j.includes("penelaah")) return 7;
  if (j.includes("terampil") || j.includes("pengolah") || j.includes("pengelola")) return 6;
  return 5;
};

// Finalisasi Paripurna Peta Jabatan & Renbut (Bagian 2C: Ekspor 4-Sheet Resmi)
PANDAWA_APP.exportKertasKerjaRenbut = function() {
  const sDinkes = [], sNonDinkes = [], mapJ = {}, sRekom = [];
  const list = this.state.standarABK.map(i => {
    const aktif = this.state.pegawai.filter(p => p.unitPenempatan === i.unit && (p.jabatan || "").toLowerCase() === i.jabatan.toLowerCase() && !this.isTubelAktif(p, this.state.cutoffDate));
    const eks = aktif.length, sel = eks - i.kebutuhanABK, usul = sel < 0 ? Math.max(0, Math.abs(sel) - (i.rekomKemenkes || 0)) : 0;
    const kl = i.kl || this.getKelasJabatan(i.unit, i.jabatan);
    const rowArr = [0, i.unit, i.jabatan, kl, eks, i.kebutuhanABK, sel, i.rekomKemenkes || 0, usul];
    if (this.isDinkesUnit({ unitPenempatan: i.unit })) { rowArr[0] = sDinkes.length + 1; sDinkes.push(rowArr); }
    else { rowArr[0] = sNonDinkes.length + 1; sNonDinkes.push(rowArr); }
    const k = i.jabatan.trim();
    if (!mapJ[k]) mapJ[k] = { j: k, kl, e: 0, s: 0, r: 0 };
    mapJ[k].e += eks; mapJ[k].s += i.kebutuhanABK; mapJ[k].r += (i.rekomKemenkes || 0);
    return { ...i, eks, sel, usul };
  });
  const sRekapJab = Object.values(mapJ).map((r, idx) => { const sel = r.e - r.s; return [idx + 1, r.j, r.kl, r.e, r.s, sel, r.r, sel < 0 ? Math.max(0, Math.abs(sel) - r.r) : 0]; });
  list.filter(x => x.sel < 0).forEach(k => {
    const donor = list.find(l => l.sel > 0 && l.jabatan.toLowerCase() === k.jabatan.toLowerCase());
    sRekom.push([sRekom.length + 1, k.unit, k.jabatan, Math.abs(k.sel), donor ? `Redistribusi SPPT dari ${donor.unit} (+${donor.sel})` : `Usul ${k.usul} Formasi CASN`]);
  });
  const hdr = ["NO", "UNIT KERJA", "NAMA JABATAN", "KL", "EKSISTING (B)", "ABK (K)", "SELISIH (S)", "REKOM KEMENKES", "USUL BARU"];
  window.EXPORT_MODULE.exportMultiSheetXLSX([
    { sheetName: "1. Peta Jabatan Dinkes", title: "PETA JABATAN DINAS KESEHATAN (9 KLASTER)", subtitle: `Cut-Off: ${this.state.cutoffDate}`, headers: hdr, rows: sDinkes },
    { sheetName: "2. Non-Dinkes (Lab & PKM)", title: "PETA JABATAN UPTD LABKESDA & 26 PUSKESMAS", subtitle: `Cut-Off: ${this.state.cutoffDate}`, headers: hdr, rows: sNonDinkes },
    { sheetName: "3. Rekap Per Jabatan", title: "REKAPITULASI KEBUTUHAN SDMK SE-KABUPATEN KUPANG", subtitle: "Akumulasi Dinkes & Non-Dinkes", headers: ["NO", "JABATAN", "KL", "TOTAL EKSISTING", "TOTAL ABK", "SELISIH", "REKOM", "USUL BARU"], rows: sRekapJab },
    { sheetName: "4. Rekomendasi SPPT", title: "ANALISIS REDISTRIBUSI SPPT & USULAN FORMASI", subtitle: "PANDAWA-DINKESP2KB", headers: ["NO", "UNIT KEKURANGAN", "JABATAN", "KURANG", "TINDAK LANJUT"], rows: sRekom }
  ], `PETA_JABATAN_DAN_RENBUT_PANDAWA_${this.state.cutoffDate}.xlsx`);
};

// Penutup Final Peta Jabatan & Renbut: Smart Upsert Impor ABK, Anti-Duplikat & Top-6 Prioritas Dashboard
PANDAWA_APP.deduplicateABK = function() {
  const seen = new Set();
  const before = this.state.standarABK.length;
  this.state.standarABK = this.state.standarABK.filter(x => {
    const key = `${(x.unit || "").trim().toLowerCase()}|${(x.jabatan || "").trim().toLowerCase()}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const removed = before - this.state.standarABK.length;
  this.saveStorage();
  this.renderAll();
  alert(removed > 0 ? `Selesai! ${removed} baris formasi duplikat berhasil dibersihkan.` : "Tidak ditemukan formasi duplikat.");
};

const _origConfirmABKUpsert = PANDAWA_APP.confirmUniversalImport.bind(PANDAWA_APP);
PANDAWA_APP.confirmUniversalImport = function() {
  if (this.dynamicMode !== "ABK") return _origConfirmABKUpsert();
  const rows = this.dynamicImportState.rows;
  const i1 = +document.getElementById("m-f1").value, i2 = +document.getElementById("m-f2").value;
  const i3 = +document.getElementById("m-f3").value, i4 = +document.getElementById("m-f4").value;
  let added = 0, updated = 0;
  rows.forEach((r, idx) => {
    if (i1 >= 0 && i2 >= 0 && r[i1] && r[i2]) {
      const unit = this.normalizeUnitName(r[i1]), jabatan = String(r[i2]).trim();
      const kebutuhanABK = i3 >= 0 ? (+r[i3] || 0) : 0, rekomKemenkes = i4 >= 0 ? (+r[i4] || 0) : 0;
      const ex = this.state.standarABK.findIndex(x => x.unit === unit && x.jabatan.toLowerCase() === jabatan.toLowerCase());
      if (ex >= 0) { Object.assign(this.state.standarABK[ex], { kebutuhanABK, rekomKemenkes }); updated++; }
      else { this.state.standarABK.push({ id: "abk-" + Date.now() + "-" + idx, unit, jabatan, kebutuhanABK, rekomKemenkes }); added++; }
    }
  });
  this.saveStorage();
  document.getElementById("mapper-modal").classList.replace("flex", "hidden");
  this.pushNotification("Peta Jabatan & ABK", "Impor Excel ABK", `Baru: ${added}, Diperbarui: ${updated}`);
  this.renderAll();
  alert(`Impor Peta Jabatan Selesai!\n• Formasi Baru: ${added}\n• Formasi Diperbarui: ${updated}`);
};

const _origChartsTopGap = PANDAWA_APP.renderCharts.bind(PANDAWA_APP);
PANDAWA_APP.renderCharts = function() {
  _origChartsTopGap();
  if (!this.charts.abk) return;
  const gaps = this.state.standarABK.map(i => {
    const eks = this.state.pegawai.filter(p => p.unitPenempatan === i.unit && (p.jabatan || "").toLowerCase() === i.jabatan.toLowerCase() && !this.isTubelAktif(p, this.state.cutoffDate)).length;
    return { label: `${i.jabatan.slice(0, 16)} (${i.unit.replace(/^UPTD\s+Puskesmas\s+/i, "").slice(0, 10)})`, eks, abk: i.kebutuhanABK, kurang: i.kebutuhanABK - eks };
  }).filter(x => x.abk > 0).sort((a, b) => b.kurang - a.kurang).slice(0, 6);

  if (gaps.length > 0) {
    this.charts.abk.data.labels = gaps.map(g => g.label);
    this.charts.abk.data.datasets[0].data = gaps.map(g => g.eks);
    this.charts.abk.data.datasets[1].data = gaps.map(g => g.abk);
    this.charts.abk.update();
  }
};

// Penutup Final Senior Programmer: Normalisasi Nama Jabatan (JF), Rekap Kelas Jabatan (KL) & Reset Filter ABK
PANDAWA_APP.normalizeJabatanName = function(j) {
  return String(j || "").trim().toLowerCase().replace(/^jf\.?\s+/i, "").replace(/\s+/g, " ");
};

PANDAWA_APP.resetAbkFilters = function() {
  if (document.getElementById("abk-filter-klaster")) document.getElementById("abk-filter-klaster").value = "ALL";
  if (document.getElementById("abk-filter-unit")) document.getElementById("abk-filter-unit").value = "ALL";
  if (document.getElementById("abk-search-jabatan")) document.getElementById("abk-search-jabatan").value = "";
  if (document.getElementById("abk-filter-status")) document.getElementById("abk-filter-status").value = "ALL";
  this.abkState.page = 1;
  this.renderPetaJabatan();
};

PANDAWA_APP.toggleRekapJabatanKabupaten = function() {
  const b = document.getElementById("rekap-jabatan-kab-box");
  if (!b) return;
  b.classList.toggle("hidden");
  if (b.classList.contains("hidden")) return;

  const mapJ = {}, mapKL = {};
  this.state.standarABK.forEach(i => {
    const jNorm = this.normalizeJabatanName(i.jabatan);
    const kl = i.kl || this.getKelasJabatan(i.unit, i.jabatan);
    const eks = this.state.pegawai.filter(p => p.unitPenempatan === i.unit && this.normalizeJabatanName(p.jabatan) === jNorm && !this.isTubelAktif(p, this.state.cutoffDate)).length;

    if (!mapJ[jNorm]) mapJ[jNorm] = { label: i.jabatan.trim(), kl, e: 0, s: 0, r: 0 };
    mapJ[jNorm].e += eks; mapJ[jNorm].s += i.kebutuhanABK; mapJ[jNorm].r += (i.rekomKemenkes || 0);

    if (!mapKL[kl]) mapKL[kl] = { kl, e: 0, s: 0 };
    mapKL[kl].e += eks; mapKL[kl].s += i.kebutuhanABK;
  });

  const klRows = Object.values(mapKL).sort((a, b) => b.kl - a.kl).map(r => {
    const sel = r.e - r.s;
    return `<tr><td class="px-3 py-1 font-bold">Kelas ${r.kl}</td><td class="px-3 py-1 text-center">${r.e}</td><td class="px-3 py-1 text-center">${r.s}</td><td class="px-3 py-1 text-center font-bold ${sel<0?'text-red-600':'text-teal-700'}">${sel}</td></tr>`;
  }).join("");

  const jabRows = Object.values(mapJ).map(r => {
    const sel = r.e - r.s, usul = sel < 0 ? Math.max(0, Math.abs(sel) - r.r) : 0;
    return `<tr><td class="px-3 py-1.5 font-semibold">${r.label}</td><td class="px-3 py-1.5 text-center">${r.kl}</td><td class="px-3 py-1.5 text-center">${r.e}</td><td class="px-3 py-1.5 text-center">${r.s}</td><td class="px-3 py-1.5 text-center font-bold ${sel<0?'text-red-600':'text-teal-700'}">${sel}</td><td class="px-3 py-1.5 text-center">${r.r}</td><td class="px-3 py-1.5 text-center font-bold text-red-700">${usul}</td></tr>`;
  }).join("");

  b.innerHTML = `<div class="grid lg:grid-cols-12 gap-3 pt-2">
    <div class="lg:col-span-4 border rounded-xl overflow-hidden bg-white">
      <div class="bg-slate-800 text-white px-3 py-1.5 font-bold text-xs">Rekap Per Kelas Jabatan (KL)</div>
      <table class="w-full text-left text-xs"><thead class="bg-slate-50 border-b"><tr><th class="px-3 py-1">Kelas</th><th class="px-3 py-1 text-center">B</th><th class="px-3 py-1 text-center">K</th><th class="px-3 py-1 text-center">S</th></tr></thead><tbody class="divide-y">${klRows}</tbody></table>
    </div>
    <div class="lg:col-span-8 border rounded-xl overflow-auto max-h-64 bg-white">
      <div class="bg-teal-900 text-white px-3 py-1.5 font-bold text-xs">Rekap Akumulasi Per Nama Jabatan Se-Kabupaten</div>
      <table class="w-full text-left text-xs"><thead class="bg-teal-50 border-b"><tr><th class="px-3 py-1">Jabatan</th><th class="px-3 py-1 text-center">KL</th><th class="px-3 py-1 text-center">Eks</th><th class="px-3 py-1 text-center">ABK</th><th class="px-3 py-1 text-center">Selisih</th><th class="px-3 py-1 text-center">Rekom</th><th class="px-3 py-1 text-center">Usul</th></tr></thead><tbody class="divide-y">${jabRows}</tbody></table>
    </div>
  </div>`;
};

// Penutup Komprehensif Senior Programmer: Sortir Kolom ABK, Auto-Kelas & Cetak Dokumen Resmi
PANDAWA_APP.abkState.sortKey = "";
PANDAWA_APP.abkState.sortAsc = true;
PANDAWA_APP.sortAbkBy = function(k) {
  if (this.abkState.sortKey === k) this.abkState.sortAsc = !this.abkState.sortAsc;
  else { this.abkState.sortKey = k; this.abkState.sortAsc = true; }
  this.renderPetaJabatan();
};

const _origAddABKFinal = PANDAWA_APP.addStandarABK.bind(PANDAWA_APP);
PANDAWA_APP.addStandarABK = function(e) {
  _origAddABKFinal(e);
  this.state.standarABK.forEach(x => { if (!x.kl) x.kl = this.getKelasJabatan(x.unit, x.jabatan); });
  this.saveStorage();
  this.renderPetaJabatan();
};

PANDAWA_APP.printPetaJabatanResmi = function() {
  const fUnit = document.getElementById("abk-filter-unit")?.value || "ALL";
  const rows = this.state.standarABK.filter(i => fUnit === "ALL" || i.unit === fUnit).map((i, idx) => {
    const eks = this.state.pegawai.filter(p => p.unitPenempatan === i.unit && this.normalizeJabatanName(p.jabatan) === this.normalizeJabatanName(i.jabatan) && !this.isTubelAktif(p, this.state.cutoffDate)).length;
    const kl = i.kl || this.getKelasJabatan(i.unit, i.jabatan), sel = eks - i.kebutuhanABK;
    return `<tr><td style="text-align:center">${idx+1}</td><td>${i.unit}</td><td>${i.jabatan}</td><td style="text-align:center">${kl}</td><td style="text-align:center">${eks}</td><td style="text-align:center">${i.kebutuhanABK}</td><td style="text-align:center"><b>${sel}</b></td><td style="text-align:center">${i.rekomKemenkes||0}</td></tr>`;
  }).join("");
  const w = window.open("", "_blank");
  w.document.write(`<html><head><title>Cetak Peta Jabatan</title><style>body{font-family:Arial,sans-serif;font-size:11px;padding:24px}table{width:100%;border-collapse:collapse;margin-top:12px}th,td{border:1px solid #333;padding:5px}th{background:#0f766e;color:#fff}</style></head><body><h3 style="text-align:center;margin:0">PEMERINTAH KABUPATEN KUPANG<br/>DINAS KESEHATAN, PENGENDALIAN PENDUDUK DAN KELUARGA BERENCANA</h3><p style="text-align:center;margin:4px 0 12px">PETA JABATAN & ANALISIS KEBUTUHAN SDMK (CUT-OFF: ${this.state.cutoffDate})</p><table><thead><tr><th>NO</th><th>UNIT KERJA</th><th>NAMA JABATAN</th><th>KL</th><th>B</th><th>K</th><th>S</th><th>REKOM</th></tr></thead><tbody>${rows}</tbody></table><div style="margin-top:32px;float:right;text-align:center;width:240px">Oelamasi, ${this.state.cutoffDate}<br/>Kepala Dinas Kesehatan, P2KB<br/>Kabupaten Kupang<br/><br/><br/><br/><b><u>___________________________</u></b></div><script>window.print()<\/script></body></html>`);
  w.document.close();
};

const _origRenderPetaSort = PANDAWA_APP.renderPetaJabatan.bind(PANDAWA_APP);
PANDAWA_APP.renderPetaJabatan = function() {
  if (this.abkState.sortKey) {
    const k = this.abkState.sortKey, dir = this.abkState.sortAsc ? 1 : -1;
    this.state.standarABK.sort((a, b) => {
      const getVal = obj => {
        if (k === "unit") return obj.unit || "";
        if (k === "jabatan") return obj.jabatan || "";
        if (k === "kl") return obj.kl || this.getKelasJabatan(obj.unit, obj.jabatan);
        if (k === "abk") return obj.kebutuhanABK || 0;
        const eks = this.state.pegawai.filter(p => p.unitPenempatan === obj.unit && this.normalizeJabatanName(p.jabatan) === this.normalizeJabatanName(obj.jabatan) && !this.isTubelAktif(p, this.state.cutoffDate)).length;
        return k === "eks" ? eks : (eks - (obj.kebutuhanABK || 0));
      };
      const va = getVal(a), vb = getVal(b);
      return (typeof va === "number" ? va - vb : String(va).localeCompare(String(vb), "id")) * dir;
    });
  }
  return _origRenderPetaSort();
};

// Tambah Nomor Urut Paginasi di Kolom Paling Kiri Tabel Peta Jabatan
const _origRenderAbkNo = PANDAWA_APP.renderPetaJabatan.bind(PANDAWA_APP);
PANDAWA_APP.renderPetaJabatan = function() {
  const res = _origRenderAbkNo();
  const tb = document.getElementById("abk-table-body");
  if (!tb) return res;
  const start = ((this.abkState?.page || 1) - 1) * (this.abkState?.pageSize || 25);
  Array.from(tb.querySelectorAll("tr")).forEach((tr, idx) => {
    const tds = tr.querySelectorAll("td");
    if (tds.length === 8) {
      const noTd = document.createElement("td");
      noTd.className = "px-3 py-2 text-center font-semibold text-slate-500";
      noTd.innerText = start + idx + 1;
      tr.insertBefore(noTd, tds[0]);
    } else if (tds.length === 1 && tds[0].getAttribute("colspan") === "8") {
      tds[0].setAttribute("colspan", "9");
    }
  });
  return res;
};

// Pastikan setiap baris Peta Jabatan mencetak 9 sel (No, Unit, Jabatan, KL, Eksisting, ABK, Selisih, Tindak Lanjut, Aksi)
const _origRender9Cols = PANDAWA_APP.renderPetaJabatan.bind(PANDAWA_APP);
PANDAWA_APP.renderPetaJabatan = function() {
  const res = _origRender9Cols();
  const tb = document.getElementById("abk-table-body");
  if (!tb) return res;
  const start = ((this.abkState?.page || 1) - 1) * (this.abkState?.pageSize || 25);
  Array.from(tb.querySelectorAll("tr")).forEach((tr, idx) => {
    const tds = tr.querySelectorAll("td");
    if (tds.length === 8) {
      const noTd = document.createElement("td");
      noTd.className = "px-3 py-2 text-center font-bold text-slate-600";
      noTd.innerText = start + idx + 1;
      tr.insertBefore(noTd, tds[0]);
    } else if (tds.length === 1) {
      tds[0].setAttribute("colspan", "9");
    }
  });
  return res;
};

// Paksa Paginasi Peta Jabatan & Renbut Tepat 25 Baris per Halaman (Anti-Overload Baris)
PANDAWA_APP.abkState = PANDAWA_APP.abkState || { page: 1, pageSize: 25, sortKey: "", sortAsc: true };
PANDAWA_APP.changeAbkPageSize = function(sz) { this.abkState.pageSize = parseInt(sz, 10) || 25; this.abkState.page = 1; this.renderPetaJabatan(); };
PANDAWA_APP.stepAbkPage = function(dir) { this.abkState.page = Math.max(1, (this.abkState.page || 1) + dir); this.renderPetaJabatan(); };

PANDAWA_APP.renderPetaJabatan = function() {
  const tb = document.getElementById("abk-table-body");
  if (!tb) return 0;

  const selSz = document.getElementById("abk-page-size")?.value;
  if (selSz) this.abkState.pageSize = parseInt(selSz, 10) || 25;

  const fKlaster = document.getElementById("abk-filter-klaster")?.value || "ALL";
  const fUnit = document.getElementById("abk-filter-unit")?.value || "ALL";
  const fStatus = document.getElementById("abk-filter-status")?.value || "ALL";
  const fSearch = (document.getElementById("abk-search-jabatan")?.value || "").toLowerCase();

  let kurang = 0, sEks = 0, sAbk = 0, sRek = 0, sUsul = 0;
  let filteredRows = [];

  this.state.standarABK.forEach(i => {
    const isDinkes = this.isDinkesUnit({ unitPenempatan: i.unit });
    if (fKlaster === "DINKES" && !isDinkes) return;
    if (fKlaster === "NONDINKES" && isDinkes) return;

    const jNorm = this.normalizeJabatanName ? this.normalizeJabatanName(i.jabatan) : (i.jabatan || "").toLowerCase();
    const aktifList = this.state.pegawai.filter(p => p.unitPenempatan === i.unit && (this.normalizeJabatanName ? this.normalizeJabatanName(p.jabatan) : (p.jabatan || "").toLowerCase()) === jNorm && !this.isTubelAktif(p, this.state.cutoffDate));
    const eks = aktifList.length;
    const pen = aktifList.filter(p => p.statusPegawai === "PNS" && p.tglLahir && this.diffDays(this.hitungTglBUP(p.tglLahir, p.bupUsia || 58), this.state.cutoffDate) <= 365).length;
    const sel = eks - i.kebutuhanABK;
    if (sel < 0) kurang += sel;

    if ((fUnit !== "ALL" && i.unit !== fUnit) || (fSearch && !i.jabatan.toLowerCase().includes(fSearch) && !i.unit.toLowerCase().includes(fSearch))) return;
    if ((fStatus === "KURANG" && sel >= 0) || (fStatus === "LEBIH" && sel <= 0) || (fStatus === "IDEAL" && sel !== 0) || (fStatus === "PENSIUN" && pen === 0)) return;

    const usul = sel < 0 ? Math.max(0, Math.abs(sel) - (i.rekomKemenkes || 0)) : 0;
    sEks += eks; sAbk += i.kebutuhanABK; sRek += (i.rekomKemenkes || 0); sUsul += usul;
    filteredRows.push({ item: i, eks, pen, sel, usul, kl: i.kl || (this.getKelasJabatan ? this.getKelasJabatan(i.unit, i.jabatan) : 7) });
  });

  if (this.abkState.sortKey) {
    const k = this.abkState.sortKey, dir = this.abkState.sortAsc ? 1 : -1;
    filteredRows.sort((a, b) => {
      const va = k === "unit" ? a.item.unit : k === "jabatan" ? a.item.jabatan : k === "kl" ? a.kl : k === "eks" ? a.eks : k === "abk" ? a.item.kebutuhanABK : a.sel;
      const vb = k === "unit" ? b.item.unit : k === "jabatan" ? b.item.jabatan : k === "kl" ? b.kl : k === "eks" ? b.eks : k === "abk" ? b.item.kebutuhanABK : b.sel;
      return (typeof va === "number" ? va - vb : String(va).localeCompare(String(vb), "id")) * dir;
    });
  }

  const totalRows = filteredRows.length;
  const pageSize = this.abkState.pageSize || 25;
  const maxPage = Math.max(1, Math.ceil(totalRows / pageSize));
  if (this.abkState.page > maxPage) this.abkState.page = maxPage;
  const start = (this.abkState.page - 1) * pageSize;
  const paged = filteredRows.slice(start, start + pageSize);

  if (document.getElementById("abk-page-info")) {
    document.getElementById("abk-page-info").innerText = totalRows > 0
      ? `Menampilkan ${start + 1}–${Math.min(start + paged.length, totalRows)} dari ${totalRows} formasi (Hal ${this.abkState.page}/${maxPage})`
      : "0 formasi jabatan";
  }

  tb.innerHTML = paged.map(({ item: i, eks, pen, sel, usul, kl }, idx) => {
    const badge = sel < 0 ? `<span class="bg-red-100 text-red-800 px-2 py-0.5 rounded-full font-bold">${sel} (Kurang)</span>` : sel > 0 ? `<span class="bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full font-bold">+${sel} (Lebih)</span>` : `<span class="bg-teal-100 text-teal-800 px-2 py-0.5 rounded-full font-bold">0 (Ideal)</span>`;
    const penTag = pen > 0 ? `<span class="ml-1.5 bg-purple-100 text-purple-800 px-2 py-0.5 rounded-full text-[10px] font-bold">⚠ ${pen} Pensiun</span>` : "";
    const tl = sel < 0 ? `Rekom: <b class="cursor-pointer underline text-blue-700" ondblclick="PANDAWA_APP.inlineEditABK('${i.id}','rekomKemenkes')">${i.rekomKemenkes || 0}</b> | Usul Baru: <b class="text-red-700">${usul}</b>` : sel > 0 ? "Kandidat SPPT Keluar" : "Terpenuhi";

    return `<tr class="hover:bg-teal-50/40">
      <td class="px-3 py-2 text-center font-bold text-slate-600">${start + idx + 1}</td>
      <td class="px-4 py-2 font-semibold">${i.unit}</td>
      <td class="px-4 py-2">${i.jabatan}${penTag}</td>
      <td class="px-3 py-2 text-center font-bold text-slate-600">${kl}</td>
      <td class="px-4 py-2 text-center"><button onclick="PANDAWA_APP.inspectJabatanHolders('${i.unit}','${i.jabatan}')" class="font-extrabold text-teal-800 underline cursor-pointer">${eks}</button></td>
      <td class="px-4 py-2 text-center font-bold cursor-pointer hover:bg-amber-50" ondblclick="PANDAWA_APP.inlineEditABK('${i.id}','kebutuhanABK')">${i.kebutuhanABK}</td>
      <td class="px-4 py-2 text-center">${badge}</td>
      <td class="px-4 py-2">${tl}</td>
      <td class="px-4 py-2 space-x-1"><button onclick="PANDAWA_APP.editABKItem('${i.id}')" class="text-teal-700 font-bold cursor-pointer">Edit</button><button onclick="PANDAWA_APP.deleteABKItem('${i.id}')" class="text-red-600 font-bold cursor-pointer">Hapus</button></td>
    </tr>`;
  }).join("") || `<tr><td colspan="9" class="p-4 text-center text-slate-500">Tidak ada data Peta Jabatan.</td></tr>`;

  if (document.getElementById("sum-abk-eks")) document.getElementById("sum-abk-eks").innerText = sEks;
  if (document.getElementById("sum-abk-std")) document.getElementById("sum-abk-std").innerText = sAbk;
  if (document.getElementById("sum-abk-rekom")) document.getElementById("sum-abk-rekom").innerText = sRek;
  if (document.getElementById("sum-abk-usul")) document.getElementById("sum-abk-usul").innerText = sUsul;
  return kurang;
};

// Normalisasi Pintar Impor Excel Khusus Peta Jabatan & Renbut (Tahan Segala Bentuk Nama Unit, Kolom & Angka)
PANDAWA_APP.normalizeAbkUnit = function(raw) {
  if (!raw) return "2. Sekretariat (Umum dan Kepegawaian)";
  const s = String(raw).trim();
  const low = s.toLowerCase();

  // 1. Cek kecocokan klaster Dinas Kesehatan (1-9) & Labkesda (10)
  if (low.includes("kadis") || low.includes("kadinkes")) return "1. JF di bawah Kadinkesp2KB";
  if (low.includes("umum") || low.includes("kepegawaian")) return "2. Sekretariat (Umum dan Kepegawaian)";
  if (low.includes("keuangan")) return "3. Sekretariat (Keuangan)";
  if (low.includes("perencanaan") || low.includes("program")) return "4. Sekretariat (Perencanaan, Evaluasi dan Pelaporan)";
  if (low.includes("kesmas") || low.includes("kesehatan masyarakat")) return "5. Bidang Kesehatan Masyarakat";
  if (low.includes("p2p") || low.includes("pengendalian penyakit")) return "6. Bidang Pencegahan dan Pengendalian Penyakit (P2P)";
  if (low.includes("yankes") || low.includes("pelayanan kesehatan")) return "7. Bidang Pelayanan Kesehatan (Yankes)";
  if (low.includes("sdk") || low.includes("sumber daya") || low.includes("pengendalian penduduk")) return "8. Bidang Sumber Daya Kesehatan (SDK)";
  if (low.includes("kb") || low.includes("keluarga berencana")) return "9. Bidang KB, Ketahanan dan Kesejahteraan";
  if (low.includes("labkes") || low.includes("laboratorium")) return "10. UPTD Labkesda Kabupaten Kupang";

  // 2. Cek kecocokan 26 Puskesmas
  return this.normalizeUnitName(s);
};

const _origOpenMapperAbk = PANDAWA_APP.openUniversalMapper.bind(PANDAWA_APP);
PANDAWA_APP.openUniversalMapper = function(ev, mode) {
  _origOpenMapperAbk(ev, mode);
  if (mode === "ABK") {
    setTimeout(() => {
      const headers = this.dynamicImportState?.headers || [];
      const pick = kw => `<option value="-1">-- Abaikan --</option>` + headers.map((h, idx) => `<option value="${idx}" ${idx === headers.findIndex(x => kw.some(k => x.toLowerCase().includes(k))) ? "selected" : ""}>Kolom ${idx+1}: ${h}</option>`).join("");
      const fb = document.getElementById("universal-mapper-fields");
      if (fb) {
        fb.innerHTML = `<div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          <div><label class="font-bold">1. Unit Kerja / Puskesmas / Bidang *</label><select id="m-f1" class="w-full border p-2 rounded">${pick(["unit","puskesmas","bidang","tempat","lokasi"])}</select></div>
          <div><label class="font-bold">2. Nama Jabatan *</label><select id="m-f2" class="w-full border p-2 rounded">${pick(["jabatan","formasi","nama jabatan"])}</select></div>
          <div><label class="font-bold">3. Standar Kebutuhan ABK (K) *</label><select id="m-f3" class="w-full border p-2 rounded">${pick(["abk","kebutuhan","k","standar"])}</select></div>
          <div><label class="font-bold">4. Rekomendasi Kemenkes</label><select id="m-f4" class="w-full border p-2 rounded">${pick(["rekom","kemenkes","kuota"])}</select></div>
          <div><label class="font-bold">5. Kelas Jabatan (KL - Opsional)</label><select id="m-f5" class="w-full border p-2 rounded">${pick(["kl","kelas"])}</select></div>
        </div>`;
      }
    }, 60);
  }
};

const _origConfirmAbkNorm = PANDAWA_APP.confirmUniversalImport.bind(PANDAWA_APP);
PANDAWA_APP.confirmUniversalImport = function() {
  if (this.dynamicMode !== "ABK") return _origConfirmAbkNorm();
  const rows = this.dynamicImportState?.rows || [];
  const i1 = +(document.getElementById("m-f1")?.value ?? -1);
  const i2 = +(document.getElementById("m-f2")?.value ?? -1);
  const i3 = +(document.getElementById("m-f3")?.value ?? -1);
  const i4 = +(document.getElementById("m-f4")?.value ?? -1);
  const i5 = +(document.getElementById("m-f5")?.value ?? -1);

  if (i1 < 0 || i2 < 0) return alert("Pilih Kolom Unit Kerja dan Nama Jabatan!");
  let added = 0, updated = 0;

  rows.forEach((r, idx) => {
    const rawUnit = r[i1] ? String(r[i1]).trim() : "";
    const rawJab = r[i2] ? String(r[i2]).trim() : "";
    if (!rawUnit || !rawJab || /nama\s*jabatan|unit\s*kerja|jumlah|total/i.test(rawJab)) return;

    const unit = this.normalizeAbkUnit(rawUnit);
    const jabatan = rawJab.replace(/\s+/g, " ");
    const toNum = val => { const n = parseInt(String(val || "").replace(/[^\d]/g, ""), 10); return isNaN(n) ? 0 : n; };
    const kebutuhanABK = i3 >= 0 ? toNum(r[i3]) : 0;
    const rekomKemenkes = i4 >= 0 ? toNum(r[i4]) : 0;
    const kl = (i5 >= 0 && toNum(r[i5]) > 0) ? toNum(r[i5]) : this.getKelasJabatan(unit, jabatan);

    const ex = this.state.standarABK.findIndex(x => x.unit === unit && this.normalizeJabatanName(x.jabatan) === this.normalizeJabatanName(jabatan));
    if (ex >= 0) {
      Object.assign(this.state.standarABK[ex], { jabatan, kl, kebutuhanABK, rekomKemenkes });
      updated++;
    } else {
      this.state.standarABK.unshift({ id: "abk-imp-" + Date.now() + "-" + idx, unit, jabatan, kl, kebutuhanABK, rekomKemenkes });
      added++;
    }
  });

  this.saveStorage();
  document.getElementById("mapper-modal").classList.replace("flex", "hidden");
  if (this.pushNotification) this.pushNotification("Peta Jabatan & Renbut", "Impor Excel ABK", `Baru: ${added}, Diperbarui: ${updated}`);
  this.resetAbkFilters();
  this.renderAll();
  alert(`Impor Peta Jabatan & Renbut Berhasil!\n• Formasi Baru: ${added}\n• Formasi Diperbarui: ${updated}\nSeluruh data telah dinormalisasi dan tampil di lembar aplikasi.`);
};


// Penyempurnaan Canggih Peta Jabatan & Renbut: Hapus Massal, Fill Rate %, Eksekusi SPPT & Format Identik
PANDAWA_APP.toggleAllAbkCheck = function(master) {
  document.querySelectorAll(".abk-row-chk").forEach(cb => cb.checked = master.checked);
  this.updateAbkBulkBar();
};

PANDAWA_APP.updateAbkBulkBar = function() {
  const checked = Array.from(document.querySelectorAll(".abk-row-chk:checked"));
  const bar = document.getElementById("abk-bulk-bar");
  if (!bar) return;
  bar.classList.toggle("hidden", checked.length === 0);
  if (document.getElementById("abk-bulk-count")) document.getElementById("abk-bulk-count").innerText = checked.length;
};

PANDAWA_APP.bulkDeleteABK = function() {
  const ids = Array.from(document.querySelectorAll(".abk-row-chk:checked")).map(c => c.value);
  if (!ids.length || !confirm(`Hapus ${ids.length} baris formasi jabatan yang dipilih?`)) return;
  this.state.standarABK = this.state.standarABK.filter(x => !ids.includes(x.id));
  this.saveStorage();
  this.renderAll();
};

PANDAWA_APP.downloadTemplateABK = function() {
  window.EXPORT_MODULE.exportMultiSheetXLSX([{
    sheetName: "Format Peta Jabatan",
    title: "FORMAT IMPOR PETA JABATAN & ANALISIS BEBAN KERJA (ABK)",
    subtitle: "Isi Unit Kerja, Nama Jabatan, Kelas Jabatan (KL), Kebutuhan ABK (K), dan Kuota Rekomendasi Kemenkes",
    headers: ["NO", "UNIT KERJA", "NAMA JABATAN", "KL", "ABK (K)", "REKOM KEMENKES"],
    rows: [
      [1, "UPTD Puskesmas Tarus", "Perawat Ahli Pertama", 8, 6, 1],
      [2, "UPTD Puskesmas Naibonat", "Bidan Terampil", 6, 8, 0],
      [3, "2. Sekretariat (Umum dan Kepegawaian)", "Penata Layanan Operasional", 7, 3, 0]
    ]
  }], "FORMAT_IMPOR_PETA_JABATAN_PANDAWA.xlsx");
};

PANDAWA_APP.generateRekomendasiRedistribusi = function() {
  const b = document.getElementById("redistribusi-box");
  if (!b) return;
  const analisis = this.state.standarABK.map(i => {
    const jNorm = this.normalizeJabatanName ? this.normalizeJabatanName(i.jabatan) : (i.jabatan || "").toLowerCase();
    const eks = this.state.pegawai.filter(p => p.unitPenempatan === i.unit && (this.normalizeJabatanName ? this.normalizeJabatanName(p.jabatan) : (p.jabatan || "").toLowerCase()) === jNorm && !this.isTubelAktif(p, this.state.cutoffDate)).length;
    return { ...i, jNorm, eks, sel: eks - i.kebutuhanABK };
  });
  const lebihList = analisis.filter(x => x.sel > 0);
  const kurangList = analisis.filter(x => x.sel < 0);

  b.innerHTML = kurangList.map(k => {
    const donor = lebihList.find(l => l.jNorm === k.jNorm);
    const usulBaru = Math.max(0, Math.abs(k.sel) - (k.rekomKemenkes || 0));
    if (donor) {
      return `<div class="p-2 bg-blue-50 border border-blue-200 rounded-lg flex flex-wrap justify-between items-center gap-2"><span>🔄 <b>Opsi Redistribusi SPPT:</b> ${k.jabatan} di <b>${k.unit}</b> kurang ${Math.abs(k.sel)} (Tersedia surplus +${donor.sel} di <b>${donor.unit}</b>).</span><button onclick="PANDAWA_APP.inspectJabatanHolders('${donor.unit}','${donor.jabatan}')" class="bg-blue-700 text-white font-bold px-2.5 py-1 rounded cursor-pointer">Lihat Kandidat SPPT</button></div>`;
    }
    return `<div class="p-2 bg-amber-50 border border-amber-200 rounded-lg">📋 <b>Usulan Formasi Baru:</b> ${k.jabatan} di <b>${k.unit}</b> kurang ${Math.abs(k.sel)} (Rekom Kemenkes: ${k.rekomKemenkes || 0} · Usul CASN Baru: <b class="text-red-700">${usulBaru}</b>).</div>`;
  }).join("") || `<div class="p-2 bg-teal-50 text-teal-800 font-bold rounded-lg">✅ Seluruh formasi jabatan dalam kondisi seimbang.</div>`;
};

const _origRenderAbkChk = PANDAWA_APP.renderPetaJabatan.bind(PANDAWA_APP);
PANDAWA_APP.renderPetaJabatan = function() {
  const res = _origRenderAbkChk();
  const sEks = +(document.getElementById("sum-abk-eks")?.innerText || 0);
  const sStd = +(document.getElementById("sum-abk-std")?.innerText || 0);
  if (document.getElementById("sum-abk-pct")) {
    const pct = sStd > 0 ? Math.min(100, Math.round((sEks / sStd) * 100)) : 0;
    document.getElementById("sum-abk-pct").innerText = `Keterisian Formasi: ${pct}%`;
  }

  const tb = document.getElementById("abk-table-body");
  if (!tb) return res;
  const pageSize = this.abkState?.pageSize || 25;
  const start = ((this.abkState?.page || 1) - 1) * pageSize;

  Array.from(tb.querySelectorAll("tr")).forEach((tr, idx) => {
    const tds = tr.querySelectorAll("td");
    if (tds.length === 9) {
      const editBtn = tr.querySelector("button[onclick*='editABKItem']");
      const idMatch = editBtn ? editBtn.getAttribute("onclick").match(/'([^']+)'/) : null;
      const itemId = idMatch ? idMatch[1] : "";
      const chkTd = document.createElement("td");
      chkTd.className = "px-3 py-2 text-center";
      chkTd.innerHTML = `<input type="checkbox" value="${itemId}" onchange="PANDAWA_APP.updateAbkBulkBar()" class="abk-row-chk" />`;
      tr.insertBefore(chkTd, tds[0]);
    } else if (tds.length === 1) {
      tds[0].setAttribute("colspan", "10");
    }
  });
  if (document.getElementById("abk-check-all")) document.getElementById("abk-check-all").checked = false;
  this.updateAbkBulkBar();
  return res;
};

// Masukan Kritis Terakhir: Mode Edit Cepat Langsung di Sel ABK (K) & Rekom Kemenkes
PANDAWA_APP.quickSaveAbkNum = function(id, field, val) {
  const item = this.state.standarABK.find(x => x.id === id);
  if (!item) return;
  const num = Math.max(0, parseInt(val, 10) || 0);
  if (item[field] === num) return;
  item[field] = num;
  this.saveStorage();
  this.renderAll();
};

const _origRenderAbkFastEdit = PANDAWA_APP.renderPetaJabatan.bind(PANDAWA_APP);
PANDAWA_APP.renderPetaJabatan = function() {
  const res = _origRenderAbkFastEdit();
  const tb = document.getElementById("abk-table-body");
  if (!tb) return res;
  Array.from(tb.querySelectorAll("tr")).forEach(tr => {
    const tds = tr.querySelectorAll("td");
    if (tds.length !== 10) return;
    const chk = tds[0].querySelector("input");
    const itemId = chk ? chk.value : "";
    if (!itemId) return;
    const abkVal = parseInt(tds[6].innerText.trim(), 10) || 0;
    tds[6].innerHTML = `<input type="number" min="0" value="${abkVal}" onchange="PANDAWA_APP.quickSaveAbkNum('${itemId}','kebutuhanABK',this.value)" class="w-16 text-center font-bold border border-slate-300 focus:border-teal-600 rounded px-1 py-0.5 bg-amber-50/40" />`;
  });
  return res;
};

// Ekstensi Integrasi Urusan Kepegawaian: Generator Surat Resmi (SPPT/SPMT/KGB) & Proyeksi KP
PANDAWA_APP.cetakDokumenPegawai = function(p, jenis) {
  const nextKgb = p.tmtKgbTerakhir ? this.addYears(p.tmtKgbTerakhir, 2) : "-";
  const bupTgl = p.tglLahir ? this.hitungTglBUP(p.tglLahir, p.bupUsia || 58) : "-";
  const kop = `<div style="text-align:center;border-bottom:3px double #000;padding-bottom:8px;margin-bottom:16px;">
    <div style="font-size:13px;font-weight:bold;">PEMERINTAH KABUPATEN KUPANG</div>
    <div style="font-size:15px;font-weight:bold;">DINAS KESEHATAN, PENGENDALIAN PENDUDUK DAN KELUARGA BERENCANA</div>
    <div style="font-size:11px;">Jalan Timor Raya Km. 36 Oelamasi – Kabupaten Kupang, Nusa Tenggara Timur</div>
  </div>`;
  const ttd = `<div style="margin-top:36px;float:right;width:260px;text-align:center;font-size:12px;">
    Oelamasi, ${this.state.cutoffDate}<br/>Kepala Dinas Kesehatan, Pengendalian Penduduk<br/>dan Keluarga Berencana Kabupaten Kupang,<br/><br/><br/><br/>
    <b><u>____________________________________</u></b><br/>NIP. ........................................
  </div>`;

  let isi = "";
  if (jenis === "SPPT") {
    isi = `<h4 style="text-align:center;text-decoration:underline;margin-bottom:4px;">SURAT PERINTAH PENUGASAN SEMENTARA (SPPT)</h4>
      <p style="text-align:center;margin-top:0;">Nomor: 800 / ....... / DINKES-P2KB / 2026</p>
      <p>Yang bertanda tangan di bawah ini Kepala Dinas Kesehatan, Pengendalian Penduduk dan Keluarga Berencana Kabupaten Kupang, memerintahkan kepada:</p>
      <table style="width:100%;margin:10px 0;"><tr><td style="width:160px;">Nama</td><td>: <b>${p.nama}</b></td></tr><tr><td>NIP / NI PPPK</td><td>: ${p.nip || "-"}</td></tr><tr><td>Pangkat / Gol. Ruang</td><td>: ${p.pangkat || "-"} (${p.golRuang || "-"})</td></tr><tr><td>Jabatan</td><td>: ${p.jabatan || "-"}</td></tr><tr><td>Unit Kerja Asal</td><td>: ${p.spptAsalPuskesmas || p.unitPenempatan || "-"}</td></tr></table>
      <p>Terhitung mulai tanggal <b>${p.spptTanggal || this.state.cutoffDate}</b> ditugaskan untuk melaksanakan tugas pelayanan kesehatan pada <b>${p.tempatBertugas || p.unitPenempatan}</b> sampai dengan diterbitkannya surat keputusan lebih lanjut.</p>`;
  } else if (jenis === "SPMT") {
    isi = `<h4 style="text-align:center;text-decoration:underline;margin-bottom:4px;">SURAT PERNYATAAN MELAKSANAKAN TUGAS (SPMT)</h4>
      <p style="text-align:center;margin-top:0;">Nomor: 800 / ....... / DINKES-P2KB / 2026</p>
      <p>Dengan ini menyatakan bahwa pegawai tersebut di bawah ini:</p>
      <table style="width:100%;margin:10px 0;"><tr><td style="width:160px;">Nama</td><td>: <b>${p.nama}</b></td></tr><tr><td>NIP / NI PPPK</td><td>: ${p.nip || "-"}</td></tr><tr><td>Jabatan</td><td>: ${p.jabatan || "-"}</td></tr><tr><td>Unit Penempatan</td><td>: <b>${p.tempatBertugas || p.unitPenempatan}</b></td></tr></table>
      <p>Telah nyata melaksanakan tugas sejak tanggal <b>${p.tmtCpnsPppk || this.state.cutoffDate}</b> pada unit kerja tersebut di atas sesuai ketentuan yang berlaku.</p>`;
  } else if (jenis === "KGB") {
    isi = `<h4 style="text-align:center;text-decoration:underline;margin-bottom:4px;">NOTA PENGANTAR USULAN KENAIKAN GAJI BERKALA (KGB)</h4>
      <p style="text-align:center;margin-top:0;">Nomor: 822.3 / ....... / DINKES-P2KB / 2026</p>
      <p>Disampaikan kepada Sub Bagian Keuangan Dinkes P2KB Kabupaten Kupang untuk penyesuaian pembayaran gaji berkala atas nama:</p>
      <table style="width:100%;margin:10px 0;"><tr><td style="width:160px;">Nama / NIP</td><td>: <b>${p.nama}</b> / ${p.nip || "-"}</td></tr><tr><td>Pangkat / Golongan</td><td>: ${p.pangkat || "-"} (${p.golRuang || "-"})</td></tr><tr><td>Unit Kerja</td><td>: ${p.unitPenempatan}</td></tr><tr><td>TMT KGB Terakhir</td><td>: ${p.tmtKgbTerakhir || "-"} (Jadwal Berikutnya: <b>${nextKgb}</b>)</td></tr><tr><td>Gaji Lama ➔ Gaji Baru</td><td>: ${this.formatRp(p.gajiLama)} ➔ <b>${this.formatRp(p.gajiBaru)}</b></td></tr></table>`;
  } else {
    isi = `<h4 style="text-align:center;text-decoration:underline;">BIODATA KEPEGAWAIAN</h4>
      <table style="width:100%;margin:10px 0;"><tr><td style="width:170px;">Nama Lengkap</td><td>: <b>${p.nama}</b></td></tr><tr><td>NIP / NI PPPK</td><td>: ${p.nip || "-"}</td></tr><tr><td>Tempat / Tgl Lahir</td><td>: ${p.tglLahir || "-"} (${p.jenisKelamin || "-"})</td></tr><tr><td>Pangkat / Gol. Ruang</td><td>: ${p.pangkat || "-"} (${p.golRuang || "-"})</td></tr><tr><td>Jabatan</td><td>: ${p.jabatan || "-"}</td></tr><tr><td>Pendidikan / Jurusan</td><td>: ${p.pendidikan || "-"} / ${p.jurusan || "-"}</td></tr><tr><td>Unit Penempatan</td><td>: ${p.tempatBertugas || p.unitPenempatan}</td></tr><tr><td>Estimasi KGB Berikutnya</td><td>: ${nextKgb}</td></tr><tr><td>Estimasi Pensiun BUP</td><td>: ${bupTgl}</td></tr></table>`;
  }

  const w = window.open("", "_blank");
  w.document.write(`<html><head><title>Cetak Dokumen - ${p.nama}</title></head><body style="font-family:'Times New Roman',serif;font-size:12pt;padding:36px;line-height:1.55;">${kop}${isi}${ttd}<script>window.print()<\/script></body></html>`);
  w.document.close();
};

const _origShowDetailDoc = PANDAWA_APP.showPegawaiDetail.bind(PANDAWA_APP);
PANDAWA_APP.showPegawaiDetail = function(id) {
  _origShowDetailDoc(id);
  const p = this.state.pegawai.find(x => x.id === id);
  if (!p) return;
  const btn = document.getElementById("prof-btn-print");
  if (btn) {
    btn.onclick = () => {
      const jenis = document.getElementById("prof-surat-type")?.value || "BIODATA";
      this.cetakDokumenPegawai(p, jenis);
    };
  }
};

// Mesin Unduh DUK (Daftar Urut Kepangkatan) Otomatis & Peta Keterhubungan Lintas-Menu Live
PANDAWA_APP.exportDUKExcel = function() {
  const golRank = g => {
    const order = ["IV/e","IV/d","IV/c","IV/b","IV/a","III/d","III/c","III/b","III/a","II/d","II/c","II/b","II/a","I/d","I/c","I/b","I/a","4E","4D","4C","4B","4A","3D","3C","3B","3A","2D","2C","2B","2A"];
    const clean = String(g || "").trim().replace(/\s+/g, "");
    const idx = order.findIndex(x => x.toLowerCase() === clean.toLowerCase());
    return idx >= 0 ? idx : 99;
  };

  const pnsList = [...this.state.pegawai]
    .filter(p => p.statusPegawai === "PNS" || String(p.nip || "").replace(/\D/g, "").length >= 18)
    .sort((a, b) => {
      const rDiff = golRank(a.golRuang) - golRank(b.golRuang);
      if (rDiff !== 0) return rDiff;
      const tmtA = this.parseAnyDate ? (this.parseAnyDate(a.tmtCpnsPppk)?.getTime() || 9e15) : 9e15;
      const tmtB = this.parseAnyDate ? (this.parseAnyDate(b.tmtCpnsPppk)?.getTime() || 9e15) : 9e15;
      if (tmtA !== tmtB) return tmtA - tmtB;
      return String(a.nama || "").localeCompare(String(b.nama || ""), "id");
    });

  const rows = pnsList.map((p, idx) => [
    idx + 1, p.nama || "-", p.nip || "-", p.pangkat || "-", p.golRuang || "-",
    p.jabatan || "-", p.tmtCpnsPppk || "-", p.pendidikan || "-", p.jurusan || "-",
    p.tglLahir || "-", p.unitPenempatan || "-"
  ]);

  window.EXPORT_MODULE.exportMultiSheetXLSX([{
    sheetName: "DUK ASN DINKES",
    title: "DAFTAR URUT KEPANGKATAN (DUK) PEGAWAI NEGERI SIPIL",
    subtitle: `Dinas Kesehatan, P2KB Kabupaten Kupang · Cut-Off: ${this.state.cutoffDate}`,
    headers: ["NO URUT", "NAMA PEGAWAI", "NIP", "PANGKAT", "GOL.RUANG", "JABATAN", "TMT CPNS", "PENDIDIKAN", "JURUSAN", "TGL LAHIR", "UNIT KERJA"],
    rows
  }], `DUK_RESMI_DINKESP2KB_${this.state.cutoffDate}.xlsx`);
};

const _origRenderAllMap = PANDAWA_APP.renderAll.bind(PANDAWA_APP);
PANDAWA_APP.renderAll = function() {
  _origRenderAllMap();
  const box = document.getElementById("pandawa-integration-map");
  if (!box) return;
  const totPgw = this.state.pegawai.length;
  const totAbk = this.state.standarABK.length;
  const totAsn = this.state.pegawai.filter(p => p.statusPegawai !== "Non-ASN").length;
  const tubelCnt = this.state.pegawai.filter(p => this.isTubelAktif(p, this.state.cutoffDate)).length;

  box.innerHTML = `
    <div onclick="switchTab('pegawai')" class="p-3 rounded-xl bg-teal-50/80 border border-teal-200 cursor-pointer hover:border-teal-500 transition">
      <span class="text-[10px] font-extrabold text-teal-800 uppercase block">1. Sumber Data Utama</span>
      <b class="text-sm text-slate-900">👥 Master Pegawai (${totPgw})</b>
      <p class="text-[11px] text-slate-600 mt-1">Mengalir otomatis ke Peta Jabatan, Radar & Keuangan (${tubelCnt} Tubel dikecualikan dari ABK).</p>
    </div>
    <div onclick="switchTab('petajabatan')" class="p-3 rounded-xl bg-emerald-50/80 border border-emerald-200 cursor-pointer hover:border-emerald-500 transition">
      <span class="text-[10px] font-extrabold text-emerald-800 uppercase block">2. Analisis Formasi</span>
      <b class="text-sm text-slate-900">🗺️ Peta Jabatan (${totAbk} Formasi)</b>
      <p class="text-[11px] text-slate-600 mt-1">Menghitung B - K otomatis & menyalurkan Top-6 kekurangan ke Dashboard serta kandidat SPPT.</p>
    </div>
    <div onclick="switchTab('keuangan')" class="p-3 rounded-xl bg-amber-50/80 border border-amber-200 cursor-pointer hover:border-amber-500 transition">
      <span class="text-[10px] font-extrabold text-amber-900 uppercase block">3. Sinkronisasi Gaji</span>
      <b class="text-sm text-slate-900">💰 Sub Bag. Keuangan (${totAsn} ASN)</b>
      <p class="text-[11px] text-slate-600 mt-1">Menyaring jatuh tempo KGB 2 tahunan & menyiapkan Nota Pengantar KGB siap cetak.</p>
    </div>
    <div onclick="switchTab('dashboard')" class="p-3 rounded-xl bg-sky-50/80 border border-sky-200 cursor-pointer hover:border-sky-500 transition">
      <span class="text-[10px] font-extrabold text-sky-900 uppercase block">4. Kendali Eksekutif</span>
      <b class="text-sm text-slate-900">📊 Dashboard & Radar</b>
      <p class="text-[11px] text-slate-600 mt-1">Memantau peringatan KGB, STR Nakes, Kontrak PPPK, Pensiun BUP & sebaran 36 unit kerja.</p>
    </div>`;
};

// Perbaikan Presisi Bug Menu Menumpuk: Pastikan Seluruh 8 Tab & 8 Tombol Saling Bergantian (Eksklusif 1 Tab)
window.switchTab = function(t) {
  const allTabs = ["dashboard", "pegawai", "layanan", "keuangan", "petajabatan", "template", "notifikasi", "pengaturan"];
  allTabs.forEach(x => {
    const el = document.getElementById("tab-" + x);
    const btn = document.getElementById("btn-" + x);
    if (el) el.classList.add("hidden");
    if (btn) {
      btn.classList.remove("nav-active", "bg-teal-700", "text-white");
      btn.classList.add("text-teal-100");
    }
  });
  const targetEl = document.getElementById("tab-" + t);
  const targetBtn = document.getElementById("btn-" + t);
  if (targetEl) targetEl.classList.remove("hidden");
  if (targetBtn) {
    targetBtn.classList.add("nav-active", "bg-teal-700", "text-white");
    targetBtn.classList.remove("text-teal-100");
  }
  if (window.applyAdaptiveLayout) window.applyAdaptiveLayout(t);
  if (t === "layanan" && window.PANDAWA_LAYANAN) PANDAWA_LAYANAN.render();
  if (t === "pengaturan" && window.PANDAWA_AUTH && PANDAWA_AUTH.renderUserTable) PANDAWA_AUTH.renderUserTable();
  if (t === "pengaturan" && window.PANDAWA_LANDING && PANDAWA_LANDING.renderAdminCMS) PANDAWA_LANDING.renderAdminCMS();
};

// Penyempurnaan Fokus Dashboard: Label Grafik Rapi, Pencarian Radar & Parse Tanggal Universal
const _origRenderDashClean = PANDAWA_APP.renderAll.bind(PANDAWA_APP);
PANDAWA_APP.renderAll = function() {
  _origRenderDashClean();

  // 1. Terapkan pencarian teks pada Radar Peringatan Dini
  const qRadar = (document.getElementById("radar-search-input")?.value || "").toLowerCase().trim();
  const rb = document.getElementById("radar-table-body");
  if (rb && qRadar) {
    Array.from(rb.querySelectorAll("tr")).forEach(tr => {
      tr.style.display = tr.innerText.toLowerCase().includes(qRadar) ? "" : "none";
    });
  }

  // 2. Rapikan label sumbu-X grafik batang ABK agar tidak terpotong
  if (this.charts && this.charts.abk && Array.isArray(this.charts.abk.data.labels)) {
    this.charts.abk.data.labels = this.charts.abk.data.labels.map(lbl =>
      String(lbl)
        .replace(/^JF\s+/i, "")
        .replace(/Administrator Kesehatan/i, "Adm. Kes")
        .replace(/Penata Layanan Operasional/i, "Penata Layanan")
        .replace(/Pengolah Data dan Informasi/i, "Pengolah Data")
        .replace(/\(\d+\.\s*/g, "(")
    );
    this.charts.abk.update();
  }
};

// Fokus Perbaikan Label Status Radar Peringatan Dini: Selalu Cantumkan Jenis Peringatan (KGB / STR / KONTRAK / PENSIUN)
const _origRenderRadarStatus = PANDAWA_APP.renderAll.bind(PANDAWA_APP);
PANDAWA_APP.renderAll = function() {
  _origRenderRadarStatus();
  const rb = document.getElementById("radar-table-body");
  const rFilter = document.getElementById("radar-filter-type")?.value || "ALL";
  const qRadar = (document.getElementById("radar-search-input")?.value || "").toLowerCase().trim();
  const alerts = window._lastRadarAlerts || [];
  if (!rb || !alerts.length) return;

  const filtered = alerts.filter(a =>
    (rFilter === "ALL" || a.type === rFilter) &&
    (!qRadar || `${a.nama} ${a.unit} ${a.type}`.toLowerCase().includes(qRadar))
  );

  rb.innerHTML = filtered.map(a => {
    const labelJenis = a.type === "KONTRAK" ? "KONTRAK PPPK" : a.type === "PENSIUN" ? "PENSIUN BUP" : a.type;
    const isLate = a.sisa < 0;
    const badgeCls = isLate ? "bg-red-600 text-white" : "bg-amber-100 text-amber-900";
    const badgeTxt = isLate
      ? `${labelJenis} · TERLAMBAT (${Math.abs(a.sisa)} hr)`
      : `${labelJenis} · Jatuh Tempo (${a.sisa} hr)`;

    return `<tr class="hover:bg-slate-50">
      <td class="px-4 py-2 font-bold">${a.nama}<div class="text-xs text-slate-500 font-normal">${a.sub}</div></td>
      <td class="px-4 py-2">${a.unit}</td>
      <td class="px-4 py-2 font-bold">${a.tgl}</td>
      <td class="px-4 py-2"><span class="px-2.5 py-0.5 rounded-full font-bold text-[11px] ${badgeCls}">${badgeTxt}</span></td>
      <td class="px-4 py-2"><button onclick="PANDAWA_APP.openEditPegawai('${a.id}')" class="bg-teal-700 hover:bg-teal-800 text-white px-2.5 py-1 rounded font-bold cursor-pointer">Tindak Lanjuti</button></td>
    </tr>`;
  }).join("") || `<tr><td colspan="5" class="p-4 text-center text-slate-500">Tidak ada jadwal jatuh tempo.</td></tr>`;
};
