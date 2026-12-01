# Phase 3 — Map-First Booking Flow (`request/new`) ala Grab Selection

> **Status:** `Selesai ✅`
> **Tujuan Phase:** Menghapus total rasa "form web panjang" pada `src/app/(client)/request/new.tsx` dan menggantinya dengan **pengalaman pemesanan 1-layar ala Grab (`grab-ride-selection.jpg` & `grab-selection.webp`)**: peta interaktif di atas (~42% layar) + panel pilihan ber-sudut atas melengkung di bawah + sticky CTA di _thumb zone_.

---

## 1. Keputusan Desain Terkunci (Hasil `/grill-me`)

1. **Fixed Split Layout (Bukan Draggable Sheet):**
   - Area atas (~42% tinggi layar): Peta interaktif Leaflet 1.9.4 lokal.
   - Area bawah (sisa layar di atas Sticky CTA): Panel pilihan ber-sudut atas melengkung (`borderTopLeftRadius` / `borderTopRightRadius`) dengan `ScrollView` internal ringan agar geser/zoom peta di atas stabil 100% tanpa konflik gestur sheet.
2. **Geser Pin Auto-Update Langsung:**
   - Pin tengah tetap (_center crosshair pin_ warna Sky Blue) langsung terpasang di peta bagian atas — tanpa modal pin-picker terpisah.
   - Saat peta berhenti digeser (`moveend`), koordinat otomatis diperbarui dan alamat di-_reverse-geocode_ dengan debounce `~500ms` langsung ke **Location Pill** di atas peta (tanpa tombol konfirmasi ekstra).
3. **Header Keluhan Super Bersih:**
   - Panel utama hanya menampilkan kategori terpilih (ikon Soft 2.5D + nama kategori, mis. `Ban Bocor`) + chip kecil **`Ubah`** (membuka sheet 6 kategori cepat) + badge kecil **`Draf dipulihkan`** bila draf aktif.
   - Keluhan utama otomatis terisi dari `presetIssue` kategori terpilih; pengeditan teks keluhan detail ditempatkan di sheet sekunder **Detail & Catatan**.
4. **Daftar Pilihan Armada / Biaya Panggil Pasti (Persis `grab-ride-selection.jpg`):**
   - 3 baris pilihan bersih menggunakan `CustomIcon` Soft 2.5D dari `assets/icons/tiers/` (tanpa kotak berat bersarang; baris terpilih mendapat highlight border Sky Blue + latar `brandSurfaceSubtle`):
     - `tier-motor.png` · **Montir Motor** — _"Untuk motor mogok, ban, aki, dll."_ — **`Rp25.000`** (`tabularNums`)
     - `tier-mobil.png` · **Montir Mobil** — _"Untuk mobil pribadi & niaga ringan"_ — **`Rp45.000`** (`tabularNums`)
     - `tier-derek.png` · **Derek / Towing** — _"Kendaraan tidak bisa jalan di tempat"_ — **`Rp100.000`** (`tabularNums`)
   - 1 baris catatan transparansi biaya tepat di bawah daftar:
     _"Biaya panggil pasti. Biaya perbaikan/suku cadang wajib kamu setujui dulu di lokasi."_
5. **Strip Aksi Cepat 3 Kolom (Persis Bar Opsi `grab-selection.webp`):**
   - **Kendaraan:** Pill kendaraan dari Garasi (mis. `Vario 160 · B 1234 ABC` atau `Pilih kendaraan`), membuka secondary `BottomSheet` **Pilih Kendaraan**:
     - Daftar kendaraan dari Garasi + opsi `Tanpa kendaraan`.
     - Preview `VehicleProfileCard` (`variant="compact"`) + tombol **Tambah/Ganti Foto Kendaraan** (tetap dipertahankan di sini).
     - Tombol **Tambah Kendaraan Baru** (navigasi ke Garasi/tambah kendaraan).
   - **Detail:** Membuka secondary `BottomSheet` **Detail & Catatan** (`Keluhan utama` wajib, `Gejala tambahan`, `Nomor WhatsApp` wajib, `Catatan untuk montir`).
     - Jika nomor WA dari profil kosong/belum valid atau keluhan belum valid, tampilkan **titik penanda** pada tombol `Detail`.
     - Jika CTA `Panggil Montir` ditekan saat nomor WA atau keluhan belum valid, sheet **Detail & Catatan** otomatis terbuka menampilkan error validasi inline + fokus ke field terkait.
   - **Sinyal Lemah:** Disatukan dengan tap **Location Pill** di atas peta; keduanya membuka satu secondary `BottomSheet` **Alamat & Bantuan CS** yang berisi:
     - Input alamat / patokan manual.
     - Tombol `Deteksi Ulang GPS`.
     - Tombol jalur darurat `WhatsApp CS` & `Telepon CS`.
6. **Sticky Bottom Action Bar (_Thumb Zone_):**
   - Menempel tetap di bawah layar di atas `safe-area` (`StickyFooter`):
     - Tombol pill Sky Blue 56px: **`Panggil Montir · RpXX.XXX`** (nominal berubah dinamis mengikuti pilihan `Motor` / `Mobil` / `Derek`).
     - Indikator validasi inline rapi tanpa `Alert.alert()`.

---

## 2. Rencana File & Perubahan Teknis

| File                                                   | Aksi          | Tanggung Jawab Utama                                                                                                                                                                                                                                                                                                                                                                         |
| :----------------------------------------------------- | :------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/features/client/request/booking-map-header.tsx`   | **Buat Baru** | Inline Leaflet 1.9.4 pin map (`buildPinPickerMapHtml`), floating tombol bulat **Kembali** (kiri atas), **Location Pill** (tengah atas, tap buka sheet Alamat & CS), tombol bulat **Re-center GPS** (kanan bawah peta), center crosshair pin Sky Blue, serta non-blank fallback untuk Web/offline.                                                                                            |
| `src/features/client/request/tier-selection-list.tsx`  | **Buat Baru** | 3 baris armada Grab-style dengan `CustomIcon` (`tier-motor`, `tier-mobil`, `tier-derek`), harga `tabularNums` dari `PlatformPricingAndSupport`, highlight `brandSurfaceSubtle` + border Sky Blue, dan 1 baris info transparansi biaya.                                                                                                                                                       |
| `src/features/client/request/booking-option-strip.tsx` | **Buat Baru** | Strip aksi cepat 3 kolom (`Kendaraan`, `Detail`, `Sinyal Lemah`) dengan indikator titik penanda bila data wajib (`WA` / keluhan) belum lengkap atau sudah diisi.                                                                                                                                                                                                                             |
| `src/features/client/request/booking-sheets.tsx`       | **Buat Baru** | 4 secondary `BottomSheet`: (1) `Ubah Kategori` (grid 6 kategori + `CustomIcon`), (2) `Pilih Kendaraan` (Garasi + `VehicleProfileCard` + **Tambah/Ganti Foto** + **Tambah Kendaraan**), (3) `Detail & Catatan` (`Keluhan`, `Gejala`, `WhatsApp`, `Catatan`, dengan `KeyboardAvoidingView` aman Android), (4) `Alamat & Bantuan CS` (alamat manual, deteksi GPS, `WhatsApp CS`, `Telepon CS`). |
| `src/features/client/request/use-new-request.ts`       | **Update**    | Tambah handler `handleMapCenterChange` dengan debounce reverse-geocode `~500ms` (sinkron ke `address` & prewarm tanpa menimpa alamat manual yang baru diketik user secara agresif); tambah state sheet aktif & validasi auto-open sheet `Detail` saat submit gagal di field WA/keluhan.                                                                                                      |
| `src/app/(client)/request/new.tsx`                     | **Rebuild**   | Rakit Fixed Split Map-First Booking (`BookingMapHeader` + panel pilihan + `TierSelectionList` + `BookingOptionStrip` + `StickyFooter` CTA + `BookingSheets`); rapikan komponen form lama yang tidak lagi dipakai jika tidak direferensikan modul lain.                                                                                                                                       |

---

## 3. Fitur Eksisting yang Wajib Tetap Utuh

- **Draf Offline `AsyncStorage` ber-TTL 2 jam** (scoped per user, debounce 400ms, auto-clear setelah submit sukses).
- **Pre-warm tarif, lokasi, & garasi** dari `useRequestPrewarm`.
- **Auto-select tier `Derek`** saat masuk dari kategori `Butuh Derek` (`category=derek`), serta auto-derive tier dari kendaraan terpilih bila user belum memilih manual.
- **Upload & hapus foto kendaraan** (`pickVehiclePhoto` / `uploadVehiclePhoto` / `updateVehiclePhoto`) di dalam sheet `Pilih Kendaraan`.
- **Snapshot `callout_fee_tier` & `callout_fee_amount`** tetap konsisten dengan RPC `create_service_request` dan background trigger `analyzeRequest(id)`.
- **Guardrail UI & Kode:** `StyleSheet` + semantic tokens (`useAppTheme()`, `useThemedStyles()`), `Plus Jakarta Sans` per-weight mapping (tanpa mencampur `fontWeight` dengan `fontFamily`), zero hardcoded `#HEX`/`rgba(...)`, zero `fontSize < 11`, zero `Alert.alert()`, `KeyboardAvoidingView` aman Android (`behavior={Platform.OS === 'ios' ? 'padding' : undefined}`).

---

## 4. Kriteria Selesai & Gate Verifikasi Phase 3

- [x] User bisa memesan montir dari Beranda dalam `<= 3` ketukan tanpa scroll form web panjang.
- [x] Pin lokasi dapat digeser langsung di peta bagian atas (~42% layar) dengan auto-update koordinat & reverse-geocode `~500ms` ke Location Pill (tanpa modal pin-picker terpisah).
- [x] Panel utama bersih (kategori + chip `Ubah`, 3 baris armada `Motor / Mobil / Derek`, strip 3 opsi, dan Sticky CTA `Panggil Montir · RpXX.XXX`).
- [x] Tap **Kendaraan**, **Detail**, dan **Sinyal Lemah / Location Pill** membuka secondary `BottomSheet` sesuai spesifikasi; validasi WA/keluhan otomatis membuka sheet **Detail & Catatan**.
- [x] Draf offline 2 jam, upload foto kendaraan, dan fallback sinyal lemah dipertahankan untuk Light & Dark Mode (tinggal uji visual langsung di HP).
- [x] Lolos `npx tsc --noEmit`, `npm run lint`, `npx eslint src --no-cache`, dan `node scripts/generate-design-ratchet.mjs` (`0 hardcoded values`, `0 Alert.alert calls`).

---

## Catatan & Revisi User (Silakan Edit / Tambahkan Detail di Sini)

- _(Semua poin utama Phase 3 sudah dikunci lewat `/grill-me` pada 2026-12-01. Tambahkan catatan tambahan di sini sebelum eksekusi jika ada perubahan.)_
