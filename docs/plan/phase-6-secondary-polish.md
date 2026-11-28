# Phase 6 — Secondary Screens, Chat AI & Final Polish (Light + Dark Mode)

> **Tujuan Phase:** Menyelaraskan seluruh layar sekunder agar tidak ada satu pun layar yang masih terasa seperti "halaman web", sehingga keseluruhan aplikasi MontirGo terasa kohesif dari awal sampai akhir.

---

## 1. Daftar Riwayat & Aktivitas (`my-requests.tsx`, `activity.tsx`, `active-orders.tsx`)
- Menggunakan **segmented pill filter** bersih (`Aktif` | `Selesai` | `Dibatalkan`) ala tab Grab/Uber Activity.
- Item daftar bergaya *clean mobile list* dengan *hairline divider*:
  - Ikon kategori berlatar Sky Blue / tint halus di kiri.
  - Judul keluhan + nama kendaraan + waktu di tengah.
  - Harga (`tabular-nums`) + status ringkas di kanan.
- Empty state ramah dengan panduan dan 1 tombol CTA langsung (mis. *"Belum ada pesanan — Panggil montir kapan saja"*).

## 2. Garasi Kendaraan (`my-vehicles.tsx`, `vehicles/new.tsx`)
- Kartu kendaraan lebih visual dan rapi (foto kendaraan / ilustrasi motor-mobil bersih, plat nomor bergaya badge, indikator `Utama`), plus tombol tambah kendaraan di *thumb zone* / header.
- Form `vehicles/new.tsx` diringkas agar nyaman diisi dengan satu tangan (pilihan tipe `Motor / Mobil` berbentuk visual cards, input bersih, sticky CTA `Simpan Kendaraan`).

## 3. Profil & Pengaturan (`(client)/(tabs)/profile.tsx`, `(mechanic)/(tabs)/profile.tsx`)
- Gaya **Grouped Native Settings List** (seperti halaman Akun Uber/Grab/iOS Settings):
  - Header profil ringkas (avatar + nama + badge verifikasi/peran).
  - Pengalih tema (`Ikuti Sistem / Terang / Gelap`) berbentuk segmented control Sky Blue yang rapi.
  - Baris informasi & menu (termasuk input opsional `vehicle_label` & `vehicle_plate` serta ulasan di Profil Montir) tersusun rapi tanpa border berlebihan.
  - Tombol `Keluar` bersih di bagian bawah.

## 4. AI Asisten (`ai-assistant.tsx` — Client & Montir)
- Diakses dari tombol mengambang/shortcut di Beranda (karena tab bar sudah 4 tab).
- Tampilan bergaya **modern mobile chat**:
  - Bubble pengguna Sky Blue, bubble AI permukaan bersih dengan chip saran pertanyaan cepat (*starter prompts* seperti *"Motor tiba-tiba mati saat hujan"*, *"Aki tekor atau dinamo?"*).
  - Input bar menempel mulus di atas keyboard dengan tombol kirim bulat Sky Blue.

## 5. Notifikasi & Komplain (`notifications.tsx`, `complaints.tsx`)
- `notifications.tsx`: Daftar notifikasi bersih dengan titik unread Sky Blue, pengelompokan waktu (*Hari ini*, *Sebelumnya*), dan *tap-to-deep-link*.
- `complaints.tsx`: Daftar laporan dan form pengajuan keluhan dengan pilihan kategori chip + sticky CTA.

## 6. Final Polish & Verifikasi Menyeluruh
- Audit visual **semua layar** di HP fisik Android pada **Light Mode** & **Dark Mode**.
- Pastikan seluruh gerbang otomatis hijau 100%:
  - `npx tsc --noEmit`
  - `npm run lint` & `npx eslint src --no-cache`
  - `node scripts/generate-design-ratchet.mjs` (`0 hardcoded values`, `0 Alert.alert`)
  - `npm run supabase:check`, `npm run supabase:test:functions`, `npm run test:backend`
  - `npx expo export --platform web`

---

## Kriteria Selesai Phase 6
- [ ] Seluruh layar sekunder kohesif dengan gaya Grab/Uber & palet Sky Blue (zero web-form feel).
- [ ] Uji E2E lengkap (Client + Montir, Light + Dark Mode) di HP fisik lulus tanpa error logcat.
- [ ] Seluruh gerbang verifikasi otomatis lolos 100%.

---

## Catatan & Revisi User (Silakan Edit / Tambahkan Detail di Sini)
- *(Tambahkan catatan penyesuaian layar sekunder atau fitur ekstra yang ingin dipoles di phase penutup ini)*
