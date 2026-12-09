# Product Requirements Document (PRD)
## Aplikasi Kasir & Monitoring Bisnis Online — **SUBUR MAKMUR**

**Versi Dokumen:** 1.0  
**Tanggal:** 9 Desember 2026  
**Lokasi Project:** `d:\Data D\project\Aplikasi Kasir Om andri`  
**Platform:** Web App / PWA (Bisa diakses & di-install di HP Android, iPhone, Tablet, maupun Laptop)

---

## 1. Latar Belakang & Tujuan

Aplikasi kasir sebelumnya (`TokoTaniTernak Pro` / APK Android) hanya menyimpan data secara lokal (offline) di satu perangkat dan baru sebatas katalog harga & catatan stok. Akibatnya:
- Owner (Om) tidak bisa memantau penjualan, rugi laba, dan stok dari luar kota secara *real-time*.
- Belum ada pencatatan transaksi kasir, cetak nota, maupun laporan keuangan.
- Jika menambah perangkat kasir atau membuka cabang baru, data produk harus diinput ulang dari awal.

**Tujuan Aplikasi Baru:**
Membangun **Aplikasi Kasir (POS) & Monitoring Keuangan Berbasis Web (Cloud)** yang:
1. **Produknya 100% sinkron** dengan katalog web `Subur Makmur.html` (50 produk awal + foto produk sudah langsung tersedia).
2. **Online & Multi-Device / Multi-Cabang:** Tinggal login di tablet/HP baru saat buka cabang tanpa perlu upload ulang produk.
3. **Mendukung 2 Jenis Nota:** Nota **Pembelian Biasa** (penjualan ke pelanggan) dan Nota **Kulaan** (kulakan/restock dari supplier), lengkap dengan fitur **Print Nota**.
4. **Laporan Lengkap:** Riwayat transaksi, laporan **Rugi Laba**, laporan **Penjualan**, pantauan pendapatan **Harian / Mingguan / Bulanan**, serta **Pemantauan Stok** dari mana saja.

---

## 2. Pengguna & Hak Akses (Role)

| Role | Siapa | Hak Akses |
| :--- | :--- | :--- |
| **Owner (Pemilik)** | Om / Pemilik Usaha | Akses penuh: Dashboard Rugi Laba, laporan penjualan harian/mingguan/bulanan, pantau & kelola stok semua cabang, kelola produk & harga modal, kelola user & cabang baru. |
| **Kasir / Admin Toko** | Pegawai di Toko / Cabang | Membuat transaksi **Nota Pembelian Biasa**, membuat **Nota Kulaan**, mencetak struk/nota, melihat daftar produk & sisa stok di cabangnya. *(Tidak bisa melihat total rugi laba bersih seluruh toko atau menghapus riwayat transaksi secara sepihak).* |

---

## 3. Fitur Utama Aplikasi

### 3.1. Sinkronisasi Produk & Dukungan Multi-Cabang (Cloud)
* **Katalog Awal Otomatis (50 Produk dari Web):**
  Mengimpor langsung 50 produk beserta gambar dari `Subur Makmur.html` dan `images/`, terbagi dalam 5 kategori utama:
  1. Benih & Bibit Pertanian (19 produk)
  2. Herbisida / Pembasmi Rumput (12 produk)
  3. Insektisida, Fungisida & Pestisida (7 produk)
  4. Pupuk, ZPT & Pelengkap Pertanian (7 produk)
  5. Produk Lainnya / Rumah Tangga (5 produk)
  *(Tetap bisa ditambah kategori/produk baru kapan saja).*
* **Skema Harga & Barcode Produk:**
  Setiap produk memiliki:
  * **Kode Barcode (EAN-13 / Code-128 / QR):** Bisa diisi dengan **scan barcode kemasan asli** menggunakan kamera HP/tablet atau scanner USB/Bluetooth, atau **generate barcode otomatis** jika produk belum punya barcode.
  * **Harga Modal / Beli Supplier** (untuk menghitung HPP & Laba).
  * **Harga Eceran** (harga jual normal / default dari web).
  * **Harga Tengkulak / Grosir** (opsional, untuk pembeli partai besar).
* **Buka Cabang / Tablet Baru Tanpa Upload Ulang:**
  * Master Data Produk (nama, kategori, foto, harga) tersimpan terpusat di Cloud.
  * Jika membuka cabang baru atau mengganti/menambah tablet kasir, cukup **Login** dan pilih/daftarkan **Cabang** → seluruh katalog produk langsung muncul siap pakai, dengan catatan stok yang terpisah per cabang.

---

### 3.2. Fitur Kasir, Scan Barcode & 2 Jenis Nota Transaksi

* **Fitur Barcode (Kamera HP/Tablet & Scanner USB/Bluetooth):**
  * **Scan saat Mengkasir (POS):** Cukup arahkan kamera HP/tablet atau tembak pakai *barcode scanner* eksternal → barang otomatis masuk ke keranjang (jika sudah ada di keranjang, qty otomatis bertambah `+1`).
  * **Scan saat Input Barang / Restock:** Pada halaman tambah/edit produk dan Nota Kulaan, tersedia tombol **Scan Barcode** untuk mengisi kolom barcode secara instan atau langsung mencari barang yang akan dikulak.
  * **Cetak Label Barcode:** Mendukung generate kode barcode otomatis untuk produk lokal/curah yang belum memiliki barcode kemasan.

Aplikasi menyediakan dua mode transaksi yang jelas terpisah:

#### A. Nota Pembelian Biasa (Penjualan)
* Kasir mencari/memilih produk (bisa filter per kategori atau cari nama barang).
* Memilih tipe harga per item/transaksi: **Eceran** atau **Tengkulak** (bisa juga tambah diskon jika ada).
* Memilih metode pembayaran: **Tunai**, **Transfer / QRIS**, atau **Bon / Tempo** (opsional catatan nama pelanggan).
* Input uang diterima → otomatis hitung kembalian.
* **Efek ke Sistem:**
  * Stok produk di cabang terkait **otomatis berkurang**.
  * Tercatat di **Omzet Penjualan**, serta sistem otomatis menghitung **HPP** dan **Laba Kotor** (`Harga Jual - Harga Modal`).

#### B. Nota Kulaan (Pembelian Stok / Kulakan dari Supplier)
* Digunakan saat toko belanja barang masuk dari supplier/distributor.
* Input nama supplier (opsional), pilih produk, jumlah barang masuk, dan **harga beli/kulaan per unit**.
* Opsi centang **"Perbarui Harga Modal Master"** jika harga kulakan dari supplier naik/berubah.
* **Efek ke Sistem:**
  * Stok produk di cabang terkait **otomatis bertambah**.
  * Tercatat dalam **Riwayat Nota Kulaan** & pengeluaran belanja stok toko.

---

### 3.3. Fitur Cetak Nota (Print Struk)
* Tersedia tombol **Cetak Nota** langsung setelah transaksi **Pembelian Biasa** maupun **Nota Kulaan** selesai, serta tombol cetak ulang dari menu **History Transaksi**.
* **Format Cetak:**
  * **Struk Thermal (58mm / 80mm):** Cocok untuk printer kasir Bluetooth/USB.
  * **Nota Standar (A4/A5 / Save as PDF):** Cocok untuk nota kulaan atau transaksi grosir.
* **Isi Nota:**
  * Header: Logo & Nama Toko (**SUBUR MAKMUR - Agriculture & Cattle**), alamat cabang, nomor telepon.
  * Info Nota: Nomor Nota (misal `INV-20261209-001` atau `KUL-20261209-001`), Jenis Nota (**Penjualan** / **Kulaan**), Tanggal & Jam, Nama Kasir, Nama Pelanggan/Supplier.
  * Daftar Barang: Nama barang, qty, harga satuan, subtotal.
  * Footer: Total, Metode Bayar, Bayar & Kembalian, serta ucapan terima kasih.

---

### 3.4. History Transaksi & Laporan Keuangan (Rugi Laba & Penjualan)

Dapat diakses Owner secara *real-time* dari HP atau laptop di luar kota:

* **Filter Periode Waktu:**
  * **Harian** (Hari ini / pilih tanggal tertentu)
  * **Mingguan** (7 hari terakhir / minggu berjalan)
  * **Bulanan** (Bulan berjalan / pilih bulan & tahun)
  * **Rentang Kustom** (Dari tanggal X sampai tanggal Y)
  * **Filter Cabang:** Semua Cabang (gabungan) atau per cabang tertentu.
* **Kartu Ringkasan Utama (Dashboard Owner):**
  1. **Total Pendapatan / Omzet** (dari Nota Pembelian Biasa)
  2. **Total Modal Terjual / HPP** (modal dari barang yang laku)
  3. **Laba Kotor** (`Omzet - HPP`)
  4. **Total Belanja Kulaan** (total uang keluar untuk kulakan barang)
  5. **Laba Bersih / Margin (%)**
  6. **Jumlah Transaksi** & rata-rata nilai nota
* **Grafik & Analitik:**
  * Grafik tren pendapatan (per jam untuk harian, per hari untuk mingguan/bulanan).
  * Daftar **Produk Terlaris** (Top Selling) dan produk dengan kontribusi laba tertinggi.
* **History Lengkap (Audit Log):**
  * Daftar seluruh nota **Pembelian Biasa** dan **Nota Kulaan** secara kronologis.
  * Klik nota mana saja untuk melihat detail barang di dalamnya atau cetak ulang nota.
* **Ekspor Laporan:**
  * Tombol **Export CSV / Excel** atau **Print Laporan PDF** untuk keperluan arsip bulanan.

---

### 3.5. Pemantauan & Manajemen Stok Online
* **Baca Stok Real-Time dari Mana Saja:** Owner bisa cek sisa stok seluruh produk (per cabang maupun total).
* **Indikator Status Stok:**
  * 🟢 **Aman** (stok di atas batas minimum)
  * 🟡 **Stok Menipis / Low Stock** (misal ≤ 5 pcs, batas bisa diatur per produk)
  * 🔴 **Habis / Out of Stock** (stok = 0)
* **Kartu Stok / Riwayat Pergerakan Barang:**
  * Melacak setiap perubahan stok: `+` dari **Nota Kulaan**, `-` dari **Nota Pembelian Biasa**, atau penyesuaian manual (**Stok Opname**).

---

## 4. Rencana Arsitektur Teknis (Gratis / Rp 0 per Bulan)

Untuk menjaga agar **tidak ada biaya langganan cloud bulanan** namun tetap cepat, aman, dan bisa di-install di HP/Tablet:

| Komponen | Teknologi yang Disarankan | Biaya |
| :--- | :--- | :--- |
| **Frontend (Tampilan Web & Kasir)** | **Next.js / React + Tailwind CSS** (PWA Support) — *Desain selaras dengan tema hijau-emas `Subur Makmur.html`* | **Gratis** |
| **Hosting Web** | **Vercel** atau **Cloudflare Pages** (otomatis dapat link HTTPS & bisa di-install ke Home Screen HP/Tablet) | **Gratis** (Free Tier) |
| **Database & Auth Cloud** | **Supabase** (PostgreSQL + Auth + Realtime) atau **Firebase Firestore** | **Gratis** (Free Tier cukup untuk ratusan ribu transaksi) |
| **Penyimpanan Gambar** | Gambar bawaan 50 produk langsung di-hosting di web (`images/`), dan foto produk baru dikompres otomatis sebelum masuk Cloud Storage | **Gratis** |

---

## 5. Struktur Halaman Aplikasi (Sitemap)

1. **Halaman Login** — Masuk sebagai Owner atau Kasir (otomatis mendeteksi cabang).
2. **Dashboard Monitoring (Khusus Owner)** — Ringkasan pendapatan Harian/Mingguan/Bulanan, grafik penjualan, peringatan stok menipis, dan ringkasan Rugi Laba.
3. **Kasir / POS** — Layar utama transaksi dengan toggle mode **Pembelian Biasa** vs **Nota Kulaan**, keranjang belanja, dan tombol **Simpan & Cetak Nota**.
4. **History & Laporan Rugi Laba** — Tabel riwayat semua nota (filter jenis nota, tanggal, cabang), rincian Rugi Laba, dan tombol Export/Print Laporan.
5. **Produk & Stok** — Daftar 50+ produk (sama dengan web), status stok real-time, tambah/edit produk, dan stok opname.
6. **Pengaturan Cabang & Akun (Khusus Owner)** — Tambah cabang baru, tambah akun kasir, serta atur profil toko untuk header nota.

---

## 6. Tahapan Pengerjaan (Roadmap)

1. **Tahap 1 — Setup Project & Database Cloud:** Menyiapkan struktur web app, skema database (Cabang, Produk, Stok, Transaksi, Item Transaksi), dan migrasi 50 produk + gambar dari `Subur Makmur.html`.
2. **Tahap 2 — Fitur Kasir (2 Jenis Nota) & Cetak Struk:** Membangun layar POS untuk Nota Pembelian Biasa & Nota Kulaan beserta tampilan print nota (58mm/80mm & A4).
3. **Tahap 3 — Dashboard Owner, History & Laporan Rugi Laba:** Membangun laporan keuangan harian/mingguan/bulanan, perhitungan rugi laba, dan pantauan stok menipis.
4. **Tahap 4 — Multi-Cabang, Hak Akses & PWA Installable:** Login Owner vs Kasir, manajemen cabang baru, dan konfigurasi PWA agar bisa di-install layaknya aplikasi di tablet/HP kasir.
