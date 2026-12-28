// js/export.js - Modul Ekspor Template Resmi Dinkes, Puskesmas, Keuangan & Backup JSON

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
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  },

  // 1. Ekspor Format UPDATE DATA PEGAWAI DINAS KESEHATAN (18 Kolom Resmi)
  exportFormatDinkes(pegawaiList) {
    const filtered = pegawaiList.filter(p => p.kategoriUnit === "Dinkes" || p.kategoriUnit === "Labkesda");
    const rows = [
      ["UPDATE DATA PEGAWAI DINAS KESEHATAN, PENGENDALIAN PENDUDUK DAN KELUARGA BERENCANA"],
      [],
      [
        "NO", "NAMA PEGAWAI", "TANGGAL LAHIR", "JENIS KELAMIN", "NIP", "NIK",
        "PANGKAT", "GOL.RUANG", "JABATAN", "PENDIDIKAN", "JURUSAN",
        "TMT CPNS/ AWAL BERTUGAS (PPPK)", "TUGAS BELAJAR (MULAI)", "TUGAS BELAJAR (SELESAI)",
        "TANGGAL SPPT", "ASAL PUSKESMAS", "ASAL BIDANG/ SUB BAGIAN", "KETERANGAN"
      ]
    ];

    filtered.forEach((p, idx) => {
      rows.push([
        idx + 1,
        p.nama,
        p.tglLahir,
        p.jenisKelamin,
        `'${p.nip}`,
        `'${p.nik}`,
        p.pangkat,
        p.golRuang,
        p.jabatan,
        p.pendidikan,
        p.jurusan,
        p.tmtCpnsPppk,
        p.tubelMulai || "-",
        p.tubelSelesai || "-",
        p.spptTanggal || "-",
        p.spptAsalPuskesmas || "-",
        p.unitPenempatan,
        `${p.statusPegawai} | ${p.keterangan || ""}`
      ]);
    });

    const csvContent = rows.map(r => r.map(this.escapeCSV).join(",")).join("\n");
    this.downloadFile("\uFEFF" + csvContent, "UPDATE_DATA_PEGAWAI_DINKESP2KB_2026.csv", "text/csv;charset=utf-8;");
  },

  // 2. Ekspor Format UPDATE DATA PEGAWAI PUSKESMAS (17 Kolom Resmi)
  exportFormatPuskesmas(pegawaiList, unitFilter = "ALL") {
    let filtered = pegawaiList.filter(p => p.kategoriUnit === "Puskesmas");
    if (unitFilter !== "ALL") {
      filtered = filtered.filter(p => p.unitPenempatan === unitFilter);
    }

    const judul = unitFilter !== "ALL" ? `UPDATE DATA PEGAWAI ${unitFilter.toUpperCase()}` : "UPDATE DATA PEGAWAI SELURUH PUSKESMAS KAB. KUPANG";
    const rows = [
      [judul],
      [],
      [
        "NO", "NAMA PEGAWAI", "TANGGAL LAHIR", "JENIS KELAMIN", "NIP",
        "PANGKAT", "GOL.RUANG", "JABATAN", "PENDIDIKAN", "JURUSAN",
        "TMT CPNS/ AWAL BERTUGAS (PPPK)", "TUGAS BELAJAR (MULAI)", "TUGAS BELAJAR (SELESAI)",
        "TANGGAL SPPT", "ASAL PUSKESMAS", "TEMPAT BERTUGAS (PUSKESMAS/PUSTU)", "KETERANGAN"
      ]
    ];

    filtered.forEach((p, idx) => {
      rows.push([
        idx + 1,
        p.nama,
        p.tglLahir,
        p.jenisKelamin,
        `'${p.nip}`,
        p.pangkat,
        p.golRuang,
        p.jabatan,
        p.pendidikan,
        p.jurusan,
        p.tmtCpnsPppk,
        p.tubelMulai || "-",
        p.tubelSelesai || "-",
        p.spptTanggal || "-",
        p.spptAsalPuskesmas || "-",
        `${p.unitPenempatan}${p.tempatBertugas ? " - " + p.tempatBertugas : ""}`,
        `${p.statusPegawai} | ${p.keterangan || ""}`
      ]);
    });

    const csvContent = rows.map(r => r.map(this.escapeCSV).join(",")).join("\n");
    this.downloadFile("\uFEFF" + csvContent, "UPDATE_DATA_PEGAWAI_PUSKESMAS_2026.csv", "text/csv;charset=utf-8;");
  },

  // 3. Ekspor Sinkronisasi Gaji / KGB untuk Sub Bag. Keuangan
  exportRekapKeuangan(pegawaiList) {
    const rows = [
      ["REKAPITULASI PERUBAHAN GAJI BERKALA (KGB) & PANGKAT - SUB BAG. KEUANGAN DINKESP2KB"],
      [],
      [
        "NO", "TGL VALIDASI UP", "NAMA PEGAWAI", "NIP / NI PPPK", "STATUS",
        "UNIT KERJA", "GOL. RUANG", "NOMOR SK TERBARU", "TMT BERLAKU",
        "GAJI POKOK LAMA (RP)", "GAJI POKOK BARU (RP)", "STATUS KGB"
      ]
    ];

    pegawaiList.forEach((p, idx) => {
      rows.push([
        idx + 1,
        p.tglUpdate,
        p.nama,
        `'${p.nip}`,
        p.statusPegawai,
        p.unitPenempatan,
        p.golRuang,
        p.noSkTerakhir,
        p.tmtKgbTerakhir,
        p.gajiLama || 0,
        p.gajiBaru || 0,
        p.statusKgb || "Normal"
      ]);
    });

    const csvContent = rows.map(r => r.map(this.escapeCSV).join(",")).join("\n");
    this.downloadFile("\uFEFF" + csvContent, "SINKRONISASI_KEUANGAN_KGB_DINKESP2KB.csv", "text/csv;charset=utf-8;");
  },

  // 4. Backup Lengkap Database Lokal (.JSON)
  backupDatabaseJSON(stateObj) {
    const payload = {
      app: "PANDAWA-DINKESP2KB",
      exportedAt: new Date().toISOString(),
      data: stateObj
    };
    this.downloadFile(JSON.stringify(payload, null, 2), `BACKUP_PANDAWA_${new Date().toISOString().split("T")[0]}.json`, "application/json");
  }
};

// Tambahan Tahap 3: Mesin Import Massal CSV (Template Dinkes & Puskesmas)
window.EXPORT_MODULE.importCSVFile = function(event, callback) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const lines = reader.result.split(/\r?\n/).filter(l => l.trim() !== "");
    const imported = [];
    for (let i = 0; i < lines.length; i++) {
      const cols = lines[i].split(",").map(c => c.replace(/^"|"$/g, "").replace(/^'/, "").trim());
      if (!cols[1] || cols[1].toUpperCase().includes("NAMA PEGAWAI") || cols[0].toUpperCase() === "NO") continue;
      const isDinkesFormat = cols.length >= 18;
      imported.push({
        id: "PGW-IMP-" + Date.now() + "-" + i,
        nama: cols[1] || "-",
        tglLahir: cols[2] || "",
        jenisKelamin: cols[3] || "Laki-Laki",
        nip: cols[4] || "-",
        nik: isDinkesFormat ? (cols[5] || "") : "",
        statusPegawai: (cols[4] && cols[4].length >= 18) ? "PNS" : "Non-ASN",
        pangkat: isDinkesFormat ? (cols[6] || "") : (cols[5] || ""),
        golRuang: isDinkesFormat ? (cols[7] || "") : (cols[6] || ""),
        jabatan: isDinkesFormat ? (cols[8] || "") : (cols[7] || ""),
        pendidikan: isDinkesFormat ? (cols[9] || "S1") : (cols[8] || "D III"),
        jurusan: isDinkesFormat ? (cols[10] || "") : (cols[9] || ""),
        tmtCpnsPppk: isDinkesFormat ? (cols[11] || "") : (cols[10] || ""),
        tmtKgbTerakhir: isDinkesFormat ? (cols[11] || "") : (cols[10] || ""),
        statusKgb: "Normal",
        gajiLama: 0,
        gajiBaru: 0,
        noSkTerakhir: "Hasil Import CSV",
        kontrakBerakhir: "",
        strExp: "",
        sipExp: "",
        bupUsia: 58,
        tubelMulai: isDinkesFormat ? (cols[12] === "-" ? "" : cols[12]) : (cols[11] === "-" ? "" : cols[11]),
        tubelSelesai: isDinkesFormat ? (cols[13] === "-" ? "" : cols[13]) : (cols[12] === "-" ? "" : cols[12]),
        spptTanggal: isDinkesFormat ? (cols[14] === "-" ? "" : cols[14]) : (cols[13] === "-" ? "" : cols[13]),
        spptAsalPuskesmas: isDinkesFormat ? (cols[15] === "-" ? "" : cols[15]) : (cols[14] === "-" ? "" : cols[14]),
        kategoriUnit: isDinkesFormat ? "Dinkes" : "Puskesmas",
        unitPenempatan: isDinkesFormat ? (cols[16] || "4. Sub Bagian Umum dan Kepegawaian") : (cols[15] || "UPTD Puskesmas Naibonat"),
        tempatBertugas: isDinkesFormat ? "Dinkes Induk" : (cols[15] || ""),
        keterangan: isDinkesFormat ? (cols[17] || "") : (cols[16] || ""),
        fileName: "Import_CSV.pdf",
        fileDataUrl: "",
        tglUpdate: new Date().toISOString().split("T")[0]
      });
    }
    callback(imported);
  };
  reader.readAsText(file);
};
