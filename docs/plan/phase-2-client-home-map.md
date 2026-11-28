# Phase 2 — Beranda Client Map-First + Grab Bottom Sheet

> **Tujuan Phase:** Mengubah `(client)/(tabs)/index.tsx` dari halaman kartu bertumpuk menjadi **Beranda Map-First ala Uber** dengan **Bottom Sheet shortcut layanan ala Grab** yang langsung terasa hidup saat aplikasi dibuka.

---

## 1. Struktur Layar Beranda Client (`src/app/(client)/(tabs)/index.tsx`)
### A. Lapisan Belakang: Peta Full-Screen Live (Leaflet 1.9.4 Lokal)
- Peta tampil memenuhi bagian atas hingga belakang sheet (`~50–55%` area visual saat sheet di posisi default *half/peek*).
- Menampilkan:
  - Titik lokasi GPS pengguna saat ini (*blue pulsing dot* + pin lokasi).
  - Marker montir siaga terdekat di sekitar (memanfaatkan RPC `list_nearby_mechanics` yang sudah ada—tetap mematuhi privasi tanpa plat nomor sebelum penugasan!).
  - Mendukung Light Mode & Dark Mode peta (`TripMap.setTheme`).
- **Floating Top Bar di Atas Peta:**
  - Kiri/Tengah: **Location Pill** mengambang (`GPS aktif · Kebon Melati` / koordinat, tap untuk refresh/re-center atau lihat fallback sinyal lemah).
  - Kanan: Tombol lingkaran **Notifikasi** (dengan titik merah unread) + tombol lingkaran **Re-center GPS**.
- **Floating Shortcut `Tanya AI`:**
  - Pill/FAB kecil elegan tepat di atas ujung kanan Bottom Sheet menggunakan custom icon `ai-assistant.png` (`Tanya AI`) agar mudah diakses kapan saja setelah tab bar diringkas ke 4 tab.

### B. Lapisan Depan: Draggable Bottom Sheet ala Grab
Dapat ditarik antara posisi **Default (~48% layar)** dan **Expanded (~82% layar)**:
1. **Drag Handle + Sapaan Ringkas:** Mis. *"Hai Budi, ada kendala di jalan?"* + status biaya panggil transparan (*"Mulai Rp25.000 · Estimasi disetujui dulu"*).
2. **Search / Action Bar Menonjol (ala "Where to?" Uber / Search Grab):**
   - Bar lembut berlatar `bgSurfaceSubtle` dengan ikon kaca pembesar/petir: **`"Kendaraan bermasalah? Panggil montir"`** → 1 tap langsung buka **Phase 3 (Map Booking)**.
3. **Grid Ikon Masalah Cepat ala Grab (`3x2` Clean Tiles — Tanpa Border Kotak Berat):**
   - Menggunakan 6 custom icon Soft 2.5D dari `assets/icons/services/` duduk di atas *squircle* lembut (`52–56px`) tanpa border tebal:
     - `ban.png` — `Ban Bocor`
     - `aki.png` — `Aki & Listrik`
     - `montir.png` — `Mogok / Mesin`
     - `derek.png` — `Butuh Derek`
     - `bensin.png` — `Bensin Darurat`
     - `servis.png` — `Servis Ringan`
   - 1 tap pada salah satu ikon langsung membuka **Phase 3 (`request/new`)** dengan kategori & tier biaya panggil yang sudah terisi otomatis.
4. **Floating Active Order Bar (Saat Ada Pesanan Berjalan):**
   - Jika client punya order aktif, tampilkan **banner status menonjol di bagian atas sheet** (warna Sky Blue lembut, ikon status live, nama montir jika sudah ditugaskan, dan panah `Lacak ->` / `Lihat Estimasi ->`) agar tidak tertimbun di bawah.

## 2. Layar Daftar Layanan (`src/app/(client)/services.tsx`)
- Diperhalus dari grid kartu ber-border menjadi list/grid bersih ala Grab dengan pencarian cepat & deskripsi singkat per masalah, langsung menuju Map Booking.

## 3. Fallback Sinyal Lemah di Beranda
- Jika GPS belum didapat atau offline, peta tetap tampil aman (tanpa layar putih error), location pill berubah menjadi status peringatan halus (*"GPS belum terkunci — ketuk untuk atur manual"*), dan user tetap bisa menekan kategori untuk masuk ke booking dengan alamat manual + CS darurat.

---

## Kriteria Selesai Phase 2
- [ ] Beranda Client langsung menampilkan peta full-screen + titik lokasi & montir terdekat.
- [ ] Bottom Sheet bisa ditarik mulus (*peek / expanded*) dengan shortcut 6 masalah ala Grab dan tombol mengambang `Tanya AI`.
- [ ] Active Order Bar langsung terlihat dan mengarah ke Phase 4.
- [ ] Performa scroll & gesture mulus di Expo Go (Android fisik) di Light & Dark Mode.

---

## Catatan & Revisi User (Silakan Edit / Tambahkan Detail di Sini)
- *(Misal: apakah di grid Beranda ingin 6 ikon `3x2` atau 4 ikon utama + tombol `Lainnya`? Apakah ingin menampilkan titik montir terdekat di peta Beranda atau cukup titik lokasi user saja?)*
