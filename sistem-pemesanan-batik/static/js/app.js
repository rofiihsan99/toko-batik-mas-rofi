/* =====================================================================
   Toko Batik Rofi — front-end website
   ===================================================================== */
"use strict";

const state = {
  dashboard: null,
  produk: [],
  pelanggan: [],
  transaksi: [],
  laporan: null,
  filterProduk: "",
  kategoriProduk: "all",
  filterPelanggan: "",
  filterPicker: "",
  kategoriPicker: "all",
  keranjang: [],
  consoleHistory: [],
  consoleIndex: -1,
};

const pageMeta = {
  dashboard: { title: "Dasbor" },
  produk: { title: "Produk" },
  pelanggan: { title: "Pelanggan" },
  transaksi: { title: "Transaksi" },
  laporan: { title: "Laporan" },
  konsol: { title: "Konsol" },
};

const JENIS_LABEL = {
  tulis: "Batik Tulis",
  cap: "Batik Cap",
  print: "Batik Print",
};

const $ = (id) => document.getElementById(id);

/* ============================== Utilitas ============================== */
function rupiah(nilai) {
  const angka = Number(nilai || 0);
  return "Rp" + angka.toLocaleString("id-ID", { maximumFractionDigits: 0 });
}

function esc(nilai) {
  return String(nilai ?? "").replace(/[&<>"']/g, (karakter) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[karakter]));
}

function setText(id, teks) {
  const element = $(id);
  if (element) element.textContent = teks;
}

function emptyRow(colspan, teks) {
  return `<tr class="empty-row"><td colspan="${colspan}">${esc(teks)}</td></tr>`;
}

function jenisLabel(jenis) {
  return JENIS_LABEL[jenis] || String(jenis || "");
}

function jenisBadge(jenis) {
  const kelas = { tulis: "badge-terracotta", cap: "badge-indigo", print: "badge-soga" }[jenis];
  return `<span class="badge ${kelas || "badge-muted"}">${esc(jenisLabel(jenis))}</span>`;
}

function tipeBadge(jenis) {
  return `<span class="badge ${jenis === "member" ? "badge-soga" : "badge-muted"}">${esc(jenis)}</span>`;
}

function stokBadge(stok) {
  if (stok === 0) return `<span class="badge badge-danger">Stok habis</span>`;
  if (stok <= 3) return `<span class="badge badge-warning">Sisa ${stok} pcs · menipis</span>`;
  return `<span class="badge badge-success">Sisa ${stok} pcs</span>`;
}

function setTombolSibuk(tombol, teks) {
  if (!tombol) return;
  tombol.disabled = true;
  const label = tombol.querySelector("span");
  if (label) label.textContent = teks;
  else tombol.textContent = teks;
}

function pulihkanTombol(tombol, teks) {
  if (!tombol) return;
  tombol.disabled = false;
  const label = tombol.querySelector("span");
  if (label) label.textContent = teks;
  else tombol.textContent = teks;
}

async function api(path, options = {}) {
  const pengaturan = {
    headers: { "Content-Type": "application/json" },
    ...options,
  };
  if (options.body !== undefined) {
    pengaturan.body = JSON.stringify(options.body);
  }

  const respons = await fetch(path, pengaturan);
  const data = await respons.json().catch(() => ({}));
  if (!respons.ok || data.ok === false) {
    throw new Error(data.error || data.pesan || "Terjadi kesalahan pada server.");
  }
  return data.data;
}

let toastTimer = null;
function toast(pesan, tipe = "") {
  const element = $("toast");
  element.textContent = pesan;
  element.className = `toast show ${tipe}`.trim();
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    element.className = "toast";
  }, 3600);
}

/* ============================== Modal ============================== */
let modalFocusAwal = null;

function openModal({ title, mode, html, printLabel }) {
  const modal = $("modal");
  const card = modal.querySelector(".modal-card");

  modalFocusAwal = document.activeElement;
  setText("modalTitle", title);
  $("modalBody").innerHTML = html;
  card.classList.toggle("is-receipt", mode === "receipt");
  card.classList.toggle("is-report", mode === "report");

  const printButton = $("modalPrint");
  const printText = printButton.querySelector("span");
  if (printText) printText.textContent = printLabel;
  else printButton.textContent = printLabel;

  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  $("appShell").inert = true;
  const skipLink = document.querySelector(".skip-link");
  if (skipLink) skipLink.inert = true;
  document.body.style.overflow = "hidden";
  $("modalClose").focus();
}

function closeModal() {
  const modal = $("modal");
  if (!modal.classList.contains("open")) return;

  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
  $("appShell").inert = false;
  const skipLink = document.querySelector(".skip-link");
  if (skipLink) skipLink.inert = false;
  document.body.style.overflow = "";
  $("modalBody").innerHTML = "";

  if (modalFocusAwal && modalFocusAwal !== document.body && document.contains(modalFocusAwal)) {
    modalFocusAwal.focus();
  } else {
    const cadangan = document.querySelector(".nav-item.active");
    if (cadangan) cadangan.focus();
  }
  modalFocusAwal = null;
}

function initModal() {
  $("modalClose").addEventListener("click", closeModal);
  $("modalClose2").addEventListener("click", closeModal);
  document.querySelector("[data-close-modal]").addEventListener("click", closeModal);
  $("modalPrint").addEventListener("click", () => window.print());
}

function tanganiFokusModal(event) {
  if (event.key !== "Tab") return;
  const modal = $("modal");
  if (!modal.classList.contains("open")) return;

  const focusable = [...modal.querySelectorAll(
    'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
  )].filter((element) => element.getClientRects().length > 0);

  if (!focusable.length) return;
  const pertama = focusable[0];
  const terakhir = focusable[focusable.length - 1];

  if (event.shiftKey && document.activeElement === pertama) {
    event.preventDefault();
    terakhir.focus();
  } else if (!event.shiftKey && document.activeElement === terakhir) {
    event.preventDefault();
    pertama.focus();
  }
}

/* ============================== Struk & laporan ============================== */
function receiptHtml(trx) {
  const pelanggan = trx.pelanggan || {};
  const persen = Math.round(Number(pelanggan.diskon || 0) * 100);
  const barisItem = (trx.item || []).map((item) => `
    <tr>
      <td class="receipt-item-name">
        <strong>${esc(item.nama)}</strong>
        <span>${esc(item.kode)} · ${esc(jenisLabel(item.jenis))}</span>
      </td>
      <td class="num">${item.jumlah}</td>
      <td class="num">${rupiah(item.harga_satuan)}</td>
      <td class="num">${rupiah(item.subtotal)}</td>
    </tr>`).join("");

  return `
    <article class="receipt-sheet" aria-label="Pratinjau struk ${esc(trx.id_transaksi)}">
      <header class="receipt-head">
        <svg class="receipt-motif" viewBox="0 0 24 24" aria-hidden="true"><use href="#icon-batik"></use></svg>
        <h3>Toko Batik Rofi</h3>
        <p>Jl. Batik Indah No. 17, Pekalongan</p>
      </header>
      <dl class="receipt-meta">
        <div><dt>No. Transaksi</dt><dd>${esc(trx.id_transaksi)}</dd></div>
        <div><dt>Tanggal</dt><dd>${esc(trx.tanggal)}</dd></div>
        <div><dt>Pelanggan</dt><dd>${esc(pelanggan.id || "")} — ${esc(pelanggan.nama || "")} (${esc(pelanggan.jenis || "")})</dd></div>
      </dl>
      <table class="receipt-items">
        <thead>
          <tr>
            <th scope="col">Item</th>
            <th scope="col" class="num">Qty</th>
            <th scope="col" class="num">Harga</th>
            <th scope="col" class="num">Subtotal</th>
          </tr>
        </thead>
        <tbody>${barisItem}</tbody>
      </table>
      <dl class="receipt-totals">
        <div><dt>Subtotal</dt><dd>${rupiah(trx.subtotal)}</dd></div>
        <div><dt>Diskon (${persen}%)</dt><dd>-${rupiah(trx.diskon)}</dd></div>
        <div class="grand"><dt>Total</dt><dd>${rupiah(trx.total)}</dd></div>
      </dl>
      <footer class="receipt-foot">
        <p>Terima kasih telah berbelanja di Toko Batik Rofi.</p>
        <p>Simpan struk ini sebagai bukti pembelian.</p>
      </footer>
    </article>`;
}

function showReceipt(trx) {
  if (!trx) return;
  openModal({
    title: `Struk ${trx.id_transaksi}`,
    mode: "receipt",
    html: receiptHtml(trx),
    printLabel: "Cetak Struk",
  });
}

function showReport(judul, teks) {
  openModal({
    title: judul,
    mode: "report",
    html: `<div class="report-sheet"><pre>${esc(teks)}</pre></div>`,
    printLabel: "Cetak Laporan",
  });
}

/* ============================== Navigasi ============================== */
function showPage(nama) {
  if (!pageMeta[nama]) nama = "dashboard";

  document.querySelectorAll(".nav-item").forEach((tombol) => {
    const aktif = tombol.dataset.page === nama;
    tombol.classList.toggle("active", aktif);
    if (aktif) tombol.setAttribute("aria-current", "page");
    else tombol.removeAttribute("aria-current");
  });

  document.querySelectorAll(".page").forEach((halaman) => {
    halaman.classList.toggle("active", halaman.id === `page-${nama}`);
  });

  const meta = pageMeta[nama];
  setText("pageTitle", meta.title);
  document.title = `${meta.title} — Toko Batik Rofi`;

  if (nama === "konsol") {
    setTimeout(() => $("consoleInput").focus(), 80);
  }
}

function bukaNavigasiMobile() {
  document.body.classList.add("nav-open");
  $("menuToggle").setAttribute("aria-expanded", "true");
  $("sidebarOverlay").setAttribute("aria-hidden", "false");
  $("mainContent").inert = true;
  const skipLink = document.querySelector(".skip-link");
  if (skipLink) skipLink.inert = true;
  const aktif = document.querySelector(".nav-item.active") || document.querySelector(".nav-item");
  if (aktif) {
    requestAnimationFrame(() => aktif.focus());
  }
}

function tutupNavigasiMobile(kembalikanFokus = true) {
  if (!document.body.classList.contains("nav-open")) return;
  document.body.classList.remove("nav-open");
  $("menuToggle").setAttribute("aria-expanded", "false");
  $("sidebarOverlay").setAttribute("aria-hidden", "true");
  $("mainContent").inert = false;
  const skipLink = document.querySelector(".skip-link");
  if (skipLink) skipLink.inert = false;
  if (kembalikanFokus) $("menuToggle").focus();
}

function tanganiFokusDrawer(event) {
  if (event.key !== "Tab" || !document.body.classList.contains("nav-open")) return;
  const sidebar = $("sidebar");
  const focusable = [...sidebar.querySelectorAll(
    'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
  )].filter((element) => element.getClientRects().length > 0);

  if (!focusable.length) return;
  const pertama = focusable[0];
  const terakhir = focusable[focusable.length - 1];

  if (!sidebar.contains(document.activeElement)) {
    event.preventDefault();
    pertama.focus();
    return;
  }
  if (event.shiftKey && document.activeElement === pertama) {
    event.preventDefault();
    terakhir.focus();
  } else if (!event.shiftKey && document.activeElement === terakhir) {
    event.preventDefault();
    pertama.focus();
  }
}

function initNavigasi() {
  document.querySelectorAll(".nav-item").forEach((tombol) => {
    tombol.addEventListener("click", () => {
      showPage(tombol.dataset.page);
      tutupNavigasiMobile();
    });
  });

  document.querySelectorAll("[data-go]").forEach((tombol) => {
    tombol.addEventListener("click", () => showPage(tombol.dataset.go));
  });

  $("menuToggle").addEventListener("click", bukaNavigasiMobile);
  $("sidebarClose").addEventListener("click", () => tutupNavigasiMobile());
  $("sidebarOverlay").addEventListener("click", () => tutupNavigasiMobile());

  window.addEventListener("resize", () => {
    if (window.innerWidth > 900) tutupNavigasiMobile(false);
  });
}

/* ============================== Render ============================== */
function produkTersaring(cari, kategori) {
  const kueri = cari.trim().toLowerCase();
  return state.produk.filter((item) => {
    const cocokKategori = kategori === "all" || item.jenis === kategori;
    const cocokCari = !kueri || `${item.kode} ${item.nama} ${jenisLabel(item.jenis)}`.toLowerCase().includes(kueri);
    return cocokKategori && cocokCari;
  });
}

function renderDashboard() {
  const data = state.dashboard;
  if (!data) return;

  setText("statPendapatan", rupiah(data.total_pendapatan));
  setText("statTransaksi", data.jumlah_transaksi);
  setText("statPelanggan", data.jumlah_pelanggan);
  setText("statProduk", data.jumlah_produk);

  const bestSeller = $("bestSeller");
  if (data.produk_terlaris) {
    const item = data.produk_terlaris;
    bestSeller.innerHTML = `
      <div class="best-seller-card">
        <div class="best-seller-rank">#1</div>
        <div class="best-seller-copy">
          <strong>${esc(item.nama)}</strong>
          <span>${esc(item.kode)} · paling banyak terjual</span>
        </div>
        <div class="best-seller-qty">${item.jumlah}<small>pcs</small></div>
      </div>`;
  } else {
    bestSeller.innerHTML = `<div class="empty-state">Belum ada transaksi.<br>Produk terlaris muncul setelah transaksi pertama.</div>`;
  }

  const stokMenipis = state.produk
    .filter((item) => item.stok <= 3)
    .sort((a, b) => a.stok - b.stok || a.kode.localeCompare(b.kode))
    .slice(0, 5);

  const lowStock = $("lowStock");
  if (stokMenipis.length) {
    lowStock.innerHTML = stokMenipis.map((item) => `
      <div class="stack-item">
        <div class="stack-item-copy">
          <strong>${esc(item.nama)}</strong>
          <span>${esc(item.kode)} · ${esc(jenisLabel(item.jenis))}</span>
        </div>
        <span class="stock-number">Sisa ${item.stok} pcs</span>
      </div>`).join("");
  } else {
    lowStock.innerHTML = `<div class="empty-state">Semua stok aman.<br>Tidak ada produk dengan stok 3 pcs atau kurang.</div>`;
  }

  const tbody = $("tabelTransaksiTerbaru");
  if (!data.transaksi_terbaru.length) {
    tbody.innerHTML = emptyRow(6, "Belum ada transaksi.");
    return;
  }
  tbody.innerHTML = data.transaksi_terbaru.map((trx) => `
    <tr>
      <td><strong>${esc(trx.id_transaksi)}</strong></td>
      <td>${esc(trx.tanggal)}</td>
      <td>${esc(trx.pelanggan.nama)}</td>
      <td>${trx.total_item}</td>
      <td class="text-right">${rupiah(trx.total)}</td>
      <td class="text-right"><button class="btn btn-ghost btn-sm" type="button" data-struk="${esc(trx.id_transaksi)}" aria-label="Lihat struk ${esc(trx.id_transaksi)}">Struk</button></td>
    </tr>`).join("");
}

function renderProduk() {
  const data = produkTersaring(state.filterProduk, state.kategoriProduk);

  setText("produkCount", `${data.length} dari ${state.produk.length} produk`);
  const tbody = $("tabelProduk");
  if (!data.length) {
    tbody.innerHTML = emptyRow(6, "Tidak ada produk yang cocok dengan pencarian atau filter.");
    return;
  }

  tbody.innerHTML = data.map((item) => `
    <tr>
      <td><strong>${esc(item.kode)}</strong></td>
      <td>${esc(item.nama)}</td>
      <td>${jenisBadge(item.jenis)}</td>
      <td class="text-right">${rupiah(item.harga_dasar)}</td>
      <td class="text-right"><strong>${rupiah(item.harga_jual)}</strong></td>
      <td class="text-right">${stokBadge(item.stok)}</td>
    </tr>`).join("");
}

function renderPelanggan() {
  const filter = state.filterPelanggan.trim().toLowerCase();
  const data = state.pelanggan.filter((item) =>
    `${item.id} ${item.nama} ${item.no_hp} ${item.jenis}`.toLowerCase().includes(filter)
  );

  setText("pelangganCount", `${data.length} dari ${state.pelanggan.length} pelanggan`);
  const tbody = $("tabelPelanggan");
  if (!data.length) {
    tbody.innerHTML = emptyRow(7, "Tidak ada pelanggan yang cocok.");
    return;
  }

  tbody.innerHTML = data.map((item) => `
    <tr>
      <td><strong>${esc(item.id)}</strong></td>
      <td>${esc(item.nama)}</td>
      <td>${esc(item.no_hp)}</td>
      <td>${tipeBadge(item.jenis)}</td>
      <td class="text-right">${item.diskon_persen}%</td>
      <td class="text-right">${item.jumlah_transaksi}</td>
      <td class="text-right">${rupiah(item.total_belanja)}</td>
    </tr>`).join("");
}

function renderTransaksi() {
  setText("transaksiCount", `${state.transaksi.length} transaksi`);
  const tbody = $("tabelTransaksi");
  if (!state.transaksi.length) {
    tbody.innerHTML = emptyRow(5, "Belum ada transaksi.");
    return;
  }

  tbody.innerHTML = state.transaksi.map((trx) => `
    <tr>
      <td><strong>${esc(trx.id_transaksi)}</strong></td>
      <td>${esc(trx.tanggal)}</td>
      <td>${esc(trx.pelanggan.nama)}<br><span class="muted">${esc(trx.pelanggan.id)}</span></td>
      <td class="text-right">${rupiah(trx.total)}</td>
      <td class="text-right"><button class="btn btn-ghost btn-sm" type="button" data-struk="${esc(trx.id_transaksi)}" aria-label="Lihat struk ${esc(trx.id_transaksi)}">Struk</button></td>
    </tr>`).join("");
}

function renderLaporan() {
  const data = state.laporan;
  if (!data) return;

  setText("lapPendapatan", rupiah(data.total_pendapatan));
  setText("lapItem", data.total_item);
  setText("lapTerlaris", data.produk_terlaris ? data.produk_terlaris.kode : "—");
  setText(
    "lapTerlarisNote",
    data.produk_terlaris
      ? `${data.produk_terlaris.nama} · ${data.produk_terlaris.jumlah} pcs`
      : "Belum ada data"
  );

  const rekapProduk = $("rekapProduk");
  rekapProduk.innerHTML = data.rekap_produk.length
    ? data.rekap_produk.map((item) => `
        <tr>
          <td><strong>${esc(item.kode)}</strong></td>
          <td>${esc(item.nama)}</td>
          <td class="text-right">${item.jumlah} pcs</td>
        </tr>`).join("")
    : emptyRow(3, "Belum ada produk terjual.");

  const rekapPelanggan = $("rekapPelanggan");
  rekapPelanggan.innerHTML = data.rekap_pelanggan.length
    ? data.rekap_pelanggan.map((item) => `
        <tr>
          <td><strong>${esc(item.id)}</strong></td>
          <td>${esc(item.nama)}<br><span class="muted">${esc(item.jenis)}</span></td>
          <td class="text-right">${item.jumlah_transaksi}</td>
          <td class="text-right">${rupiah(item.total_belanja)}</td>
        </tr>`).join("")
    : emptyRow(4, "Belum ada transaksi pelanggan.");

  $("teksLaporan").textContent = data.teks;
}

/* ============================== Opsi & katalog transaksi ============================== */
function renderOptions() {
  const pilihPelanggan = $("pilihPelanggan");
  const pelangganTerpilih = pilihPelanggan.value;
  pilihPelanggan.innerHTML = state.pelanggan.length
    ? state.pelanggan.map((item) => `
        <option value="${esc(item.id)}" ${item.id === pelangganTerpilih ? "selected" : ""}>
          ${esc(item.id)} — ${esc(item.nama)} (${esc(item.jenis)}, diskon ${item.diskon_persen}%)
        </option>`).join("")
    : `<option value="">Belum ada pelanggan</option>`;

  renderPicker();
  renderCart();
}

function renderPicker() {
  const data = produkTersaring(state.filterPicker, state.kategoriPicker);
  setText("pickerCount", `${data.length} dari ${state.produk.length} produk`);

  const list = $("pickerList");
  if (!state.produk.length) {
    list.innerHTML = `<div class="empty-state">Belum ada produk. Tambahkan produk terlebih dahulu di halaman Produk.</div>`;
    return;
  }
  if (!data.length) {
    list.innerHTML = `<div class="empty-state">Tidak ada produk yang cocok dengan pencarian atau filter.</div>`;
    return;
  }

  list.innerHTML = data.map((item) => {
    const baris = state.keranjang.find((row) => row.kode === item.kode);
    const diKeranjang = baris ? baris.jumlah : 0;
    const habis = item.stok === 0;
    const batasTercapai = item.stok > 0 && diKeranjang >= item.stok;
    const nonaktif = habis || batasTercapai;
    const label = habis ? "Stok habis" : batasTercapai ? "Maks. stok" : "Tambah";
    const ikon = nonaktif ? "" : `<svg class="icon" aria-hidden="true"><use href="#icon-plus"></use></svg>`;
    const ariaLabel = nonaktif
      ? `${label}: ${item.nama}, sisa stok ${item.stok}`
      : `Tambah ${item.nama} ke transaksi, harga ${rupiah(item.harga_jual)}, sisa stok ${item.stok}`;

    return `
      <button class="picker-item ${nonaktif ? "is-max" : ""}" type="button" data-tambah-produk="${esc(item.kode)}" ${nonaktif ? "disabled" : ""} aria-label="${esc(ariaLabel)}">
        <span class="picker-item-head">
          <span class="picker-item-code">${esc(item.kode)}</span>
          <strong>${esc(item.nama)}</strong>
        </span>
        <span class="picker-item-meta">
          ${jenisBadge(item.jenis)}
          ${stokBadge(item.stok)}
        </span>
        <span class="picker-item-foot">
          <span class="picker-item-price">${rupiah(item.harga_jual)}</span>
          <span class="picker-add">${ikon}<span>${label}</span></span>
        </span>
      </button>`;
  }).join("");
}

function renderCart() {
  const list = $("keranjangList");
  setText("keranjangCount", `${state.keranjang.length} item`);

  if (!state.keranjang.length) {
    list.innerHTML = `<div class="cart-empty">Belum ada item. Pilih produk dari daftar di atas untuk menambahkan ke transaksi.</div>`;
    updateTotals();
    return;
  }

  list.innerHTML = state.keranjang.map((baris, index) => {
    const produk = state.produk.find((item) => item.kode === baris.kode);
    if (!produk) return "";
    const inputId = `qty-item-${index}`;

    return `
      <div class="cart-row" data-kode="${esc(produk.kode)}">
        <div class="cart-item-copy">
          <strong>${esc(produk.nama)}</strong>
          <span>${esc(produk.kode)} · ${rupiah(produk.harga_jual)} / pcs · stok ${produk.stok}</span>
        </div>
        <div class="qty-field">
          <label class="sr-only" for="${inputId}">Jumlah ${esc(produk.nama)}</label>
          <input id="${inputId}" class="item-jumlah" type="number" min="1" max="${produk.stok}" step="1" value="${baris.jumlah}" inputmode="numeric">
        </div>
        <div class="cart-line-total">${rupiah(produk.harga_jual * baris.jumlah)}</div>
        <button class="icon-btn remove-item" type="button" data-hapus-item="${esc(produk.kode)}" aria-label="Hapus ${esc(produk.nama)} dari transaksi">
          <svg class="icon" aria-hidden="true"><use href="#icon-trash"></use></svg>
        </button>
      </div>`;
  }).join("");

  updateTotals();
}

function normalisasiKeranjang() {
  state.keranjang = state.keranjang
    .map((baris) => {
      const produk = state.produk.find((item) => item.kode === baris.kode);
      if (!produk || produk.stok === 0) return null;
      return { kode: baris.kode, jumlah: Math.min(Math.max(1, baris.jumlah), produk.stok) };
    })
    .filter(Boolean);
}

function tambahKeKeranjang(kode) {
  const produk = state.produk.find((item) => item.kode === kode);
  if (!produk) return;

  if (produk.stok === 0) {
    toast(`Stok ${produk.nama} habis.`, "error");
    return;
  }

  const baris = state.keranjang.find((item) => item.kode === kode);
  if (baris) {
    if (baris.jumlah >= produk.stok) {
      toast(`Jumlah ${produk.nama} sudah mencapai batas stok (${produk.stok}).`, "error");
      return;
    }
    baris.jumlah += 1;
  } else {
    state.keranjang.push({ kode, jumlah: 1 });
  }

  renderCart();
  renderPicker();
}

function handleJumlahInput(input) {
  const row = input.closest(".cart-row");
  if (!row) return;
  const kode = row.dataset.kode;
  const baris = state.keranjang.find((item) => item.kode === kode);
  const produk = state.produk.find((item) => item.kode === kode);
  if (!baris || !produk) return;

  const nilai = parseInt(input.value, 10);
  baris.jumlah = Number.isFinite(nilai) ? Math.min(Math.max(1, nilai), produk.stok) : 1;

  const lineTotal = row.querySelector(".cart-line-total");
  if (lineTotal) lineTotal.textContent = rupiah(produk.harga_jual * baris.jumlah);
  updateTotals();
}

function commitJumlah(input) {
  const row = input.closest(".cart-row");
  if (!row) return;
  const kode = row.dataset.kode;
  const baris = state.keranjang.find((item) => item.kode === kode);
  const produk = state.produk.find((item) => item.kode === kode);
  if (!baris || !produk) return;

  const nilai = parseInt(input.value, 10);
  if (!Number.isFinite(nilai) || nilai < 1) {
    baris.jumlah = 1;
  } else if (nilai > produk.stok) {
    baris.jumlah = produk.stok;
    toast(`Jumlah ${produk.nama} dibatasi sesuai stok tersedia (${produk.stok}).`, "error");
  } else {
    baris.jumlah = nilai;
  }

  renderCart();
  renderPicker();
}

function updateTotals() {
  const pelanggan = state.pelanggan.find((item) => item.id === $("pilihPelanggan").value);
  const rate = pelanggan ? Number(pelanggan.diskon) : 0;

  let subtotal = 0;
  state.keranjang.forEach((baris) => {
    const produk = state.produk.find((item) => item.kode === baris.kode);
    if (produk) subtotal += Number(produk.harga_jual) * baris.jumlah;
  });

  const diskon = subtotal * rate;
  setText("txSubtotal", rupiah(subtotal));
  setText("txDiskon", rupiah(diskon));
  setText("txTotal", rupiah(subtotal - diskon));
  setText("badgeDiskon", `Diskon ${Math.round(rate * 100)}%`);

  const totalPcs = state.keranjang.reduce((jumlah, baris) => jumlah + baris.jumlah, 0);
  setText(
    "transaksiHint",
    state.keranjang.length
      ? `${state.keranjang.length} produk · ${totalPcs} pcs siap diproses`
      : "Belum ada item dipilih"
  );
}

/* ============================== Load data ============================== */
async function loadAll() {
  const [dashboard, produk, pelanggan, transaksi, laporan] = await Promise.all([
    api("/api/dashboard"),
    api("/api/produk"),
    api("/api/pelanggan"),
    api("/api/transaksi"),
    api("/api/laporan"),
  ]);

  state.dashboard = dashboard;
  state.produk = produk;
  state.pelanggan = pelanggan;
  state.transaksi = transaksi;
  state.laporan = laporan;

  normalisasiKeranjang();
  renderDashboard();
  renderProduk();
  renderPelanggan();
  renderTransaksi();
  renderLaporan();
  renderOptions();
}

/* ============================== Form produk ============================== */
function initFormProduk() {
  const form = $("formProduk");
  const toggle = $("toggleProdukForm");

  toggle.addEventListener("click", () => {
    const akanTampil = form.classList.contains("hidden");
    form.classList.toggle("hidden", !akanTampil);
    toggle.setAttribute("aria-expanded", akanTampil ? "true" : "false");
    if (akanTampil) $("produkJenis").focus();
  });

  $("batalProduk").addEventListener("click", () => {
    form.reset();
    form.classList.add("hidden");
    toggle.setAttribute("aria-expanded", "false");
    toggle.focus();
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const tombol = form.querySelector('button[type="submit"]');
    setTombolSibuk(tombol, "Menyimpan...");

    try {
      await api("/api/produk", {
        method: "POST",
        body: {
          jenis: data.get("jenis"),
          kode: data.get("kode"),
          nama: data.get("nama"),
          harga_dasar: Number(data.get("harga_dasar")),
          stok: Number(data.get("stok")),
        },
      });
      form.reset();
      form.classList.add("hidden");
      toggle.setAttribute("aria-expanded", "false");
      await loadAll();
      toast("Produk berhasil ditambahkan.", "success");
    } catch (error) {
      toast(error.message, "error");
    } finally {
      pulihkanTombol(tombol, "Simpan Produk");
    }
  });
}

/* ============================== Form pelanggan ============================== */
function initFormPelanggan() {
  const form = $("formPelanggan");
  const toggle = $("togglePelangganForm");

  toggle.addEventListener("click", () => {
    const akanTampil = form.classList.contains("hidden");
    form.classList.toggle("hidden", !akanTampil);
    toggle.setAttribute("aria-expanded", akanTampil ? "true" : "false");
    if (akanTampil) $("pelangganId").focus();
  });

  $("batalPelanggan").addEventListener("click", () => {
    form.reset();
    form.classList.add("hidden");
    toggle.setAttribute("aria-expanded", "false");
    toggle.focus();
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const tombol = form.querySelector('button[type="submit"]');
    setTombolSibuk(tombol, "Menyimpan...");

    try {
      await api("/api/pelanggan", {
        method: "POST",
        body: {
          id: data.get("id"),
          nama: data.get("nama"),
          no_hp: data.get("no_hp"),
          tipe: data.get("tipe"),
        },
      });
      form.reset();
      form.classList.add("hidden");
      toggle.setAttribute("aria-expanded", "false");
      await loadAll();
      toast("Pelanggan berhasil didaftarkan.", "success");
    } catch (error) {
      toast(error.message, "error");
    } finally {
      pulihkanTombol(tombol, "Simpan Pelanggan");
    }
  });
}

/* ============================== Form transaksi ============================== */
function initFormTransaksi() {
  const form = $("formTransaksi");
  const tombolSubmit = form.querySelector('button[type="submit"]');

  $("pilihPelanggan").addEventListener("change", updateTotals);

  $("pickerList").addEventListener("click", (event) => {
    const tombol = event.target.closest("[data-tambah-produk]");
    if (!tombol || tombol.disabled) return;
    tambahKeKeranjang(tombol.dataset.tambahProduk);
  });

  $("keranjangList").addEventListener("click", (event) => {
    const tombol = event.target.closest("[data-hapus-item]");
    if (!tombol) return;
    state.keranjang = state.keranjang.filter((item) => item.kode !== tombol.dataset.hapusItem);
    renderCart();
    renderPicker();
  });

  $("keranjangList").addEventListener("input", (event) => {
    if (event.target.matches(".item-jumlah")) handleJumlahInput(event.target);
  });

  $("keranjangList").addEventListener("change", (event) => {
    if (event.target.matches(".item-jumlah")) commitJumlah(event.target);
  });

  $("searchPicker").addEventListener("keydown", (event) => {
    if (event.key === "Enter") event.preventDefault();
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const idPelanggan = $("pilihPelanggan").value;
    const items = state.keranjang.map((item) => ({ kode: item.kode, jumlah: item.jumlah }));

    if (!idPelanggan) {
      toast("Pilih pelanggan terlebih dahulu.", "error");
      return;
    }
    if (!items.length) {
      toast("Tambahkan minimal satu item ke transaksi.", "error");
      return;
    }

    const tidakCukup = state.keranjang.find((item) => {
      const produk = state.produk.find((p) => p.kode === item.kode);
      return !produk || item.jumlah > produk.stok || item.jumlah < 1;
    });
    if (tidakCukup) {
      toast("Jumlah salah satu item melebihi stok tersedia. Periksa kembali keranjang.", "error");
      return;
    }

    setTombolSibuk(tombolSubmit, "Memproses...");

    try {
      const hasil = await api("/api/transaksi", {
        method: "POST",
        body: { id_pelanggan: idPelanggan, items },
      });
      state.keranjang = [];
      await loadAll();
      if (hasil && hasil.transaksi) showReceipt(hasil.transaksi);
      toast("Transaksi berhasil diproses.", "success");
    } catch (error) {
      toast(error.message, "error");
    } finally {
      pulihkanTombol(tombolSubmit, "Proses Transaksi");
    }
  });
}

/* ============================== Aksi global ============================== */
function initAksiGlobal() {
  document.addEventListener("click", async (event) => {
    const tombol = event.target.closest("[data-struk]");
    if (!tombol) return;

    const idTransaksi = tombol.dataset.struk;
    const transaksi = state.transaksi.find((item) => item.id_transaksi === idTransaksi);
    if (transaksi) {
      showReceipt(transaksi);
      return;
    }

    try {
      const data = await api(`/api/transaksi/${encodeURIComponent(idTransaksi)}/struk`);
      showReport(`Struk ${idTransaksi}`, data.struk);
    } catch (error) {
      toast(error.message, "error");
    }
  });

  const bukaLaporan = () => {
    if (!state.laporan) return;
    showReport("Laporan Penjualan", state.laporan.teks);
  };
  $("printLaporan").addEventListener("click", bukaLaporan);
  $("printLaporan2").addEventListener("click", bukaLaporan);

  $("resetBtn").addEventListener("click", async () => {
    const yakin = window.confirm("Kembalikan seluruh data ke kondisi demo awal?");
    if (!yakin) return;

    try {
      await api("/api/reset", { method: "POST", body: {} });
      state.keranjang = [];
      await loadAll();
      appendConsole("Data demo berhasil dikembalikan ke kondisi awal.", "ok");
      toast("Data demo berhasil direset.", "success");
    } catch (error) {
      toast(error.message, "error");
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (document.body.classList.contains("nav-open")) {
        tutupNavigasiMobile();
        return;
      }
      closeModal();
      return;
    }
    tanganiFokusDrawer(event);
    tanganiFokusModal(event);
  });
}

/* ============================== Pencarian & filter ============================== */
function pasangFilterChips(containerId, onChange) {
  const container = $(containerId);
  container.addEventListener("click", (event) => {
    const tombol = event.target.closest("[data-kategori]");
    if (!tombol) return;

    container.querySelectorAll("[data-kategori]").forEach((item) => {
      const aktif = item === tombol;
      item.classList.toggle("is-active", aktif);
      item.setAttribute("aria-pressed", aktif ? "true" : "false");
    });
    onChange(tombol.dataset.kategori);
  });
}

function initPencarian() {
  $("searchProduk").addEventListener("input", (event) => {
    state.filterProduk = event.target.value;
    renderProduk();
  });
  pasangFilterChips("filterProduk", (kategori) => {
    state.kategoriProduk = kategori;
    renderProduk();
  });

  $("searchPelanggan").addEventListener("input", (event) => {
    state.filterPelanggan = event.target.value;
    renderPelanggan();
  });

  $("searchPicker").addEventListener("input", (event) => {
    state.filterPicker = event.target.value;
    renderPicker();
  });
  pasangFilterChips("filterPicker", (kategori) => {
    state.kategoriPicker = kategori;
    renderPicker();
  });
}

/* ============================== Konsol ============================== */
function appendConsole(teks, kelas = "") {
  const output = $("consoleOutput");
  String(teks).split("\n").forEach((baris) => {
    const div = document.createElement("div");
    div.className = `console-line ${kelas}`.trim();
    div.textContent = baris || " ";
    output.appendChild(div);
  });
  output.scrollTop = output.scrollHeight;
}

async function jalankanKonsol(perintah) {
  const command = perintah.trim();
  if (!command) return;

  appendConsole(`rofi@batik:~$ ${command}`, "cmd");
  state.consoleHistory.push(command);
  state.consoleIndex = state.consoleHistory.length;

  if (command === "clear") {
    $("consoleOutput").innerHTML = "";
    return;
  }

  try {
    const data = await api("/api/console", {
      method: "POST",
      body: { command },
    });

    if (data.lines.includes("__CLEAR__")) {
      $("consoleOutput").innerHTML = "";
      return;
    }

    const teks = data.lines.join("\n");
    const kelas = teks.startsWith("Error:") ? "err" : "";
    appendConsole(teks, kelas);

    if (/^(reset|beli|tambah-produk|tambah-pelanggan|tambah-stok)\b/.test(command)) {
      if (/^reset\b/.test(command)) state.keranjang = [];
      await loadAll();
    }
  } catch (error) {
    appendConsole(`Error: ${error.message}`, "err");
  }
}

function initKonsol() {
  appendConsole("Toko Batik Rofi — konsol interaktif", "ok");
  appendConsole("Ketik 'help' untuk melihat daftar perintah.", "dim");

  $("consoleForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const input = $("consoleInput");
    const perintah = input.value;
    input.value = "";
    jalankanKonsol(perintah);
  });

  $("consoleInput").addEventListener("keydown", (event) => {
    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (!state.consoleHistory.length) return;
      state.consoleIndex = Math.max(0, state.consoleIndex - 1);
      $("consoleInput").value = state.consoleHistory[state.consoleIndex] || "";
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      state.consoleIndex = Math.min(state.consoleHistory.length, state.consoleIndex + 1);
      $("consoleInput").value = state.consoleHistory[state.consoleIndex] || "";
    }
  });

  $("consoleHints").addEventListener("click", (event) => {
    const tombol = event.target.closest("[data-cmd]");
    if (!tombol) return;
    $("consoleInput").value = tombol.dataset.cmd;
    $("consoleInput").focus();
  });
}

/* ============================== Jam ============================== */
function initJam() {
  const update = () => {
    const sekarang = new Date();
    const clock = $("clock");
    clock.textContent = sekarang.toLocaleString("id-ID", {
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
    clock.setAttribute("datetime", sekarang.toISOString());
  };
  update();
  setInterval(update, 30000);
}

/* ============================== Inisialisasi ============================== */
document.addEventListener("DOMContentLoaded", async () => {
  initNavigasi();
  initModal();
  initFormProduk();
  initFormPelanggan();
  initFormTransaksi();
  initAksiGlobal();
  initPencarian();
  initKonsol();
  initJam();

  try {
    await loadAll();
  } catch (error) {
    toast(`Gagal memuat data: ${error.message}`, "error");
  }
});
