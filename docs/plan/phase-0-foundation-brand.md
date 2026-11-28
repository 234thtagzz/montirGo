# Phase 0 — Brand Identity (Sky Blue + Logo Baru), Primitif Native Mobile & Shell 4 Tab

> **Tujuan Phase:** Mengubah "DNA visual" aplikasi dari gaya dashboard web ber-border berat menjadi fondasi **native mobile ala Grab/Uber** dengan identitas warna **Sky Blue** dan logo baru MontirGo, sebelum merombak layar satu per satu.

---

## 1. Pembaruan Identitas Warna (Sky Blue — WCAG AA)
Memperbarui `src/theme/primitives.ts` & `src/theme/tokens.ts` (serta `docs/design/tokens.md`):
- **Light Mode Primary:**
  - `actionPrimaryBg`: Sky Blue tegas (mis. `#0284C7` / `#0B84F3` — diverifikasi rasio kontras teks `#FFFFFF` >= 4.5:1; untuk tombol besar/bold pill juga tetap tajam & segar seperti `MontirGo-logo.png`).
  - `actionPrimaryPressed`: `#0369A1` / `#086CD1`.
  - `brandSurfaceSubtle`: `#E0F2FE` / `#EFF8FF` (untuk highlight kartu terpilih ala Grab, pill aktif, dan latar ikon).
  - `textBrand`: `#0369A1` (kontras tinggi di atas putih).
- **Dark Mode Primary:**
  - `actionPrimaryBg`: `#38BDF8` dengan teks `#0B1120` (kontras sangat tinggi di layar gelap).
  - `actionPrimaryPressed`: `#0EA5E9`.
  - `brandSurfaceSubtle`: tint biru gelap lembut di atas `#0F172A`.
- **Emergency Accent (Badge/Indikator Saja):**
  - Tetap simpan token `emergency` (Oranye/Amber) khusus untuk *urgent badge*, countdown peringatan, dan ikon kategori darurat—tidak lagi mengambil alih semua CTA utama.
- **Permukaan Lebih Bersih (Less Boxes):**
  - Menambah pola *hairline divider* & *tonal elevation* agar layar tidak penuh kotak border 1px.

## 2. Pembaruan Logo, App Icon & Splash Screen
Merujuk `docs/design/references/MontirGo-logo.png`:
- Buat komponen reusable `src/components/ui/brand-logo.tsx`:
  - Varian `mark` (ikon kunci pas melaju biru sky), `wordmark` (`Montir` navy bold-italic + `Go` sky blue), dan `full` (ikon + wordmark + tagline opsional), mendukung Light & Dark Mode.
- Perbarui aset native di `assets/images/`:
  - `montirgo-mark.png`, `icon.png`, `adaptive-icon` foreground/background (`android-icon-foreground.png`, `android-icon-background.png`, `android-icon-monochrome.png`), `splash-icon.png`, dan `favicon.png`.
- Selaraskan `backgroundColor` splash & adaptive icon di `app.json` ke Sky Blue baru (tetap tanpa menyentuh folder `android/` atau `ios/`).

## 2B. Sistem Custom Icon (Opsi A — Soft 2.5D ala Grab/Gojek Modern)
Semua aset custom icon di-generate menggunakan `image-generator` dengan **master art direction seragam** (Soft 2.5D semi-3D isometric, sudut tumpul ramah, soft gradient lighting dari kiri atas, tanpa outline hitam kasar, latar transparan PNG, palet harmonis Sky Blue `#1E88F6`–`#38BDF8` + Dark Navy `#1B355B` + Putih/Silver + aksen fungsional kecil), lalu ditinjau visual satu per satu:
- **`assets/icons/services/` (6 Ikon Layanan Cepat — duduk di atas squircle lembut):**
  - `ban.png` (Ban Bocor: ban miring 3/4 bervelg silver + paku/titik bocor oranye + garis udara biru muda)
  - `aki.png` (Aki & Kelistrikan: kotak aki navy-putih + terminal merah-biru + petir kuning-oranye)
  - `montir.png` (Mogok / Mesin: blok mesin/gear silver-navy + kunci pas Sky Blue menyilang + tanda darurat kecil)
  - `derek.png` (Butuh Derek: truk flatbed 3/4 Sky Blue & putih + hook derek + rotator kuning)
  - `bensin.png` (Bensin Darurat: jerigen merah-oranye ramah dengan corong + tetesan kuning)
  - `servis.png` (Servis Ringan: botol oli/perisai Sky Blue + kunci pas silver + centang hijau kecil)
- **`assets/icons/tiers/` (3 Ikon Pilihan Armada — sudut 3/4 seragam):**
  - `tier-motor.png` (Skuter matik modern putih-navy dengan box peralatan montir Sky Blue di jok belakang)
  - `tier-mobil.png` (Mobil servis putih-silver dengan garis Sky Blue & ikon kunci pas kecil di pintu)
  - `tier-derek.png` (Truk towing flatbed Sky Blue & putih dengan lampu amber di atap)
- **`assets/icons/map/` (3 Marker Peta — untuk Leaflet & tracking):**
  - `marker-mechanic-motor.png` (Top-down montir naik motor berhelm/jaket Sky Blue, bisa dirotasi sesuai heading)
  - `marker-mechanic-car.png` (Top-down mobil/truk servis putih beraksen Sky Blue)
  - `marker-client-pin.png` (Pin lokasi Sky Blue solid berbingkai putih + ikon kendaraan/titik kecil)
- **`assets/icons/features/` (3 Ikon Fitur & Pembayaran):**
  - `ai-assistant.png` (Balon chat/sparkle 2.5D gradasi Sky Blue + ungu-biru lembut + aksen kunci pas kecil)
  - `pay-qris.png` (Kartu/QR digital 2.5D Sky Blue bersih)
  - `pay-cash.png` (Tumpukan uang kertas hijau-putih rapi)
- Buat komponen tipis `src/components/ui/custom-icon.tsx` (berbasis `expo-image`) agar pemakaian semua custom icon terpusat, type-safe, dan tampil tajam di Light & Dark Mode.
- **Ikon Sistem/Utilitas (TIDAK Custom):** Navigasi, 4 tab bar, tombol telepon/WA, gembok biaya panggil, form, dan pengaturan tetap memakai `Ionicons`.

## 3. Upgrade Primitif UI ke Rasa Native Mobile (`src/components/ui/`)
- **`Button`:** Mendukung prop/varian `pill` (`borderRadius: 999`) seperti tombol penuh di `MontirGo-welcome-or-login-screen.png` & Grab, plus *sticky bottom footer wrapper* (`StickyFooter`) dengan *safe-area inset* & bayangan atas halus.
- **`BottomSheet` / `DraggableSheet`:** Mendukung mode *persistent non-modal sheet* (bisa ditarik di atas peta tanpa backdrop gelap, *multi-snap* seperti `peek / half / expanded`) untuk dipakai di Phase 2, 3, 4, dan 5.
- **`FloatingMapControls`:** Primitif tombol melingkar mengambang di atas peta (Back button kiri atas, Re-center GPS kanan bawah, Safety/CS pill kanan atas) seperti `grab-selection.webp` dan `mapp-tracker.webp`.
- **`ListRow` / `HairlineDivider`:** Primitif baris datar dengan ikon, judul, subjudul, nilai/chevron kanan, dan garis pemisah tipis (menggantikan kebiasaan membungkus setiap baris dalam kotak `Surface`).
- **`ScreenHeader`:** Varian header lebih bersih (tanpa border kotak berat di tombol kembali; jarak lebih lega).

## 4. Penyederhanaan Bottom Tab Bar (5 Tab → 4 Tab)
- **Client (`src/app/(client)/(tabs)/_layout.tsx`):**
  - 4 tab bersih: **`Beranda`** · **`Pesanan`** · **`Garasi`** · **`Profil`**.
  - Pindahkan layar `ai-assistant` dari tab bar menjadi stack screen (`src/app/(client)/ai-assistant.tsx` atau `href: null` agar route lama tetap tidak putus) yang dibuka lewat tombol shortcut mengambang *"Tanya AI"* di Beranda.
- **Montir (`src/app/(mechanic)/(tabs)/_layout.tsx`):**
  - 4 tab bersih: **`Beranda`** · **`Request`** · **`Aktivitas`** · **`Profil`**.
  - Pindahkan `ai-assistant` dari tab bar menjadi stack/hidden tab (`href: null`) yang diakses lewat shortcut cepat di Beranda & detail order.
- Styling tab bar: latar bersih, *hairline top border*, ikon & label proporsional dengan indikator aktif Sky Blue ala Grab/Gojek.

---

## Kriteria Selesai Phase 0
- [x] Seluruh token Sky Blue terpasang di Light & Dark Mode dan lolos kontras WCAG AA (`#0275C2`/`#FFFFFF` 4.85:1 Light, `#38BDF8`/`#0B1120` 8.82:1 Dark).
- [x] Logo baru tampil konsisten di `BrandLogo`, splash (`#0284C7` + white mark), dan app icon/adaptive icon.
- [x] Seluruh 15 aset custom icon (`assets/icons/{services,tiers,map,features}/`) terpasang sebagai PNG transparan bersih dan terhubung via `CustomIcon` *(catatan: 12 aset utama adalah render Soft 2.5D dari `image-generator`; 3 aset sisanya — `pay-cash`, `marker-mechanic-car`, `marker-client-pin` — memakai fallback PNG beresolusi tinggi seragam sementara dan bisa langsung diganti tanpa ubah kode saat kuota `image-generator` reset)*.
- [x] Primitif `DraggableSheet`, `StickyFooter`, `FloatingMapControls`, `ListRow`/`HairlineDivider`, `Button` varian `pill`, dan `ScreenHeader` bersih siap dipakai Phase 1–6.
- [x] Tab bar Client & Montir menjadi 4 tab yang bersih dengan `ai-assistant` dipindahkan ke Stack screen (`/(client)/ai-assistant` & `/(mechanic)/ai-assistant`) + tombol shortcut `Tanya AI` / `AI Asisten`.
- [x] `npx tsc --noEmit`, `npm run lint`, `npx eslint src --no-cache`, dan ratchet `0` lolos.

---

## Catatan & Revisi User (Silakan Edit / Tambahkan Detail di Sini)
- *(Tambahkan catatan warna spesifik, preferensi radius tombol, atau detail aset logo di sini sebelum Phase 0 dimulai)*
