# Phase 2 — Beranda Client Map-First + Grab Bottom Sheet

> **Tujuan Phase:** Mengubah `(client)/(tabs)/index.tsx` dari halaman kartu bertumpuk menjadi **Beranda Map-First ala Uber** dengan **Bottom Sheet shortcut layanan ala Grab** yang langsung terasa hidup saat aplikasi dibuka — tanpa sapaan bertele-tele dan tanpa elemen dashboard web.

---

## Keputusan Terkunci (Hasil Diskusi & `/grill-me`)

1. **Peta Beranda Full-Screen (Leaflet 1.9.4 Lokal — Light & Dark Mode):**
   - Menampilkan **pin lokasi GPS live pengguna** + **lingkaran radius jangkauan Sky Blue halus**, **tanpa** menaruh marker koordinat montir palsu (mematuhi privasi & RLS `NearbyMechanic` yang sengaja tidak mengekspos koordinat montir sebelum penugasan).
   - **Floating Top Bar (`FloatingMapControls`):**
     - Kiri/Tengah: **Location Pill** alamat GPS live (ketuk untuk *re-center* / refresh GPS; bila GPS mati/belum terkunci berubah menjadi status peringatan amber *"GPS belum aktif · Ketuk untuk aktifkan"*).
     - Kanan: Tombol bulat **Notifikasi** (`48×48`, badge unread).
     - Pil kecil jumlah montir online asli (mis. `"2 montir siaga di sekitar"`).
2. **Shortcut Mengambang di Atas Tepi `DraggableSheet`:**
   - Di kanan bawah area peta (tepat di atas tepi kanan `DraggableSheet`): tombol bulat **Re-center GPS** + pil mengambang **`Tanya AI`** (memakai `CustomIcon name="ai-assistant"`, 1 tap ke `/(client)/ai-assistant`).
3. **Isi Default `DraggableSheet` (~48% layar) — TANPA Sapaan & TANPA Teks Info Ringkas:**
   - **Active Order Bar** (muncul otomatis di paling atas *hanya* saat ada pesanan aktif atau montir menunggu konfirmasi → 1 tap langsung ke tracking/detail order).
   - **Action Bar ala Uber/Grab:** Bar lembut `bgSurfaceSubtle` (`"Kendaraan bermasalah?"` + aksen panah/pill `"Panggil"` di kanan) → 1 tap langsung buka `/(client)/request/new`.
   - **Grid 6 Ikon Layanan Cepat (`3×2`) tanpa kotak border berat:** Memakai seluruh 6 custom icon Soft 2.5D (`ban`, `aki`, `montir`, `derek`, `bensin`, `servis`) di atas squircle lembut (`brandSurfaceSubtle`/`bgSurfaceSubtle`) → 1 tap langsung buka booking dengan kategori terisi otomatis.
4. **Isi Expanded `DraggableSheet` (~82% layar saat ditarik ke atas):**
   - Strip **Kendaraan Saya (Garasi)** — 1 tap kendaraan langsung ke booking dengan `vehicleId` terisi.
   - Daftar ringkas **Montir Siaga Terdekat** (avatar, nama, bengkel, rating, jarak `distance_km`) + tautan **"Semua layanan"** → `/(client)/services`.
   - **Dihapus dari Beranda:** kotak statistik web (`HomeSummary`) dan kartu panduan generik (`PromoCarousel`).
5. **Layar `Semua Layanan` (`src/app/(client)/services.tsx`) & Fallback GPS Lemah:**
   - Dirapikan menjadi daftar datar native mobile memakai **`ListRow` + `HairlineDivider` + `CustomIcon` Soft 2.5D** + **Search Bar** cepat di atas (*"Cari layanan, mis. aki atau ban…"*).
   - Bila GPS belum aktif / sinyal lemah: peta tetap aman pada area default (tanpa layar putih error), Location Pill berubah status amber dengan aksi aktifkan GPS, dan semua kategori tetap bisa diketuk untuk booking alamat manual + CS darurat.

---

## Rincian Komponen & File Phase 2

1. **Map Component (`src/features/client/components/client-home-map.tsx` + `buildHomeMapHtml` di `src/features/mechanic/components/trip/trip-map-html.ts`):**
   - WebView Leaflet 1.9.4 lokal (zero CDN eksternal), mendukung `setTheme(mapTokens)` real-time untuk Light & Dark Mode, `setUserLocation(lat, lng, accuracy)`, `recenter()`, lingkaran radius Sky Blue halus, dan pin lokasi klien bersih.
   - Fallback non-blank jika WebView gagal / offline.
2. **Client Home (`src/app/(client)/(tabs)/index.tsx`):**
   - Full-screen `ClientHomeMap` di lapisan belakang.
   - `FloatingMapControls` di atas peta (Location Pill + Notifikasi + pil jumlah montir siaga di atas; Re-center GPS + pil `Tanya AI` duduk dinamis di atas tepi `DraggableSheet`).
   - `DraggableSheet` multi-snap (`['48%', '82%']`) berisi:
     - Active Order / Pending Assignment compact banner (kondisional)
     - Action Bar `"Kendaraan bermasalah?"`
     - `ServiceGrid` versi 3×2 memakai `CustomIcon` Soft 2.5D (tanpa border kotak berat)
     - *Below the fold (Expanded):* `VehicleStrip` (Garasi cepat), `NearbyMechanics` (montir siaga ringkas), dan baris tautan `Semua layanan`.
   - Realtime subscription `service_requests` + `prewarmClientHome()` tetap dipertahankan.
3. **Layar Semua Layanan (`src/app/(client)/services.tsx`):**
   - Full-bleed flat surface (`bgSurface` Light / `bgCanvas` Dark), `ScreenHeader` bersih, input pencarian cepat `TextField variant="filled"`, daftar terkelompok (*Darurat di Lokasi* & *Perawatan & Lainnya*) memakai `ListRow` + `HairlineDivider` + `CustomIcon` Soft 2.5D.

---

## Kriteria Selesai Phase 2
- [x] Beranda Client menampilkan peta full-screen (Leaflet 1.9.4 lokal, Light & Dark Mode) dengan pin GPS, radius Sky Blue, dan Floating Top Bar (Location Pill + Notifikasi + pill jumlah montir siaga).
- [x] `DraggableSheet` berjalan mulus (`46%` ↔ `76%`) **tanpa sapaan & tanpa teks info ringkas**: langsung Active Order Bar (jika ada) → Action Bar `"Kendaraan bermasalah?"` → Grid 6 CustomIcon 2.5D (`3×2`) → Expanded (Garasi + Montir Siaga + Semua Layanan).
- [x] Shortcut mengambang `Tanya AI` + tombol Re-center GPS duduk rapi di atas tepi kanan sheet.
- [x] `services.tsx` tampil datar bersih dengan `ListRow` + `HairlineDivider` + `CustomIcon` 2.5D + Search Bar.
- [x] Fallback GPS belum aktif / sinyal lemah aman tanpa layar kosong.
- [x] `npx tsc --noEmit`, `npm run lint`, `npx eslint src --no-cache`, dan ratchet `0` lolos.

---

## Catatan & Revisi User (Silakan Edit / Tambahkan Detail di Sini)
- *(Seluruh 5 keputusan Phase 2 sudah dikunci melalui `/grill-me`, termasuk tanpa sapaan & tanpa teks info ringkas di dalam `DraggableSheet`.)*
