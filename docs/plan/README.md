# MontirGo Mobile-Native UI/UX Redesign Plan (Grab / Uber Inspired)

Dokumen ini adalah rencana induk (**editable per-phase**) untuk mentransformasi tampilan MontirGo dari gaya *web-like card stack* menjadi **native mobile on-demand app** ala **Grab** (hangat, akrab, daftar armada & shortcut jelas) dengan alur spasial **Map-First ala Uber** (peta full-screen + bottom sheet di *thumb zone*).

> **Cara Menggunakan & Mengubah Plan Ini:**
> Setiap phase memiliki file sendiri di folder `docs/plan/`. Sebelum mengeksekusi suatu phase, kamu bisa langsung menambahkan catatan layout, sketsa alur, teks copywriting, atau mengganti detail di bagian **`Catatan & Revisi User`** pada file phase terkait.

---

## Keputusan Desain Terkunci (Hasil Diskusi & `/grill-me`)

1. **Gaya Visual Dominan:** Ala **Grab** (ramah, modern, ikon layanan & pemilihan armada jelas) dikombinasikan dengan **Map-First** ala **Uber**.
2. **Warna Brand & Primary:**
   - **Primary CTA & Aksen Utama:** **Sky Blue** merujuk pada `docs/design/references/MontirGo-logo.png` (tetap memenuhi kontras **WCAG AA >= 4.5:1** di Light Mode & Dark Mode).
   - **Aksen Darurat:** Oranye / Amber dipakai **khusus untuk badge/indikator darurat**, tidak mendominasi tombol utama.
3. **Logo Baru:** Memperbarui logo MontirGo mengikuti `MontirGo-logo.png` (ikon kunci pas melaju biru sky + tipografi `Montir` navy italic & `Go` sky blue) di **in-app UI, splash screen, dan app icon** (`assets/images/` + `app.json`).
4. **Sistem Custom Icon (Opsi A — Soft 2.5D Semi-3D ala Grab & Gojek Modern):**
   - **Custom Illustrated Icons (21 aset di `assets/icons/`):** Dibuat langsung menggunakan `image-generator` dengan gaya, sudut pandang, dan pencahayaan seragam (Soft 2.5D isometric, tanpa outline hitam kasar, palet Sky Blue + Dark Navy + Silver/Putih + aksen fungsional halus, transparent PNG): 6 ikon layanan cepat (`ban`, `aki`, `montir`, `derek`, `bensin`, `servis`), 3 ikon armada (`tier-motor`, `tier-mobil`, `tier-derek`), 3 marker peta (`marker-mechanic-motor`, `marker-mechanic-car`, `marker-client-pin`), 3 ikon fitur/bayar (`ai-assistant`, `pay-qris`, `pay-cash`), 4 ikon quick-tag ulasan (`tag-cepat`, `tag-ramah`, `tag-harga-jelas`, `tag-rapi`), dan 2 ikon status perjalanan (`journey-searching`, `journey-ready`), plus `montirgo-mark`, `splash-icon`, & `welcome-hero`.
   - **System/Utility Icons:** Tetap menggunakan vector `Ionicons` standar untuk navigasi, 4 tab bar, kontrol peta, aksi telepon/WA, form, dan pengaturan agar tetap tajam & otomatis beradaptasi di Light/Dark Mode.
5. **Auth & Welcome:** Menambah layar **Welcome** ala `MontirGo-welcome-or-login-screen.png` (logo, tagline, ilustrasi maskot, `Masuk ->`, `Daftar Akun`), **tanpa tombol palsu Google** sampai OAuth benar-benar disiapkan.
5. **Navigasi 4 Tab Ringkas:**
   - **Client (4 tab):** `Beranda` · `Pesanan` · `Garasi` · `Profil` (`Tanya AI` menjadi tombol shortcut mengambang / quick action dari Beranda).
   - **Montir (4 tab):** `Beranda` · `Request` · `Aktivitas` · `Profil` (`AI Asisten` menjadi shortcut cepat).
6. **Alur Beranda & Booking Client:**
   - **Beranda (`Phase 2`):** Peta full-screen (lokasi GPS + pin/montir sekitar) + Bottom Sheet berisi bar aksi *"Kendaraan bermasalah?"* & grid ikon masalah ala Grab + *floating active order bar*.
   - **Booking (`Phase 3`):** Layar Map Booking ala Grab (`grab-ride-selection.jpg`) — peta + geser pin langsung di atas + list pilihan armada (`Motor Rp25.000`, `Mobil Rp45.000`, `Derek Rp100.000`) + opsi tambahan lewat sheet sekunder + sticky CTA.
7. **Alur Order Aktif & Pembayaran Client (`Phase 4`):**
   - `requested` → `mechanic_assigned` → `mechanic_accepted` → `on_the_way`: **1 pengalaman Peta + Draggable Bottom Sheet** ala Grab (`mapp-tracker.webp`, radar pencarian, kartu montir + badge plat nomor kontras tinggi, Call/Chat, live ETA).
   - `arrived` → `payment` → `paid` / `cancelled`: **Otomatis pindah ke halaman full-screen bersih tanpa peta di belakangnya** untuk fokus penuh pada Digital Approval estimasi biaya, foto bukti kerusakan, pembayaran QRIS/Tunai, dan struk + ulasan.
8. **Pengalaman Montir (`Phase 5`):** Gaya **GrabDriver / Uber Driver** — Beranda Map-First + pill saldo/pendapatan ringkas di atas + tombol **SIAGA / OFFLINE** dominan di bawah + **Floating Incoming Job Card** langsung di atas peta Beranda saat ada order masuk (tab `Request` tetap tersedia untuk daftar lengkap).
9. **Guardrail Teknis yang Tetap Dipertahankan:**
   - Tetap menggunakan React Native `StyleSheet` + `useAppTheme()` / `useThemedStyles()` (zero hardcoded `#HEX`/`rgba`, zero `fontSize < 11`, zero `Alert.alert()`).
   - Tetap kompatibel **Expo Go + Development Build** (Leaflet 1.9.4 lokal, tanpa mengedit `android/`/`ios/` manual).
   - Tetap mempertahankan kontrak **8 status resmi** `service_requests.status` + `quote_status` (tanpa mengubah kontrak backend yang sudah lolos tes).

---

## Peta Referensi Visual (`docs/design/references/` — Lokal, Di-gitignore)

| File Referensi | Dipakai di Phase | Elemen Kunci yang Diadaptasi |
| :--- | :--- | :--- |
| `MontirGo-logo.png` | Phase 0, 1 | Ikon kunci pas melaju biru sky, wordmark `MontirGo`, tagline, dan palet Sky Blue. |
| `MontirGo-welcome-or-login-screen.png` | Phase 1 | Layout Welcome screen (hero logo, ilustrasi maskot bengkel, pill buttons di bawah). |
| `login-page-grab.webp` | Phase 1 | Hierarki tombol pill penuh di area ibu jari (*thumb zone*) & kebersihan auth flow. |
| `homepage-gojek.jpg` & `homescreen-uber.jpe` | Phase 0, 2, 6 | Tab bar 4 tab bersih, grid ikon layanan tanpa border berat, daftar dengan *hairline divider*. |
| `grab-selection.webp` & `grab-ride-selection.jpg` | Phase 3 | Peta atas + floating pill lokasi + sheet pilih layanan/armada (ikon kiri, harga tegas kanan, sticky CTA). |
| `mapp-tracker.webp` | Phase 4, 5 | Peta rute live + sheet driver: status & ETA, foto + rating + **badge plat hitam kontras**, split Call/Chat. |
| `Grab-Food-Tracking-.webp` & `grab-android-delivery-tracking.webp` | Phase 4 | Header Live Journey (ETA besar kiri + ilustrasi bulat kanan) & **Horizontal 4-Step Progress Bar** dari pencarian hingga selesai. |
| `contoh-live-tracker-notification.webp` & `android-notifications.md` | Phase 4 | Pemisahan channel notifikasi anti-cooldown Android 15, ongoing single-update + action buttons (Tahap A Expo Go), & catatan upgrade native `ProgressStyle` (Tahap B Dev Build). |

---

## Daftar Phase & Status Eksekusi

| Phase | Dokumen Detail | Target Utama | Status |
| :--- | :--- | :--- | :--- |
| **Phase 0** | [phase-0-foundation-brand.md](./phase-0-foundation-brand.md) | Sky Blue Tokens, Logo/Icon/Splash Baru, Primitif Native Mobile & Shell 4 Tab | `Selesai ✅` |
| **Phase 1** | [phase-1-welcome-auth.md](./phase-1-welcome-auth.md) | Layar Welcome + Maskot, Login, Choose Role & Register 2 Langkah | `Selesai ✅` |
| **Phase 2** | [phase-2-client-home-map.md](./phase-2-client-home-map.md) | Beranda Client Map-First + Grab Bottom Sheet + Services | `Selesai ✅` |
| **Phase 3** | [phase-3-client-booking-map.md](./phase-3-client-booking-map.md) | Map-First Booking Flow (`request/new`) ala Grab Selection | `Selesai ✅` |
| **Phase 4** | [phase-4-client-order-tracker-payment.md](./phase-4-client-order-tracker-payment.md) | Live Map Tracker (`requested`–`on_the_way`) + Full-Screen Approval, Payment & Receipt (`arrived`–`paid`) + Live Notification | `Selesai ✅` |
| **Phase 5** | [phase-5-mechanic-driver-experience.md](./phase-5-mechanic-driver-experience.md) | Pengalaman Montir ala GrabDriver / Uber Driver (Map Home, Incoming Card, Trip, Active Order, Earnings) | `Selesai ✅` |
| **Phase 6** | [phase-6-secondary-polish.md](./phase-6-secondary-polish.md) | Layar Sekunder (`Pesanan`, `Garasi`, `Profil`, `AI`, `Notifikasi`, `Komplain`) & Final Polish Light/Dark | `Selesai ✅` |

---

## Gate Verifikasi Standar Setiap Phase
Setiap selesai 1 phase, wajib lolos sebelum lanjut ke phase berikutnya:
1. `npx tsc --noEmit` — exit `0`
2. `npm run lint` & `npx eslint src --no-cache` — exit `0`
3. `node scripts/generate-design-ratchet.mjs` — `0 hardcoded values`, `0 Alert.alert calls`
4. Preview langsung di HP Android (Light Mode & Dark Mode) untuk cek rasa *mobile-native*, *thumb zone*, dan keterbacaan.
