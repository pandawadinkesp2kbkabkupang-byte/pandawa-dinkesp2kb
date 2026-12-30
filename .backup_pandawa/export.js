// js/export.js - Mesin Ekspor Excel Resmi Berkop & Warna PANDAWA-DINKESP2KB + Backup JSON

window.EXPORT_MODULE = {
  downloadFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  },

  escapeCSV(val) {
    if (val === null || val === undefined) return '""';
    return `"${String(val).replace(/"/g, '""')}"`;
  },

  // Generator Excel Resmi (.xls) dengan Kop Instansi, Ciri Khas Logo PANDAWA & Warna Hijau Toska
  exportOfficialExcel(title, subtitle, headers, rowsData, filename) {
    const tglCetak = new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
    const colCount = headers.length;
    const thHTML = headers.map(h => `<th style="background-color:#0f766e;color:#ffffff;font-weight:bold;border:1px solid #064e3b;padding:8px;text-align:center;font-size:11pt;">${h}</th>`).join("");
    const trHTML = rowsData.map((row, rIdx) => {
      const bg = rIdx % 2 === 0 ? "#ffffff" : "#f0fdfa";
      const tds = row.map(cell => `<td style="border:1px solid #cbd5e1;padding:6px;background-color:${bg};font-size:10pt;vertical-align:top;">${cell ?? ""}</td>`).join("");
      return `<tr>${tds}</tr>`;
    }).join("");

    const excelDoc = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://w3.org">
      <head><meta charset="UTF-8"></head>
      <body style="font-family:Calibri,Arial,sans-serif;">
        <table>
          <tr>
            <td colspan="${colCount}" style="background-color:#064e3b;color:#fcd34d;font-weight:bold;font-size:10pt;padding:6px 10px;">
              ✚ PANDAWA-DINKESP2KB | PANGKALAN DATA KEPEGAWAIAN
            </td>
          </tr>
          <tr>
            <td colspan="${colCount}" style="background-color:#0f766e;color:#ffffff;font-weight:bold;font-size:14pt;text-align:center;padding:10px;">
              PEMERINTAH KABUPATEN KUPANG<br/>
              DINAS KESEHATAN, PENGENDALIAN PENDUDUK DAN KELUARGA BERENCANA
            </td>
          </tr>
          <tr>
            <td colspan="${colCount}" style="background-color:#ccfbf1;color:#064e3b;font-size:10pt;text-align:center;padding:5px;border-bottom:3px solid #064e3b;">
              Jl. Timor Raya Km. 36, Naibonat – Kabupaten Kupang, Nusa Tenggara Timur
            </td>
          </tr>
          <tr><td colspan="${colCount}" style="height:10px;"></td></tr>
          <tr><td colspan="${colCount}" style="font-weight:bold;font-size:12pt;color:#0f172a;text-align:center;">${title}</td></tr>
          <tr><td colspan="${colCount}" style="font-size:10pt;color:#475569;text-align:center;">${subtitle} • Dicetak via PANDAWA pada ${tglCetak}</td></tr>
          <tr><td colspan="${colCount}" style="height:10px;"></td></tr>
          <thead><tr>${thHTML}</tr></thead>
          <tbody>${trHTML}</tbody>
          <tr><td colspan="${colCount}" style="height:18px;"></td></tr>
          <tr>
            <td colspan="${Math.max(1, colCount - 3)}"></td>
            <td colspan="3" style="text-align:center;font-size:10pt;">
              Naibonat, ${tglCetak}<br/>
              <b>Admin Urusan Kepegawaian</b><br/>
              Sub Bagian Umum dan Kepegawaian<br/><br/><br/>
              <u>( .................................................... )</u>
            </td>
          </tr>
        </table>
      </body></html>`;

    this.downloadFile("\uFEFF" + excelDoc, filename.replace(/\.csv$/i, ".xls"), "application/vnd.ms-excel;charset=utf-8;");
  },

  exportFormatDinkes(pegawaiList) {
    const filtered = pegawaiList.filter(p => p.kategoriUnit === "Dinkes" || p.kategoriUnit === "Labkesda");
    const headers = ["NO", "NAMA PEGAWAI", "TANGGAL LAHIR", "JENIS KELAMIN", "NIP", "NIK", "PANGKAT", "GOL.RUANG", "JABATAN", "PENDIDIKAN", "JURUSAN", "TMT CPNS/ AWAL BERTUGAS (PPPK)", "TUGAS BELAJAR (MULAI)", "TUGAS BELAJAR (SELESAI)", "TANGGAL SPPT", "ASAL PUSKESMAS", "ASAL BIDANG/ SUB BAGIAN", "KETERANGAN"];
    const rows = filtered.map((p, i) => [i + 1, p.nama, p.tglLahir, p.jenisKelamin, `'${p.nip}`, `'${p.nik}`, p.pangkat, p.golRuang, p.jabatan, p.pendidikan, p.jurusan, p.tmtCpnsPppk, p.tubelMulai || "-", p.tubelSelesai || "-", p.spptTanggal || "-", p.spptAsalPuskesmas || "-", p.unitPenempatan, `${p.statusPegawai} | ${p.keterangan || ""}`]);
    this.exportOfficialExcel("UPDATE DATA PEGAWAI DINAS KESEHATAN, PENGENDALIAN PENDUDUK DAN KB", "Unit Kerja: Dinas Induk & UPTD Labkesda Kabupaten Kupang", headers, rows, "UPDATE_DATA_PEGAWAI_DINKESP2KB_2026.xls");
  },

  exportFormatPuskesmas(pegawaiList, unitFilter = "ALL") {
    let filtered = pegawaiList.filter(p => p.kategoriUnit === "Puskesmas");
    if (unitFilter !== "ALL") filtered = filtered.filter(p => p.unitPenempatan === unitFilter);
    const headers = ["NO", "NAMA PEGAWAI", "TANGGAL LAHIR", "JENIS KELAMIN", "NIP", "PANGKAT", "GOL.RUANG", "JABATAN", "PENDIDIKAN", "JURUSAN", "TMT CPNS/ AWAL BERTUGAS (PPPK)", "TUGAS BELAJAR (MULAI)", "TUGAS BELAJAR (SELESAI)", "TANGGAL SPPT", "ASAL PUSKESMAS", "TEMPAT BERTUGAS (PUSKESMAS/PUSTU)", "KETERANGAN"];
    const rows = filtered.map((p, i) => [i + 1, p.nama, p.tglLahir, p.jenisKelamin, `'${p.nip}`, p.pangkat, p.golRuang, p.jabatan, p.pendidikan, p.jurusan, p.tmtCpnsPppk, p.tubelMulai || "-", p.tubelSelesai || "-", p.spptTanggal || "-", p.spptAsalPuskesmas || "-", `${p.unitPenempatan}${p.tempatBertugas ? " - " + p.tempatBertugas : ""}`, `${p.statusPegawai} | ${p.keterangan || ""}`]);
    const sub = unitFilter !== "ALL" ? `Unit: ${unitFilter}` : "Seluruh UPTD Puskesmas se-Kabupaten Kupang";
    this.exportOfficialExcel("UPDATE DATA PEGAWAI UPTD PUSKESMAS", sub, headers, rows, "UPDATE_DATA_PEGAWAI_PUSKESMAS_2026.xls");
  },

  exportRekapKeuangan(pegawaiList) {
    const headers = ["NO", "TGL VALIDASI UP", "NAMA PEGAWAI", "NIP / NI PPPK", "STATUS", "UNIT KERJA", "GOL. RUANG", "NOMOR SK TERBARU", "TMT BERLAKU", "GAJI POKOK LAMA (RP)", "GAJI POKOK BARU (RP)", "STATUS KGB"];
    const rows = pegawaiList.filter(p => p.statusPegawai !== "Non-ASN").map((p, i) => [i + 1, p.tglUpdate, p.nama, `'${p.nip}`, p.statusPegawai, p.unitPenempatan, p.golRuang, p.noSkTerakhir, p.tmtKgbTerakhir || "-", p.gajiLama || 0, p.gajiBaru || 0, p.statusKgb || "Normal"]);
    this.exportOfficialExcel("REKAPITULASI PERUBAHAN GAJI BERKALA (KGB) & PANGKAT", "Dokumen Sinkronisasi Sub Bagian Umum & Kepegawaian ke Sub Bagian Keuangan", headers, rows, "SINKRONISASI_KEUANGAN_KGB_DINKESP2KB.xls");
  },

  exportRekapSebaranUnit(pegawaiList, allUnits) {
    const headers = ["NO", "UNIT PENEMPATAN (BIDANG / LABKESDA / PUSKESMAS)", "PNS", "PPPK", "NON-ASN", "PENUGASAN SPPT", "TOTAL PEGAWAI AKTIF"];
    const rows = [];
    allUnits.forEach(u => {
      const list = pegawaiList.filter(p => p.unitPenempatan === u);
      if (!list.length) return;
      rows.push([rows.length + 1, u, list.filter(p => p.statusPegawai === "PNS").length, list.filter(p => p.statusPegawai === "PPPK").length, list.filter(p => p.statusPegawai === "Non-ASN").length, list.filter(p => p.spptTanggal).length, list.length]);
    });
    this.exportOfficialExcel("REKAPITULASI SEBARAN PEGAWAI AKTIF PER UNIT KERJA", "Dinas Kesehatan, Pengendalian Penduduk dan KB Kabupaten Kupang", headers, rows, "REKAP_SEBARAN_PEGAWAI_PANDAWA.xls");
  },

  backupDatabaseJSON(stateObj) {
    const payload = { app: "PANDAWA-DINKESP2KB", exportedAt: new Date().toISOString(), data: stateObj };
    this.downloadFile(JSON.stringify(payload, null, 2), `BACKUP_PANDAWA_${new Date().toISOString().split("T")[0]}.json`, "application/json");
  }
};

// Mesin Ekspor Multi-Sheet Excel Asli (.XLSX) Berkop Resmi PANDAWA-DINKESP2KB
window.EXPORT_MODULE.exportMultiSheetXLSX = function(sheetsConfig, filename) {
  if (!window.XLSX) {
    alert("Pustaka Excel sedang dimuat, silakan pastikan koneksi internet aktif atau coba beberapa detik lagi.");
    return;
  }
  const wb = window.XLSX.utils.book_new();
  const tglCetak = new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });

  sheetsConfig.forEach(cfg => {
    const aoa = [
      ["PANDAWA-DINKESP2KB | PLATFORM LAYANAN KEPEGAWAIAN TERPADU"],
      ["PEMERINTAH KABUPATEN KUPANG - DINAS KESEHATAN, PENGENDALIAN PENDUDUK DAN KB"],
      ["SUB BAGIAN UMUM DAN KEPEGAWAIAN (URUSAN KEPEGAWAIAN) • Jl. Timor Raya Km. 36, Naibonat – Kab. Kupang"],
      [],
      [cfg.title],
      [`${cfg.subtitle} • Dicetak pada ${tglCetak}`],
      [],
      cfg.headers,
      ...cfg.rows,
      [],
      ["", "", "", "", `Naibonat, ${tglCetak}`],
      ["", "", "", "", "Admin Urusan Kepegawaian Sub Bag. UP"]
    ];

    const ws = window.XLSX.utils.aoa_to_sheet(aoa);
    const colCount = cfg.headers.length;
    ws["!merges"] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: Math.max(0, colCount - 1) } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: Math.max(0, colCount - 1) } },
      { s: { r: 2, c: 0 }, e: { r: 2, c: Math.max(0, colCount - 1) } },
      { s: { r: 4, c: 0 }, e: { r: 4, c: Math.max(0, colCount - 1) } },
      { s: { r: 5, c: 0 }, e: { r: 5, c: Math.max(0, colCount - 1) } }
    ];
    ws["!cols"] = cfg.headers.map((h, i) => ({ wch: i === 0 ? 6 : Math.max(16, String(h).length + 5) }));
    window.XLSX.utils.book_append_sheet(wb, ws, cfg.sheetName.slice(0, 31));
  });

  window.XLSX.writeFile(wb, filename);
};
