// js/auth.js - Sistem Keamanan, CAPTCHA, RBAC & Manajemen Super Admin PANDAWA-DINKESP2KB

window.PANDAWA_AUTH = {
  captchaCode: "",
  failCount: 0,
  lockUntil: 0,

  initUsers() {
    const saved = localStorage.getItem("pandawa_users_v1");
    if (!saved) {
      const defaultUsers = [
        {
          id: "USR-SUPER-01",
          nama: "Super Admin Kepegawaian Dinkes",
          username: "superadmin",
          password: "Kupang@2026",
          role: "SUPER_ADMIN",
          unit: "Sub Bag. Umum dan Kepegawaian",
          aktif: true,
          dibuatPada: "2026-12-29"
        }
      ];
      localStorage.setItem("pandawa_users_v1", JSON.stringify(defaultUsers));
    }
  },

  getUsers() {
    this.initUsers();
    return JSON.parse(localStorage.getItem("pandawa_users_v1") || "[]");
  },

  saveUsers(list) {
    localStorage.setItem("pandawa_users_v1", JSON.stringify(list));
  },

  getSession() {
    const raw = sessionStorage.getItem("pandawa_session_v1");
    return raw ? JSON.parse(raw) : null;
  },

  generateCaptcha() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "";
    for (let i = 0; i < 5; i++) code += chars.charAt(Math.floor(Math.random() * chars.length));
    this.captchaCode = code;

    const canvas = document.getElementById("captcha-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#f0fdfa";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (let i = 0; i < 6; i++) {
      ctx.strokeStyle = i % 2 === 0 ? "#0d9488" : "#94a3b8";
      ctx.beginPath();
      ctx.moveTo(Math.random() * canvas.width, Math.random() * canvas.height);
      ctx.lineTo(Math.random() * canvas.width, Math.random() * canvas.height);
      ctx.stroke();
    }

    ctx.font = "bold 22px monospace";
    ctx.fillStyle = "#0f172a";
    ctx.textBaseline = "middle";
    for (let i = 0; i < code.length; i++) {
      ctx.save();
      ctx.translate(22 + i * 24, 21);
      ctx.rotate((Math.random() - 0.5) * 0.35);
      ctx.fillText(code[i], 0, 0);
      ctx.restore();
    }
  },
  openLoginModal() {
    if (this.getSession()) {
      this.enterAuthorizedApp();
      return;
    }
    this.generateCaptcha();
    document.getElementById("auth-err").classList.add("hidden");
    document.getElementById("login-modal").classList.replace("hidden", "flex");
  },

  closeLoginModal() {
    document.getElementById("login-modal").classList.replace("flex", "hidden");
  },

  handleLogin(e) {
    e.preventDefault();
    const errBox = document.getElementById("auth-err");
    if (Date.now() < this.lockUntil) {
      errBox.innerText = "Terlalu banyak percobaan gagal. Tunggu 30 detik lalu coba lagi.";
      errBox.classList.remove("hidden");
      return;
    }

    const u = document.getElementById("auth-user").value.trim();
    const p = document.getElementById("auth-pass").value;
    const cap = document.getElementById("auth-captcha").value.trim().toUpperCase();

    if (cap !== this.captchaCode) {
      this.failCount++;
      this.generateCaptcha();
      document.getElementById("auth-captcha").value = "";
      errBox.innerText = "Kode CAPTCHA tidak cocok! Silakan masukkan kode baru.";
      errBox.classList.remove("hidden");
      if (this.failCount >= 3) { this.lockUntil = Date.now() + 30000; this.failCount = 0; }
      return;
    }

    const found = this.getUsers().find(x => x.username === u && x.password === p);
    if (!found) {
      this.failCount++;
      this.generateCaptcha();
      errBox.innerText = "Username atau kata sandi tidak valid!";
      errBox.classList.remove("hidden");
      if (this.failCount >= 3) { this.lockUntil = Date.now() + 30000; this.failCount = 0; }
      return;
    }

    if (!found.aktif) {
      errBox.innerText = "Akun ini sedang dinonaktifkan oleh Super Admin.";
      errBox.classList.remove("hidden");
      return;
    }

    this.failCount = 0;
    sessionStorage.setItem("pandawa_session_v1", JSON.stringify({
      id: found.id, nama: found.nama, username: found.username, role: found.role, unit: found.unit
    }));
    document.getElementById("login-form").reset();
    this.closeLoginModal();
    this.enterAuthorizedApp();
  },

  enterAuthorizedApp() {
    const sess = this.getSession();
    if (!sess) return;
    document.getElementById("landing-view").classList.add("hidden");
    document.getElementById("app-view").classList.remove("hidden");
    if (window.PANDAWA_APP) PANDAWA_APP.init();
    this.applyRolePermissions(sess);
    this.renderUserTable();
    if (window.PANDAWA_APP && PANDAWA_APP.logActivity) {
      PANDAWA_APP.logActivity(`Login ke sistem (${sess.nama} - ${sess.role})`);
    }
  },

  logout() {
    sessionStorage.removeItem("pandawa_session_v1");
    document.getElementById("app-view").classList.add("hidden");
    document.getElementById("landing-view").classList.remove("hidden");
  },

  applyRolePermissions(sess) {
    const infoEl = document.getElementById("sidebar-user-info");
    if (infoEl) infoEl.innerHTML = `<p class="font-bold text-white">${sess.nama}</p><p class="text-[11px] text-amber-300 font-semibold">${sess.role} • @${sess.username}</p>`;

    const btnSet = document.getElementById("btn-pengaturan");
    if (btnSet) btnSet.style.display = sess.role === "SUPER_ADMIN" ? "block" : "none";

    const isReadOnly = (sess.role === "PIMPINAN" || sess.role === "KEUANGAN");
    document.querySelectorAll("[data-write-action='true']").forEach(el => {
      el.style.display = isReadOnly ? "none" : "";
    });
  },

  createNewUser(e) {
    e.preventDefault();
    const sess = this.getSession();
    if (!sess || sess.role !== "SUPER_ADMIN") return alert("Akses ditolak: Hanya Super Admin yang dapat memproduksi akun.");

    const nama = document.getElementById("usr-nama").value.trim();
    const username = document.getElementById("usr-username").value.trim();
    const password = document.getElementById("usr-password").value;
    const role = document.getElementById("usr-role").value;
    const unit = document.getElementById("usr-unit").value;

    const users = this.getUsers();
    if (users.some(x => x.username.toLowerCase() === username.toLowerCase())) {
      return alert("Username sudah digunakan! Pilih username lain.");
    }

    users.push({
      id: "USR-" + Date.now(),
      nama, username, password, role, unit,
      aktif: true,
      dibuatPada: new Date().toISOString().split("T")[0]
    });
    this.saveUsers(users);
    this.renderUserTable();
    e.target.reset();
    if (window.PANDAWA_APP) PANDAWA_APP.logActivity(`Super Admin membuat akun baru: @${username} (${role})`);
    alert(`Akun pengguna @${username} dengan hak akses ${role} berhasil dibuat!`);
  },

  toggleUserStatus(id) {
    const users = this.getUsers();
    const u = users.find(x => x.id === id);
    if (!u || u.username === "superadmin") return;
    u.aktif = !u.aktif;
    this.saveUsers(users);
    this.renderUserTable();
  },

  deleteUser(id) {
    const users = this.getUsers();
    const u = users.find(x => x.id === id);
    if (!u || u.username === "superadmin") return alert("Akun induk Super Admin tidak dapat dihapus.");
    if (!confirm(`Hapus permanen akun @${u.username}?`)) return;
    this.saveUsers(users.filter(x => x.id !== id));
    this.renderUserTable();
  },

  changeOwnPassword(e) {
    e.preventDefault();
    const sess = this.getSession();
    if (!sess) return;
    const oldP = document.getElementById("pwd-old").value;
    const newP = document.getElementById("pwd-new").value;
    const users = this.getUsers();
    const idx = users.findIndex(x => x.id === sess.id);
    if (idx < 0 || users[idx].password !== oldP) return alert("Kata sandi lama tidak sesuai!");
    users[idx].password = newP;
    this.saveUsers(users);
    e.target.reset();
    alert("Kata sandi berhasil diperbarui! Gunakan sandi baru pada login berikutnya.");
  },

  renderUserTable() {
    const tb = document.getElementById("users-table-body");
    if (!tb) return;
    tb.innerHTML = "";
    this.getUsers().forEach(u => {
      const statusBadge = u.aktif
        ? `<span class="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold">Aktif</span>`
        : `<span class="bg-red-100 text-red-800 px-2 py-0.5 rounded-full font-bold">Nonaktif</span>`;
      const actions = u.username === "superadmin"
        ? `<span class="text-slate-400 italic">Akun Induk</span>`
        : `<button onclick="PANDAWA_AUTH.toggleUserStatus('${u.id}')" class="text-amber-700 font-bold cursor-pointer">${u.aktif ? "Nonaktifkan" : "Aktifkan"}</button> · <button onclick="PANDAWA_AUTH.deleteUser('${u.id}')" class="text-red-600 font-bold cursor-pointer">Hapus</button>`;
      tb.innerHTML += `<tr class="hover:bg-slate-50">
        <td class="px-4 py-2.5 font-bold">${u.nama}<div class="text-slate-500 font-normal">@${u.username}</div></td>
        <td class="px-4 py-2.5"><span class="bg-teal-100 text-teal-900 px-2 py-0.5 rounded font-bold">${u.role}</span></td>
        <td class="px-4 py-2.5">${u.unit}</td>
        <td class="px-4 py-2.5">${statusBadge}</td>
        <td class="px-4 py-2.5">${actions}</td>
      </tr>`;
    });
  }
};
