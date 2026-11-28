# Phase 5 — Pengalaman Montir ala GrabDriver / Uber Driver

> **Tujuan Phase:** Mengubah seluruh sisi montir dari dashboard bergaya admin web menjadi **aplikasi mitra lapangan ala GrabDriver / Uber Driver**: cepat dibaca satu lirikan, aman dioperasikan dengan satu ibu jari, dan peta-sentris.

---

## 1. Beranda Montir Map-First (`src/app/(mechanic)/(tabs)/index.tsx`)
### A. Lapisan Belakang: Peta Posisi & Radar Montir
- Menampilkan lokasi GPS montir saat ini di peta Leaflet lokal (Light & Dark Mode) dengan radius radar saat status **`SIAGA`**.
- **Floating Top Bar:**
  - Kiri: Avatar / status verifikasi ringkas.
  - Tengah: **Pill Pendapatan Hari Ini / Saldo** (mis. **`Rp49.500`** · tap untuk langsung masuk ke `earnings.tsx`, persis Uber Driver!).
  - Kanan: Tombol lingkaran **Notifikasi** (unread badge) + Re-center GPS.

### B. Kontrol Utama di *Thumb Zone* (Bottom Bar / Sheet)
- **Saat `OFFLINE`:** Sheet bawah ringkas *"Kamu sedang offline"* + tombol besar melingkar/pill **`MULAI SIAGA`** (warna Sky Blue).
- **Saat `SIAGA` (Idle):** Status bar halus *"Mencari request di sekitarmu..."* + toggle mudah untuk `OFFLINE` + chip ringkas `0 order aktif`.
- **Saat Ada Request Masuk (`Floating Incoming Job Card`):**
  - Muncul kartu mengambang tegas tepat di atas peta Beranda (ala kartu tawaran job Uber Driver / GrabDriver):
    - Badge kategori & tier (`Ban Bocor · Motor`) + **Jarak (`± 1,8 km`)** + **Biaya Panggil (`Rp25.000`)**.
    - Keluhan 2 baris + nama kendaraan client.
    - Tombol 56px Sky Blue penuh: **`Ajukan Diri`** + opsi kecil `Lewati / Lihat Detail`.
- **Saat Ada Order Aktif:** Kartu status order aktif tetap menempel mencolok (*"Order aktif · Menuju lokasi / Tiba di lokasi"*) agar 1 tap langsung kembali ke pekerjaan berjalan.

## 2. Tab `Request` (`src/app/(mechanic)/(tabs)/requests.tsx`) & Detail Request (`request/[id]`)
- Daftar lengkap seluruh request terbuka di sekitar (memanfaatkan `FlatList`), layout kartu lebih bersih dengan hirarki **Keluhan → Jarak & Biaya Panggil → Tombol 56px `Ajukan Diri`**.

## 3. Layar Perjalanan (`trip/[id]`) & Order Aktif (`active-order/[id]`)
- **`mechanic_assigned` (Menunggu Konfirmasi Client):** Kartu fokus menunggu dengan countdown besar + info client + tombol batal aman.
- **`mechanic_accepted` & `on_the_way` (`trip/[id]`):**
  - Full-screen peta rute navigasi + tombol cepat buka Google Maps eksternal + Draggable Sheet ringkas berisi nama client, kendaraan, ETA, tombol Call/WA, dan **`SwipeAction`** (`Geser: Mulai Perjalanan` → `Geser: Sampai di Lokasi`).
- **`arrived` (Form Estimasi & Foto Bukti):**
  - Full-screen bersih tanpa peta; baris `Biaya Panggil` terkunci rapi, **quick-pick chips** untuk tambah jasa/suku cadang 1 ketukan, uploader foto kerusakan (kamera/galeri <= 300 KB), kalkulasi real-time (`Total`, `Fee 10%`, `Estimasi diterima montir`), dan sticky CTA **`Kirim Estimasi ke Client`**.
  - Saat `pending_approval`: countdown jelas + tombol `Tarik & Edit Estimasi`.
  - Saat `approved`: banner hijau + `Ajukan Biaya Tambahan` (mid-repair add-on) + sticky CTA **`Finalisasi & Kirim Tagihan`**.
- **`payment` & `paid`:**
  - Saat tunai: **`SwipeAction` #3 (`Geser: Terima Tunai Rp...`)** menonjol di bawah.
  - Saat `callout_only`: banner jelas *"Biaya panggil saja"* dan tombol `Revisi Tagihan` tetap tersembunyi.

## 4. Keuangan Mitra (`earnings.tsx`, `withdraw.tsx`, `payout-accounts.tsx`)
- Desain ulang bergaya halaman **Pendapatan Uber/Grab Driver**:
  - Hero angka pendapatan besar (`tabular-nums`), pemisah jelas antara `Saldo Tersedia`, `Menunggu Settlement`, dan `Tunggakan Komisi` (untuk order tunai).
  - Tombol pill **`Tarik Saldo`** & **`Rekening Bank`** yang bersih.
  - Riwayat transaksi bergaya *grouped list* dengan *hairline divider* (bukan kartu tebal satu per satu).

---

## Kriteria Selesai Phase 5
- [ ] Beranda Montir berbasis peta + pill saldo atas + tombol SIAGA dominan + Floating Incoming Job Card.
- [ ] Seluruh 3 `SwipeAction` (`Mulai Perjalanan`, `Sampai di Lokasi`, `Konfirmasi Terima Tunai`) berjalan mulus tanpa konflik gesture.
- [ ] Alur estimasi, foto kerusakan, `callout_only`, dan halaman Earnings tampil bersih di Light & Dark Mode.

---

## Catatan & Revisi User (Silakan Edit / Tambahkan Detail di Sini)
- *(Misal: apakah di Beranda Montir tombol SIAGA lebih suka berupa tombol bulat "GO" di tengah bawah ala Uber Driver, atau saklar pill penuh ala GrabDriver?)*
