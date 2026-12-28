# Toko Batik Mas Rofi — Sistem Manajemen & Pemesanan Batik

Aplikasi berbasis **Python (Flask)** dan antarmuka web modern untuk pengelolaan inventaris produk batik, manajemen pelanggan, pencatatan transaksi kasir, hingga rekap laporan penjualan.

🌐 **Live Demo:** [rofiihsan99.pythonanywhere.com](https://rofiihsan99.pythonanywhere.com)

---

## ✨ Fitur Utama

* **Katalog & Penetapan Harga Otomatis:** Mendukung kategori **Batik Tulis** (margin ×1,5), **Batik Cap** (margin ×1,2), dan **Batik Print** (harga dasar ×1,0) lengkap dengan validasi stok dan kode produk.
* **Manajemen Pelanggan & Member:** Pengelolaan data pelanggan **Reguler** (diskon 0%) dan **Member** (diskon otomatis 10%) beserta riwayat belanja per pelanggan.
* **Transaksi Multi-Item & Struk:** Pemeriksaan ketersediaan stok menyeluruh sebelum transaksi diproses, disertai pembuatan struk transaksi siap cetak.
* **Laporan Penjualan Terpadu:** Rekapitulasi total pendapatan, produk terlaris, ringkasan penjualan per produk, dan rekap per pelanggan.
* **Dual Interface (Web & CLI):** Tersedia dalam antarmuka web responsif berbasis Flask (`app.py`) maupun mode terminal interaktif (`main.py`) yang berbagi arsitektur logika bisnis berorientasi objek (OOP).

---

## 🛠️ Teknologi yang Digunakan

* **Backend:** Python 3, Flask
* **Frontend:** HTML5, CSS3, Vanilla JavaScript
* **Arsitektur & Testing:** Object-Oriented Programming (OOP), Custom Exception Handling, Unit & Integration Testing (`unittest`)

---

## 📂 Struktur Proyek

* `sistem-pemesanan-batik/app.py` — Entry point aplikasi web Flask
* `sistem-pemesanan-batik/main.py` — Entry point antarmuka konsol (CLI)
* `sistem-pemesanan-batik/console.py` — Handler menu & interaksi terminal
* `sistem-pemesanan-batik/toko.py` — Logika inti pengelolaan toko
* `sistem-pemesanan-batik/produk_batik.py` — Model & hierarki class produk batik
* `sistem-pemesanan-batik/pelanggan.py` — Model pelanggan reguler & member
* `sistem-pemesanan-batik/transaksi.py` — Logika keranjang & validasi transaksi
* `sistem-pemesanan-batik/laporan.py` — Generator rekap & laporan penjualan
* `sistem-pemesanan-batik/exceptions.py` — Penanganan error & validasi khusus
* `sistem-pemesanan-batik/utils.py` — Fungsi bantuan format mata uang & validasi
* `sistem-pemesanan-batik/static/` — Aset CSS, JavaScript, dan ikon
* `sistem-pemesanan-batik/templates/` — Template HTML antarmuka web
* `sistem-pemesanan-batik/tests/` — Pengujian unit dan integrasi

---

## 🚀 Cara Menjalankan Secara Lokal

1. Kloning repositori dan masuk ke direktori proyek:
   `git clone https://github.com/rofiihsan99/toko-batik-mas-rofi.git && cd toko-batik-mas-rofi/sistem-pemesanan-batik`
2. Instal dependensi:
   `pip install -r requirements.txt`
3. Jalankan aplikasi web Flask (`python3 app.py`) lalu buka `http://127.0.0.1:5000`, atau jalankan mode konsol (`python3 main.py`).

---

## 👤 Pengembang

**Muhammad Rofi' Ihsan** — Web Developer & Mahasiswa Informatika  
* GitHub: [@rofiihsan99](https://github.com/rofiihsan99)
* Email: [rofterdepan@gmail.com](mailto:rofterdepan@gmail.com)
