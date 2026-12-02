# Phase 5 — Pengalaman Montir ala GrabDriver / Uber Driver

> **Status:** `Selesai ✅`
> **Tujuan Phase:** Mengubah seluruh sisi montir dari dashboard bergaya admin web menjadi **aplikasi mitra lapangan ala GrabDriver / Uber Driver**: cepat dibaca satu lirikan, aman dioperasikan dengan satu ibu jari di *thumb zone*, dan peta-sentris.

---

## 1. Keputusan Desain Terkunci (Hasil `/grill-me`)

### 1. Beranda Montir Map-First (`src/app/(mechanic)/(tabs)/index.tsx`)
- **Lapisan Belakang (Peta Leaflet 1.9.4 Lokal — Light & Dark Mode):**
  - Menampilkan lokasi GPS montir saat ini di peta (`ClientHomeMap` / komponen peta beranda bersama) + lingkaran radius jangkauan Sky Blue saat status **`SIAGA`**.
- **Floating Top Bar (`FloatingMapControls`):**
  - **Kiri:** Tombol avatar montir + titik status verifikasi (tap → `/(mechanic)/(tabs)/profile`).
  - **Tengah:** **Pill Pendapatan Bersih Hari Ini** ala Uber Driver (mis. **`Rp49.500`** · sublabel `2 job hari ini`, tap langsung ke `/(mechanic)/earnings`).
  - **Kanan:** Tombol bulat **Notifikasi** (`48×48`, unread badge → `/(mechanic)/notifications`).
- **Floating Controls Kanan Bawah (di atas kontrol *thumb zone*):**
  - Tombol bulat **Re-center GPS** + pil **`Tanya AI`** (`CustomIcon name="ai-assistant"` → `/(mechanic)/ai-assistant`).
- **Kontrol Utama di *Thumb Zone* (Gaya Uber Driver):**
  - **Saat `OFFLINE`:** Tombol bulat besar **`SIAGA`** (`76px`, Sky Blue dengan cincin luar lembut) mengambang di tengah bawah peta + status bar ringkas *"Kamu sedang offline"* tepat di bawahnya.
  - **Saat `SIAGA` (Idle & tanpa order aktif):** Status bar bersih *"Kamu sedang SIAGA · Mencari request..."* dengan ikon kaca pembesar berorbit + tombol pill **`Offline`** di kanan + badge **`X request tersedia`** bila ada request yang dilewati (tap langsung buka tab `Request`).
  - **Saat Ada Request Masuk (`Floating Incoming Job Card` — Mode Hybrid):**
    - Muncul kartu mengambang tegas di atas peta saat `SIAGA` & tidak ada order aktif:
      - **Header Baris Atas:** Badge jenis/kendaraan + **Jarak (`± 1,8 km`)** + badge tingkat risiko AI (bila tersedia) + **badge kecil `Lihat semua (N)`** di kanan atas untuk langsung membuka tab `Request` bila montir ingin memilih sendiri dari daftar lengkap.
      - **Badan:** Keluhan utama (maks. 2 baris) + kendaraan client + area alamat (`address_area`).
      - **Aksi:** Tombol pill Sky Blue 56px **`Ajukan Diri`** + tombol sekunder **`Lewati`** (menggeser ke request berikutnya; bila semua dilewati kembali ke status bar *"Mencari request..."* + badge `N request tersedia`) + tautan kecil **`Detail`** (`/(mechanic)/request/[id]`).
  - **Saat Ada Order Aktif:** Kartu status order aktif menempel menonjol di bawah (`mechanic_assigned` countdown 5:00 → `active-order/[id]`, `mechanic_accepted`/`on_the_way` → `trip/[id]`, `arrived`/`payment` → `active-order/[id]`) sehingga 1 ketukan langsung kembali ke pekerjaan berjalan.

### 2. Tab `Request` (`src/app/(mechanic)/(tabs)/requests.tsx`) & Detail Request (`request/[id].tsx`)
- **`requests.tsx`:** Daftar lengkap seluruh request terbuka (`FlatList`) dengan hirarki visual bersih: **Keluhan → Kendaraan, Jarak/Area & Risiko AI → Tombol pill 56px `Ajukan Diri`**. Tetap mempertahankan banner pengunci single-order bila masih ada order aktif dan langganan realtime `notifications`.
- **`request/[id].tsx`:** Tampilan detail request sebelum diterima yang dirapikan menggunakan semantic tokens, foto kendaraan privat, analisis AI ringkas, & `StickyFooter` **`Ajukan Diri`** (termasuk guard single-order).

### 3. Dua Layar Fokus: Perjalanan (`trip/[id]`) & Order Aktif (`active-order/[id]`)
Tetap dipertahankan sebagai **2 layar fokus terpisah**, dengan **transisi otomatis ke `active-order/[id]`** begitu gestur **`Geser: Sampai di Lokasi`** selesai:
- **A. `trip/[id]` (`mechanic_accepted` & `on_the_way`):**
  - Full-screen `TripMap` + floating `Kembali` + tombol cepat buka **Google Maps** eksternal.
  - `TripSheet` dirapikan selaras Phase 4: ETA/jarak tegas + perkiraan jam tiba, info client & kendaraan, tombol split **`Telepon`** | **`WhatsApp`**, dan **`SwipeAction`** (`Geser: Mulai Perjalanan` → `Geser: Sampai di Lokasi`).
  - Tetap mempertahankan `activateKeepAwakeAsync` & `useTripTracking` (foreground tracking + snapshot route).
- **B. `active-order/[id]` (`mechanic_assigned`, `arrived`, `payment`, `paid`, `cancelled`):**
  - **`mechanic_assigned`:** Kartu tunggu fokus dengan countdown 5 menit + info client & keluhan + opsi batal aman.
  - **`arrived` (Form Estimasi & Foto Bukti):**
    - Full-screen bersih tanpa peta; header progres ringkas + baris **`Biaya Panggil` terkunci** (ikon gembok), **quick-pick chips** 1-ketukan untuk tambah jasa/suku cadang, uploader foto bukti kerusakan (`<= 300 KB`), kalkulasi real-time (`Total`, `Fee 10%`, `Estimasi diterima montir` dengan `tabularNums`), serta `StickyFooter` CTA (`Kirim Estimasi ke Client` saat `draft`, `Finalisasi & Kirim Tagihan` saat `approved`).
    - Saat `pending_approval`: countdown jelas + tombol **`Tarik & Edit Estimasi`**.
    - Saat `approved`: banner status disetujui + form **`Ajukan Biaya Tambahan`** (mid-repair add-on) + CTA finalisasi tagihan.
  - **`payment` & `paid`:**
    - Saat tunai: **`SwipeAction` #3 (`Geser: Terima Tunai Rp...`)** menonjol di bawah.
    - Saat `callout_only`: banner jelas *"Biaya panggil saja"* dan tombol `Revisi Tagihan` tetap tersembunyi.

### 4. Keuangan Mitra (`earnings.tsx`, `withdraw.tsx`, `payout-accounts.tsx`) — Refinement Bersih
- **`earnings.tsx`:**
  - Hero angka **`Saldo Tersedia`** besar (`tabularNums`) + 3 indikator jelas (**`Saldo Tersedia`**, **`Menunggu Settlement`**, **`Tunggakan Komisi`** untuk order tunai).
  - Tombol pill **`Tarik Saldo`** & **`Rekening Bank`** yang bersih.
  - Ringkasan periode (`Hari ini` / `Minggu` / `Bulan`) & daftar riwayat penarikan menggunakan pola daftar datar **`ListRow` + `HairlineDivider`**.
- **`withdraw.tsx` & `payout-accounts.tsx`:** Refinement bersih menggunakan `TextField variant="filled"`, `ListRow` + `HairlineDivider`, serta `StickyFooter` CTA.

---

## 2. Rencana File & Perubahan Teknis

| File | Aksi | Tanggung Jawab Utama |
| :--- | :--- | :--- |
| `src/features/mechanic/components/mechanic-incoming-card.tsx` | **Buat Baru** | Kartu mengambang *Hybrid Incoming Job Card* (badge kategori/kendaraan, jarak, risiko AI, badge `Lihat semua (N)` → tab `Request`, keluhan, tombol pill `Ajukan Diri`, `Lewati`, `Detail`). |
| `src/app/(mechanic)/(tabs)/index.tsx` | **Rebuild** | Beranda Montir Map-First (peta + radar SIAGA + Floating Top Bar avatar/pendapatan hari ini/notifikasi + tombol bulat `SIAGA` ala Uber Driver + Floating Incoming Job Card + banner order aktif + shortcut `Tanya AI` & Re-center). |
| `src/app/(mechanic)/(tabs)/requests.tsx` & `src/app/(mechanic)/request/[id].tsx` | **Update** | Kartu list request lebih bersih & `request/[id]` memakai `StickyFooter` dan hirarki mobile-native. |
| `src/features/mechanic/components/trip/trip-sheet.tsx` & `src/app/(mechanic)/trip/[id].tsx` | **Update** | Penyegaran visual `TripSheet` (ETA tegas, split `Telepon` \| `WhatsApp`, `SwipeAction` #1 & #2) + sinkronisasi transisi ke `active-order/[id]` saat tiba. |
| `src/features/mechanic/active-order/order-hero-and-stage.tsx`, `quote-and-billing-section.tsx`, `src/app/(mechanic)/active-order/[id].tsx` | **Update** | Penyegaran UI full-screen `arrived`/`payment`/`paid`, `HairlineDivider` rincian biaya, `SwipeAction` #3 tunai, & `StickyFooter` CTA saat relevan. |
| `src/app/(mechanic)/earnings.tsx`, `withdraw.tsx`, `payout-accounts.tsx` | **Update** | Hero saldo `tabularNums`, 3 indikator keuangan, tombol pill, serta `ListRow` + `HairlineDivider`. |

---

## 3. Fitur Eksisting yang Wajib Tetap Utuh
- **8 status resmi** `service_requests.status` + `quote_status` + pengunci single-order montir (`getMyActiveOrderId`).
- **3 `SwipeAction`** (`Mulai Perjalanan`, `Sampai di Lokasi`, `Terima Tunai`) tanpa konflik gesture dengan scroll/sheet.
- **Estimasi digital montir:** `callout_fee` terkunci, quick-picks, foto bukti kerusakan `<= 300 KB` (`quote-photos`), kalkulasi fee platform, mid-repair add-on, tarik estimasi, `callout_only`, dan `reopen_invoice`.
- **Keuangan Xendit & Komisi Tunai:** `available_balance`, pending settlement, `commission_debt`, penarikan, & rekening bank.
- **Guardrail UI & Kode:** `StyleSheet` + semantic tokens (`useAppTheme()`, `useThemedStyles()`), `Plus Jakarta Sans` per-weight, zero hardcoded `#HEX`/`rgba(...)`, zero `fontSize < 11`, zero `Alert.alert()`.

---

## 4. Kriteria Selesai Phase 5
- [x] Beranda Montir berbasis peta + pill pendapatan hari ini di atas + tombol bulat `SIAGA` dominan + Hybrid `Floating Incoming Job Card` (ada `Ajukan Diri`, `Lewati`, & badge `Lihat semua (N)` ke tab `Request`).
- [x] Seluruh 3 `SwipeAction` (`Mulai Perjalanan`, `Sampai di Lokasi`, `Konfirmasi Terima Tunai`) tetap utuh & selaras tanpa konflik gesture.
- [x] Alur estimasi, foto kerusakan, `callout_only`, dan halaman Keuangan (`earnings`, `withdraw`, `payout-accounts`) dirapikan untuk Light & Dark Mode.
- [x] Lolos `npx tsc --noEmit`, `npm run lint`, `npx eslint src --no-cache`, dan `node scripts/generate-design-ratchet.mjs` (`0 hardcoded values`, `0 Alert.alert calls`).

---

## Catatan & Revisi User (Silakan Edit / Tambahkan Detail di Sini)
- *(Semua poin utama Phase 5 sudah dikunci melalui `/grill-me` pada 2026-12-01: tombol bulat `SIAGA` ala Uber Driver, pill pendapatan bersih hari ini, Hybrid Incoming Job Card dengan tombol `Lewati` + badge `Lihat semua (N)`, 2 layar fokus `trip/[id]` & `active-order/[id]`, dan refinement bersih halaman Keuangan.)*
