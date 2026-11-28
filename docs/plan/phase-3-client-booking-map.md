# Phase 3 — Map-First Booking Flow (`request/new`) ala Grab Selection

> **Tujuan Phase:** Menghapus total rasa "form web panjang" pada `src/app/(client)/request/new.tsx` dan menggantinya dengan **pengalaman pemesanan 1-layar ala Grab (`grab-ride-selection.jpg` & `grab-selection.webp`)**: peta interaktif di atas + daftar pilihan layanan/armada di bawah + sticky CTA.

---

## 1. Layout Map-First Booking (`src/app/(client)/request/new.tsx`)
### A. Area Atas (~42–48% Layar): Peta Interaktif + Pin Langsung
- Peta Leaflet 1.9.4 lokal langsung tampil aktif dengan **pin tengah tetap** (*center crosshair pin* warna Sky Blue) sehingga pengguna cukup **menggeser peta** untuk menyetel titik kendaraan secara presisi—tidak perlu lagi buka modal pin-picker terpisah!
- **Floating Overlays di Atas Peta:**
  - Kiri atas: Tombol bulat **Kembali**.
  - Tengah atas: **Location Pill** alamat/patokan (tap untuk mengetik alamat manual atau membuka bantuan **Sinyal Lemah / CS Darurat**).
  - Kanan bawah peta: Tombol bulat **Pusatkan ke GPS Saya**.

### B. Area Tengah/Bawah: Grab-Style Selection Sheet
1. **Header Ringkas Keluhan Terpilih:**
   - Menampilkan kategori terpilih (mis. `Ban Bocor`) dengan chip kecil `Ubah` (membuka picker 6 kategori cepat jika ingin ganti).
2. **Daftar Pilihan Armada / Biaya Panggil Pasti (Persis `grab-ride-selection.jpg`):**
   - 3 baris pilihan bersih menggunakan custom icon Soft 2.5D dari `assets/icons/tiers/` (tanpa kotak berat bersarang; baris terpilih mendapat highlight border Sky Blue + latar `brandSurfaceSubtle`):
     - `tier-motor.png` · **Montir Motor** — *"Untuk motor mogok, ban, aki, dll."* — **`Rp25.000`**
     - `tier-mobil.png` · **Montir Mobil** — *"Untuk mobil pribadi & niaga ringan"* — **`Rp45.000`**
     - `tier-derek.png` · **Derek / Towing** — *"Kendaraan tidak bisa jalan di tempat"* — **`Rp100.000`**
   - Info 1 baris transparan di bawah list: *"Biaya panggil pasti. Biaya perbaikan/suku cadang wajib kamu setujui dulu di lokasi."*
3. **Strip Aksi Cepat 3 Kolom (Persis Bar `Payment | Promo | Options` di `grab-selection.webp`):**
   - **Kendaraan:** Pill kendaraan dari Garasi (mis. `Vario 160 · B 1234 ABC`, tap untuk ganti/tanpa kendaraan).
   - **Detail/Catatan:** Tap untuk membuka *secondary Bottom Sheet* berisi input keluhan detail, gejala tambahan, catatan untuk montir, dan nomor WhatsApp (dengan indikator titik jika sudah terisi).
   - **Sinyal Lemah:** Tap untuk membuka sheet **Jalur CS Darurat** (`Alamat Manual`, `WhatsApp CS`, `Telepon CS`).

### C. Sticky Bottom Action Bar (*Thumb Zone*)
- Menempel tetap di bawah layar di atas safe-area:
  - Tombol pill Sky Blue 56px: **`Panggil Montir · Rp25.000`** (nominal berubah otomatis mengikuti pilihan Motor/Mobil/Derek).
  - Validasi inline muncul rapi di atas/dalam sheet bila WhatsApp atau keluhan belum valid (tetap tanpa `Alert.alert`).

## 2. Fitur Eksisting yang Wajib Tetap Utuh
- **Draf Offline `AsyncStorage` ber-TTL 2 jam** (scoped per user).
- **Pre-warm tarif & garasi** dari `useRequestPrewarm`.
- **Auto-select tier `Derek`** saat masuk dari kategori `Butuh Derek`.
- **Snapshot `callout_fee_tier` & `callout_fee_amount`** tetap konsisten dengan RPC `create_service_request`.

---

## Kriteria Selesai Phase 3
- [ ] User bisa memesan montir dari Beranda dalam <= 3 ketukan tanpa scroll form panjang.
- [ ] Pin lokasi bisa digeser langsung di peta bagian atas tanpa modal terpisah.
- [ ] Pemilihan `Motor / Mobil / Derek` terlihat sebersih referensi `grab-ride-selection.jpg`.
- [ ] Detail tambahan, garasi, dan fallback sinyal lemah dapat diakses rapi melalui strip opsi + secondary sheet.
- [ ] Draf offline 2 jam & validasi inline bekerja penuh di Light & Dark Mode.

---

## Catatan & Revisi User (Silakan Edit / Tambahkan Detail di Sini)
- *(Misal: apakah input keluhan singkat mau tetap terlihat 1 baris langsung di sheet utama atau cukup di dalam opsi Detail?)*
