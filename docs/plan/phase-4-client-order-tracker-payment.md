# Phase 4 — Unified Live Map Tracker (`requested`–`on_the_way`) + Full-Screen Digital Approval, Payment & Receipt (`arrived`–`paid`)

> **Status:** `Selesai ✅`
> **Tujuan Phase:** Menyatukan seluruh perjalanan order client (`requested` → `paid`) ke dalam satu alur **Live Journey ala Grab (`mapp-tracker.webp`, `Grab-Food-Tracking-.webp`, `grab-android-delivery-tracking.webp`)**: fase pencarian hingga perjalanan montir tampil di atas peta + `DraggableSheet`, lalu bertransisi otomatis ke **layar penuh bersih tanpa peta** saat montir tiba (`arrived`), pembayaran (`payment`), dan struk selesai (`paid`), lengkap dengan **Live Order Notification (Tahap A)**.

---

## 1. Keputusan Desain Terkunci (Hasil Diskusi & `/grill-me`)

### 1. Penyatuan Route Order & Tracking
- **`src/app/(client)/orders/[id].tsx`** menjadi satu-satunya layar utama untuk seluruh **8 status resmi** `service_requests.status`:
  - **Mode A (Peta + `DraggableSheet`):** `requested`, `mechanic_assigned`, `mechanic_accepted`, `on_the_way`.
  - **Mode B (Full-Screen Bersih Tanpa Peta):** `arrived`, `payment`, `paid`, `cancelled`.
- Begitu status berubah dari `on_the_way` ke `arrived`, layar langsung beralih dari Mode A ke Mode B secara reaktif di layar yang sama tanpa perlu navigasi ulang.
- **`src/app/(client)/tracking/[id].tsx`** diubah menjadi redirect ringan ke `/(client)/orders/[id]` agar notifikasi, bookmark, atau link lama tetap bekerja mulus.

### 2. Live Journey Stepper 4 Tahap (Adaptasi `Grab-Food-Tracking-.webp` & `grab-android-delivery-tracking.webp`)
- Header status bergaya live journey yang menyambungkan Mode A dan Mode B:
  - **Kiri:** Status / ETA tegas (mis. **`Tiba ±5 mnt`** atau **`Mencari montir...`**) + subjudul kontektual (mis. *"Andi sedang menuju lokasimu"*).
  - **Kanan:** Ilustrasi **Soft 2.5D** dari `CustomIcon` (`tier-motor`, `tier-mobil`, `tier-derek`, `montir`) dalam lingkaran tonal Sky Blue (`brandSurfaceSubtle`).
  - **Horizontal 4-Step Progress Bar Sky Blue** yang memetakan 8 status resmi backend tanpa mengubah kontrak apa pun:
    1. **Cari Montir** (`requested` · `mechanic_assigned`)
    2. **Menuju Lokasi** (`mechanic_accepted` · `on_the_way`, ikon mengikuti tier armada `motor`/`mobil`/`derek`)
    3. **Perbaikan** (`arrived`: `draft` · `pending_approval` · `approved`)
    4. **Bayar & Selesai** (`payment` · `paid`)
- Tampil penuh di atas `DraggableSheet` Mode A dan tampil ringkas di header Mode B sehingga perpindahan dari peta ke layar approval/pembayaran terasa seperti **satu perjalanan utuh**.

### 3. Mode A — Peta Full-Screen + `DraggableSheet` (`requested` → `on_the_way`)
1. **Tahap `requested` (Mencari Montir):**
   - **Peta:** Lokasi kendaraan client dengan **animasi gelombang radar Sky Blue** (*pulsing rings*).
   - **Floating Controls:** Tombol bulat `Kembali` (kiri atas) + pil `Bantuan / CS` (kanan atas).
   - **Sheet:** `LiveJourneyHeader` + 4-step bar + ringkasan singkat layanan (`Motor · Ban Bocor · Biaya panggil Rp25.000`) + opsi sekunder **`Batalkan Pesanan`** (`ConfirmSheet`).
2. **Tahap `mechanic_assigned` (Konfirmasi Montir — Langsung di Dalam Sheet Utama):**
   - Ditampilkan **langsung di dalam `DraggableSheet` utama di atas peta** (tanpa modal `AssignmentConfirmationSheet` yang menumpuk):
     - Countdown pill batas waktu (`5:00`) di kanan atas header.
     - Avatar + nama montir + badge `Terverifikasi` + rating & jumlah job selesai.
     - **Badge Kendaraan & Plat Nomor Gelap Kontras Tinggi** (ala `mapp-tracker.webp`, mis. **`B 9876 MGO`** · `Honda Vario 160 Hitam`).
     - Keahlian, pengalaman, & nama bengkel (rapi dengan `HairlineDivider`, bukan tumpukan kotak).
     - Sticky actions di footer sheet: Pill Sky Blue **`Konfirmasi Montir`** + tombol sekunder **`Cari Montir Lain`**.
3. **Tahap `mechanic_accepted` & `on_the_way` (Live Tracking ala `mapp-tracker.webp`):**
   - **Peta:** `TripMap` Leaflet 1.9.4 lokal dengan custom marker client (`marker-client-pin.png`) + marker montir (`marker-mechanic-motor.png` / `marker-mechanic-car.png` berotasi sesuai arah) + garis rute Sky Blue + floating `Kembali`, `Bantuan / CS`, & tombol `Re-center`.
   - **Draggable Bottom Sheet (`peek` / `expanded`):**
     - `LiveJourneyHeader` (ETA besar + subjudul status + ilustrasi 2.5D kanan + 4-step bar).
     - `HairlineDivider`.
     - **Baris Identitas Montir:** Avatar + Nama + Rating `5.0 ★` + nama kendaraan di kiri, **Badge Plat Nomor Gelap Kontras Tinggi** di kanan.
     - **2 Tombol Split Aksi Cepat:** **`Telepon`** | **`WhatsApp`** (1 tap langsung hubungi).
     - **Bagian `expanded` (saat ditarik naik):** Detail kendaraan client, ringkasan keluhan + hasil indikasi AI, alamat/patokan, serta akses `Bantuan / CS`.

### 4. Mode B — Full-Screen Bersih Tanpa Peta (`arrived` → `payment` → `paid` / `cancelled`)
Begitu status masuk ke `arrived`, layar beralih ke tampilan penuh yang tenang & fokus (`ScreenHeader` + `LiveJourneyStepper` 4 tahap ringkas):
1. **Tahap `arrived` — Digital Approval Estimasi:**
   - **`draft`:** Tampilan menenangkan (_"Montir sedang memeriksa kendaraanmu"_) + badge biaya panggil pasti + catatan revisi sebelumnya (bila pernah minta revisi).
   - **`pending_approval`:**
     - Header countdown estimasi + judul tegas: _"Setujui estimasi sebelum dikerjakan"_.
     - Rincian item bergaya **struk modern** (`HairlineDivider`, baris terkunci `Biaya Panggil` berikon gembok, total besar dengan `tabularNums`).
     - Galeri thumbnail **foto bukti kerusakan (`quote-photos`)** — ketuk untuk zoom layar penuh.
     - Baris 2 aksi sekunder berdampingan di bawah rincian/foto (sebelum footer): **`Minta Revisi`** (buka `BottomSheet` input alasan) & **`Tolak · Biaya Panggil Saja`** (`ConfirmSheet`).
     - **`StickyFooter` (Thumb Zone):** Tombol utama pill Sky Blue 56px **`Setujui Estimasi`**.
   - **`approved` / `callout_only`:** Indikator status & rincian terkunci sesuai keputusan client.
2. **Tahap `payment` — Pembayaran Bersih:**
   - Rincian tagihan bergaya struk (jika `callout_only`, tampilkan banner jelas _"Tagihan dikunci ke biaya panggil saja"_).
   - Pemilihan metode lewat **2 baris `ListRow` + `CustomIcon` Soft 2.5D** (ala Grab/Gojek):
     - `pay-qris.png` · **QRIS / E-Wallet (Xendit)**
     - `pay-cash.png` · **Tunai ke Montir**
   - **`StickyFooter`:** 1 CTA dinamis: **`Bayar RpXX.XXX`** (memanggil `xendit-create-payment` / sinkronisasi) atau **`Konfirmasi Bayar Tunai`** (`ConfirmSheet`); bila client sudah memilih Tunai (`payment_method === 'cash'`), tampilkan kartu status menunggu konfirmasi montir + tombol cek status & opsi beralih ke QRIS.
3. **Tahap `paid` / `cancelled` — Struk & Rating (*Peak-End Moment*):**
   - Header sukses hangat (ikon centang animasi lembut + total dibayar + metode + waktu) & struk `HairlineDivider` (atau ringkasan pembatalan yang rapi untuk `cancelled`).
   - **Kartu Rating & Ulasan Montir (`paid`):**
     - Bintang 1–5 besar interaktif.
     - **4 Quick-Tag Pujian Opsional dengan Custom Icon Soft 2.5D buatan sendiri** (`Cepat`, `Ramah`, `Harga Jelas`, `Rapi`):
       - Tap quick-tag otomatis menambahkan/menghapus frasa pujian rapi ke kolom komentar ulasan (tetap bebas diedit manual dan **tidak mengubah skema DB**).
       - Label **`Biaya panggil saja`** ditampilkan jelas bila `callout_only`.
   - Tombol **`Ajukan Keluhan`** tersedia rapi di bagian bawah (termasuk untuk `callout_only`).

### 5. Notifikasi Live Tracker — Tahap A (Kompatibel Expo Go & Development Build)
Berdasarkan kajian [android-notifications.md](../design/references/android-notifications.md) dan kapasitas `expo-notifications` SDK 58:
1. **Pemisahan 3 Android Notification Channels (Anti Android 15 Notification Cooldown):**
   - **`orders-urgent` (`HIGH` / Urgent + suara kustom `montirgo_alert` + *heads-up*):** khusus **3 momen yang butuh keputusan segera**:
     1. `mechanic_assigned` (*Montir mengajukan diri — konfirmasi 5 menit*)
     2. `pending_approval` (*Estimasi biaya siap disetujui*)
     3. `payment` (*Tagihan siap dibayar*)
   - **`order-live-progress` (`DEFAULT` / silent, tanpa suara & tanpa getar):** khusus **1 ongoing live notification** per pesanan (`identifier: order-live-${requestId}`, `sticky: true`, `autoDismiss: false`, `threadIdentifier: order-${requestId}`, `color: '#0284C7'`) yang **diperbarui di tempat** setiap status atau ETA berubah (tidak menumpuk spam & aman dari peredaman Android 15 Cooldown), lalu **otomatis dihapus (`dismissNotificationAsync`)** saat status mencapai `paid` atau `cancelled`.
   - **`requests` (`HIGH` + suara kustom):** tetap dipertahankan khusus untuk aplikasi sisi Montir saat ada request masuk.
2. **Notification Action Buttons (`setNotificationCategoryAsync`):**
   - Tombol aksi cepat langsung di *notification drawer* (`Konfirmasi Montir`, `Lacak di Peta`, `Tinjau Estimasi`), semuanya diarahkan ke `/(client)/orders/[id]`.

### 6. Catatan Arsitektur Upgrade Notifikasi Tahap B (Khusus Development Build / EAS Build)
> [!NOTE]
> **Rencana Lanjutan Pasca-Expo Go (Tahap B — Native Progress Notification ala Alfagift `contoh-live-tracker-notification.webp`):**
> `expo-notifications` bawaan pada Expo Go (SDK 58) **belum mendukung** Android 16 `Notification.ProgressStyle` (*Live Update notifications*) maupun custom Android `RemoteViews` (untuk menggambar track progress + ikon kendaraan bergerak langsung di dalam banner notifikasi seperti referensi Alfagift).
> Karena di Phase 4 logika notifikasi sudah dipisahkan ke abstraksi **`src/features/notifications/live-order-notification.ts`**, saat project nanti beralih ke **Development Build (`npx expo run:android` / `eas build --profile development`)**, layer render Android-nya bisa langsung di-upgrade memakai **Custom Expo Native Module (Kotlin `Notification.ProgressStyle` / `RemoteViews`)** tanpa mengubah alur Phase 4 maupun state realtime order.

---

## 2. Rencana Aset Baru & File Teknis

### A. 4 Custom Icon Soft 2.5D Quick-Tag Review (`assets/icons/reviews/`)
Dibuat menggunakan `image-generator` dengan gaya, pencahayaan, dan rasio seragam dengan 15 aset ikon Soft 2.5D MontirGo sebelumnya (transparent PNG 256×256, tanpa outline hitam kasar), lalu didaftarkan ke `CUSTOM_ICON_SOURCES` di `src/components/ui/custom-icon.tsx`:
- `assets/icons/reviews/tag-cepat.png` (`tag-cepat` — stopwatch/kilat respons cepat Sky Blue)
- `assets/icons/reviews/tag-ramah.png` (`tag-ramah` — gelembung sapaan / jempol hangat Sky Blue)
- `assets/icons/reviews/tag-harga-jelas.png` (`tag-harga-jelas` — struk/tag harga transparan dengan centang Sky Blue)
- `assets/icons/reviews/tag-rapi.png` (`tag-rapi` — kunci pas & kilau hasil kerja bersih Sky Blue)

### B. Komponen & Modul Aplikasi
| File | Aksi | Tanggung Jawab |
| :--- | :--- | :--- |
| `src/components/ui/custom-icon.tsx` | **Update** | Tambah `ReviewTagIconName` (`tag-cepat`, `tag-ramah`, `tag-harga-jelas`, `tag-rapi`). |
| `src/features/notifications/local.ts` & `src/features/notifications/live-order-notification.ts` | **Update & Baru** | Channel `orders-urgent` vs `order-live-progress` (silent), action categories, `syncLiveOrderNotification()`, dan auto-dismiss saat selesai. |
| `src/features/notifications/client-alerts.tsx` | **Update** | Arahkan notifikasi urgent vs live progress melalui `live-order-notification.ts` dan tangani tombol aksi notifikasi ke `/(client)/orders/[id]`. |
| `src/features/client/orders/live-journey-stepper.tsx` | **Buat Baru** | Komponen `LiveJourneyStepper` (varian `sheet` untuk Mode A & varian `compact` untuk Mode B) + ilustrasi Soft 2.5D kanan + 4 milestone progress bar. |
| `src/features/client/orders/order-map-tracker.tsx` | **Buat Baru** | Mode A full-screen map (`requested` radar gelombang Sky Blue, `mechanic_assigned` pin lokasi, `mechanic_accepted`/`on_the_way` memakai `TripMap` + floating `Kembali`, `Bantuan / CS`, `Re-center`) + `DraggableSheet` terpadu (termasuk konfirmasi montir 5 menit, badge plat nomor kontras tinggi, tombol split `Telepon` / `WhatsApp`, & detail expanded). |
| `src/features/client/orders/quote-approval-card.tsx` | **Update** | Redesign bersih Mode B `arrived`: tampilan `draft`, struk modern `HairlineDivider` + gembok biaya panggil, galeri foto `quote-photos` zoomable, baris sekunder `Minta Revisi` & `Tolak · Biaya Panggil Saja` (CTA utama **`Setujui Estimasi`** pindah ke `StickyFooter`). |
| `src/features/client/orders/invoice-and-payment-section.tsx` | **Update** | Redesign bersih Mode B `payment`: struk tagihan, 2 `ListRow` metode (`pay-qris` vs `pay-cash`), status tunggu tunai, terhubung ke `StickyFooter` CTA dinamis. |
| `src/features/client/orders/order-review-section.tsx` | **Update** | Header sukses hangat + rating bintang + 4 Quick-Tag Pujian (`CustomIcon` 2.5D) + label `Biaya panggil saja`. |
| `src/features/client/orders/use-client-order.ts` | **Update** | Sinkronkan status & ETA ke `syncLiveOrderNotification()`, pertahankan pemilihan metode pembayaran `qris` vs `cash` sebelum CTA, dan expose aksi & state yang dibutuhkan Mode A / Mode B. |
| `src/app/(client)/orders/[id].tsx` & `src/app/(client)/tracking/[id].tsx` | **Rebuild & Redirect** | `orders/[id].tsx` orkestrasi Mode A ↔ Mode B + `StickyFooter` Mode B; `tracking/[id].tsx` redirect ringan ke `/(client)/orders/[id]`. |

---

## 3. Fitur Eksisting yang Wajib Tetap Utuh
- **8 status resmi** `service_requests.status` + `quote_status` + seluruh RPC backend & RLS tetap 100% utuh.
- **Konfirmasi penugasan montir 5 menit** (`accept_mechanic_assignment`, `reject_mechanic_assignment`, auto-expire).
- **Digital Approval:** revisi estimasi (`quote_revision_note`), `callout_only`, & `quote-photos` signed URL + retry.
- **Pembayaran:** Xendit QRIS/E-Wallet (`xendit-create-payment`, `xendit-sync-payment`) & pembayaran Tunai (`choose_cash_payment`).
- **Ulasan, Komplain, Analisis AI, & Pembatalan (`ConfirmSheet`):** tetap tersedia lengkap sesuai kontrak.
- **Guardrail UI & Kode:** `StyleSheet` + semantic tokens (`useAppTheme()`, `useThemedStyles()`), `Plus Jakarta Sans` per-weight, zero hardcoded `#HEX`/`rgba(...)`, zero `fontSize < 11`, zero `Alert.alert()`.

---

## 4. Kriteria Selesai Phase 4
- [x] `requested`–`on_the_way` menyatu mulus di atas peta dalam `orders/[id]` (termasuk konfirmasi 5 menit langsung di `DraggableSheet`, `LiveJourneyStepper` 4 tahap, badge plat nomor kontras tinggi, & split `Telepon`/`WhatsApp`).
- [x] `tracking/[id]` otomatis mengalihkan ke `orders/[id]`.
- [x] Begitu status berubah ke `arrived`, layar langsung beralih ke Mode B full-screen bersih untuk Digital Approval (`StickyFooter` **`Setujui Estimasi`**), Payment (`ListRow` `pay-qris` vs `pay-cash`), dan Receipt + Rating (4 Quick-Tag Pujian dengan Custom Icon 2.5D).
- [x] Live Order Notification Tahap A siap jalan di Expo Go & Dev Build: 1 ongoing silent update di channel `order-live-progress` (auto-dismiss saat selesai), 3 momen urgent di channel `orders-urgent`, dan action buttons Drawer.
- [x] Lolos `npx tsc --noEmit`, `npm run lint`, `npx eslint src --no-cache`, dan `node scripts/generate-design-ratchet.mjs` (`0 hardcoded values`, `0 Alert.alert calls`) — siap preview Light/Dark di HP Android.

---

## Catatan & Revisi User (Silakan Edit / Tambahkan Detail di Sini)
- *(Semua poin Phase 4 termasuk desain Live Journey 4 tahap, Quick-Tag Review berikon 2.5D custom, serta pemisahan Notifikasi Tahap A untuk Expo Go vs catatan upgrade Tahap B untuk Development Build telah dikunci melalui diskusi & `/grill-me` pada 2026-12-01.)*
