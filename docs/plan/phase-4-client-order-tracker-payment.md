# Phase 4 — Unified Live Map Tracker (`requested`–`on_the_way`) + Full-Screen Digital Approval, Payment & Receipt (`arrived`–`paid`)

> **Tujuan Phase:** Mengadopsi pengalaman tracking ala **Grab (`mapp-tracker.webp`)** untuk seluruh fase pencarian hingga perjalanan montir, lalu bertransisi otomatis ke **layar penuh yang bersih dan fokus** saat montir tiba (`arrived`), pembayaran (`payment`), dan struk selesai (`paid`).

---

## 1. Mode A: Map + Draggable Bottom Sheet (`requested` → `mechanic_assigned` → `mechanic_accepted` → `on_the_way`)
Menyatukan `orders/[id]` dan `tracking/[id]` untuk 4 status awal agar pengguna tidak perlu bolak-balik layar:

### A. Tahap `requested` (Mencari Montir)
- **Peta:** Menampilkan lokasi kendaraan dengan **animasi gelombang radar Sky Blue** (*pulsing rings*).
- **Floating Top:** Tombol bulat Kembali + tombol `Bantuan / CS`.
- **Bottom Sheet:**
  - Progress bar halus + judul: *"Mencari montir terdekat..."*
  - Ringkasan singkat layanan (`Motor · Ban Bocor · Biaya panggil Rp25.000`).
  - Opsi sekunder halus: `Batalkan Pesanan` (membuka `ConfirmSheet`).

### B. Tahap `mechanic_assigned` (Konfirmasi Montir)
- Peta tetap tampil di belakang; Bottom Sheet naik menampilkan profil montir yang mengajukan diri:
  - Countdown pill di kanan atas (`5:00`).
  - Foto/Avatar + nama montir + badge `Terverifikasi` + rating & jumlah job selesai.
  - **Badge Kendaraan & Plat Nomor Kontras Tinggi** (ala `B 1234 TOY` di `mapp-tracker.webp`): mis. **`B 9876 MGO`** (`Honda Vario 160 Hitam`).
  - Keahlian, pengalaman, & nama bengkel (ringkas dengan *hairline divider*, bukan tumpukan kotak).
  - Sticky Bottom Actions: Pill Sky Blue **`Konfirmasi Montir`** + tombol sekunder **`Cari Montir Lain`**.

### C. Tahap `mechanic_accepted` & `on_the_way` (Live Tracking ala Grab `mapp-tracker.webp`)
- **Peta:** Custom marker `marker-client-pin.png` (lokasi client) + `marker-mechanic-motor.png` / `marker-mechanic-car.png` (marker montir bergerak berotasi sesuai arah) + garis rute Sky Blue + floating back & Safety/CS pill.
- **Draggable Bottom Sheet (`peek` / `expanded`):**
  - **Baris Status:** Ikon kendaraan + *"Montir menuju lokasimu"* di kiri, **ETA besar (`3 mnt · 1,8 km`)** di kanan.
  - **Hairline Divider**
  - **Baris Identitas Montir (Persis Grab di `mapp-tracker.webp`):**
    - Kiri: Avatar + **`ANDI BENGKEL JAYA · 5.0 ★`** + subtitle `Honda Vario 160 Hitam`.
    - Kanan: **Badge Plat Nomor Gelap Kontras Tinggi (`B 9876 MGO`)**.
  - **2 Tombol Split Aksi Cepat:** **`Telepon`** | **`WhatsApp / Chat`** (1 tap langsung hubungi).
  - **Saat sheet ditarik naik (`expanded`):** Tampil timeline progres visual, detail kendaraan client, dan ringkasan keluhan + indikasi AI.

---

## 2. Mode B: Full-Screen Bersih Tanpa Peta (`arrived` → `payment` → `paid` / `cancelled`)
Begitu status berubah ke **`arrived`**, layar beralih mulus ke tampilan penuh tanpa peta agar client fokus membaca angka & bukti foto:

### A. Tahap `arrived` — Digital Approval Estimasi
- **Status `draft`:** Tampilan fokus & menenangkan (*"Montir sedang memeriksa kendaraanmu"* + badge biaya panggil `Rp25.000`).
- **Status `pending_approval`:**
  - Header countdown estimasi + judul tegas: *"Setujui estimasi sebelum dikerjakan"*.
  - Daftar rincian item bersih bergaya **struk modern** (*hairline dividers*, baris terkunci `Biaya Panggil` dengan ikon gembok, total besar dengan `tabular-nums`).
  - Galeri thumbnail **foto bukti kerusakan** (ketuk untuk zoom layar penuh).
  - Sticky Footer: Pill Sky Blue **`Setujui Estimasi`**, opsi sekunder **`Minta Revisi`** (buka sheet input alasan), dan link/tombol destruktif jelas **`Tolak & Bayar Biaya Panggil Saja`**.
- **Status `approved`:** Indikator *"Estimasi disetujui · Montir sedang mengerjakan perbaikan"* + rincian terkunci.

### B. Tahap `payment` — Pembayaran Bersih
- Rincian tagihan bergaya struk (jika `callout_only`, tampilkan banner jelas *"Tagihan dikunci ke biaya panggil saja"*).
- Pilihan metode pembayaran ala Grab/Gojek (kartu pilihan bersih dengan custom icon dari `assets/icons/features/`):
  - `pay-qris.png` · **QRIS / E-Wallet (Xendit)**
  - `pay-cash.png` · **Tunai ke Montir**
- Sticky CTA: **`Bayar Rp55.000`** / **`Konfirmasi Bayar Tunai`**.

### C. Tahap `paid` / `cancelled` — Struk & Rating (*Peak-End Moment*)
- Header konfirmasi sukses yang hangat (ikon centang animasi lembut + total dibayar + metode + waktu).
- Rincian struk rapi (*hairline list*).
- **Kartu Rating & Ulasan Montir** (bintang besar interaktif + quick-tag pujian seperti *"Cepat"*, *"Ramah"*, *"Harga Jelas"* + catatan opsional; menampilkan label **`Biaya panggil saja`** bila `callout_only`).
- Aksi `Ajukan Keluhan` tetap tersedia rapi di bagian bawah (termasuk untuk `callout_only`).

---

## Kriteria Selesai Phase 4
- [ ] `requested`–`on_the_way` tampil menyatu di atas peta dengan gaya Grab (`mapp-tracker.webp`), termasuk badge plat nomor kontras tinggi.
- [ ] Begitu `arrived`, layar otomatis beralih ke mode full-screen bersih untuk Digital Approval, Payment, dan Receipt + Rating.
- [ ] Seluruh fitur backend (revisi estimasi, foto `quote-photos`, `callout_only`, `ConfirmSheet`, review, komplain) berfungsi 100%.

---

## Catatan & Revisi User (Silakan Edit / Tambahkan Detail di Sini)
- *(Misal: apakah ingin menambahkan quick-tag pujian di halaman rating? Atau ada detail khusus untuk halaman struk selesai?)*
