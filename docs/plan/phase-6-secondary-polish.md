# Phase 6 — Secondary Screens, Chat AI & Final Polish (Light + Dark Mode)

> **Tujuan Phase:** Menyelaraskan seluruh layar sekunder agar tidak ada satu pun layar yang masih terasa seperti "halaman web", sehingga keseluruhan aplikasi MontirGo terasa kohesif dari awal sampai akhir dengan bahasa visual **Calm Utility & High-Trust (Sky Blue)** ala **Grab & Uber** (ditambah pola modern dari **ChatGPT Mobile** untuk AI Asisten dan **My Garage** otomotif).

---

## Keputusan Terkunci (Hasil Diskusi & `/grill-me`)

| Area | Keputusan Terkunci | Alasan & Referensi |
| :--- | :--- | :--- |
| **Riwayat & "Panggil Lagi"** | Di `my-requests.tsx`, hapus kotak 3-counter `Total \| Aktif \| Selesai` dan pakai segmented filter pill. Kartu order `paid` punya aksi **"Panggil Lagi"** yang pre-fill **kendaraan & armada yang sama** di `request/new` tanpa menyalin deskripsi keluhan lama. | Pola Grab *Reorder* mengurangi friksi, sambil mencegah user tidak sengaja mengirim keluhan lama. |
| **Garasi & Kendaraan Utama** | Simpan pilihan **Kendaraan Utama** di `AsyncStorage` per user (tanpa ubah skema DB). Kendaraan utama dipin paling atas dengan badge `"Utama"` dan otomatis terpilih di `request/new` (fallback: auto-pilih bila kendaraan cuma 1). | Mempercepat alur 3-Tap tanpa menambah migrasi database yang tidak perlu. |
| **Profil Client** | Header identitas ringkas + mini stat inline (`N Pesanan · N Kendaraan`), hapus kartu promo duplikat, ringkas blok *Informasi Pribadi* jadi 1 baris **"Data Diri & Identitas"** yang membuka `BottomSheet`, tambah shortcut `Keluhan Transaksi`, serta letakkan **pengaturan tema (`Sistem \| Terang \| Gelap`) ringkas di bagian bawah** tepat di atas tombol `Keluar`. | Pola Uber/Grab Account List: layar utama muat ringkas & fokus pada fungsi utama akun, sementara pengaturan tema tetap mudah dijangkau di bawah. |
| **Profil Montir** | Ubah form panjang ~600 baris menjadi **Grouped Native Settings List** (`ListRow` + `HairlineDivider`). Tiap kategori (`Identitas`, `Kendaraan`, `Bengkel & Foto`, `Keahlian & Sertifikasi`, `Ulasan`) membuka **`BottomSheet` terfokus**. Tambah grup shortcut `Keuangan & Bantuan`, dan letakkan **`TAMPILAN` (`ThemeSwitcher` ringkas)** di bagian bawah tepat di atas tombol `Keluar`. | Menghilangkan kesan halaman web panjang, keyboard nyaman saat mengedit 1 bagian, dan tema tidak menyita bagian atas. |
| **AI Asisten** | **1 percakapan terpadu** (`mode: 'general'` di UI & Edge Function): tanpa tab `Diagnosa \| Harga Sparepart`, tanpa baris chip kendaraan, dan tanpa tombol `Panggil Montir →`. Konteks Garasi dikirim diam-diam di background (hanya dipakai jika user tidak menyebut kendaraan lain). Header ringkas (`←`, avatar `ai-assistant`, **`MontirGo AI`**, tombol chat baru), empty state bersih dengan 4 chip saran campuran, **avatar AI rata atas sejajar sudut bubble** + jam pesan `HH:mm`, animasi 3-titik, inline retry card, serta **omni input mengambang** berjarak aman dari navigasi Android. | Terinspirasi clean mobile chat ala WhatsApp / ChatGPT: cepat langsung tanya apa saja tanpa friksi pilih mode/kendaraan. |
| **Notifikasi** | Hapus auto-mark-all saat layar dibuka. Gunakan **penandaan manual**: tombol header **"Tandai dibaca"** (tandai semua) + otomatis menandai 1 item dibaca **saat diketuk** (`markNotificationRead`). Visual item unread: titik Sky Blue + tint surface halus + judul tebal. | Menjaga visual item baru tetap terlihat sampai pengguna benar-benar membacanya. |
| **Komplain / Keluhan** | Tambah **Picker Pesanan Terakhir (`BottomSheet`)** saat `transactionLocked` false agar user tidak perlu salin-tempel UUID manual (dengan fallback input ID opsional), `TextField variant="filled"`, dan submit di `StickyFooter`. | Mengadaptasi Help Center Grab/Uber yang *context-first*. |

---

## 1. Daftar Riwayat & Aktivitas (`my-requests.tsx`, `(mechanic)/(tabs)/activity.tsx`, `(mechanic)/active-orders.tsx`)
- **Client `my-requests.tsx`:**
  - Hapus box 3-counter (`Total | Aktif | Selesai`) bergaya dashboard web; ganti dengan **`Segmented` pill filter** bersih (`Semua | Aktif | Selesai | Batal`, angka aktif sebagai indikator ringkas).
  - Item daftar bergaya *clean mobile list* dengan **`HairlineDivider`**:
    - Kiri: Ikon **Soft 2.5D** sesuai tipe/tier (`tier-motor` / `tier-mobil` / `tier-derek`).
    - Tengah: Judul keluhan + nama kendaraan + jam (`tabular-nums`).
    - Kanan: Harga (`tabular-nums`) + badge status ringkas.
  - Pada order selesai (`paid`), tambahkan tombol ringkas **"Panggil Lagi"** yang membuka `/(client)/request/new` dengan parameter **kendaraan & tier armada yang sama** (tanpa menyalin deskripsi keluhan sebelumnya).
  - Empty state ramah dengan panduan dan 1 tombol CTA langsung (`Butuh Montir`).
- **Montir `(mechanic)/(tabs)/activity.tsx`:**
  - Ganti banner ringkasan `"X catatan terbaru"` dengan **pill filter ringkas** (`Semua | Order & Bayar | Status`) dan baris timeline bersih dengan `HairlineDivider`.
  - Pertahankan fitur *tap-to-expand* rincian invoice untuk `invoice_sent` dan tambahkan navigasi ke order terkait bila tersedia.
- **Montir `(mechanic)/active-orders.tsx`:**
  - Rapikan banner atas menjadi counter strip ringkas yang selaras dengan `OrderCard` hasil Phase 5.

## 2. Garasi Kendaraan (`my-vehicles.tsx`, `vehicles/new.tsx`)
- **Kendaraan Utama (`src/features/vehicles/primary-storage.ts`):**
  - Simpan ID kendaraan utama di `AsyncStorage` per user (tanpa perubahan tabel database).
  - Kendaraan utama selalu berada di urutan teratas dengan badge **`Utama`** dan menjadi pilihan default otomatis di `use-new-request.ts` (sebelum fallback auto-pilih jika kendaraan hanya 1).
- **Daftar Garasi (`my-vehicles.tsx`):**
  - Hapus banner informasi atas dan tombol tong sampah merah mencolok di tiap kartu; pindahkan aksi **`+ Tambah`** ke slot kanan `ScreenHeader` (dan CTA di empty state).
  - Tiap kartu kendaraan tampil visual & bersih: foto kendaraan atau ikon **Soft 2.5D** (`tier-motor` / `tier-mobil`), badge **`Utama`**, **License Plate Badge berkontras tinggi** (`tabular-nums`), serta aksi terstruktur (`Jadikan Utama` / `Ubah` / `Hapus` via `ConfirmSheet`).
- **Form Kendaraan (`vehicles/new.tsx`):**
  - Pilihan tipe **Motor / Mobil / Lainnya** memakai **Visual Type Cards** dengan ikon Soft 2.5D (`tier-motor` / `tier-mobil`).
  - Preview kartu kendaraan + plat nomor live di bagian atas, seluruh input memakai `TextField variant="filled"`, dan CTA `Simpan Kendaraan` di **`StickyFooter`** (`shape="pill"`).

## 3. Profil & Pengaturan (`(client)/(tabs)/profile.tsx`, `(mechanic)/(tabs)/profile.tsx`)
- **Profil Client (`(client)/(tabs)/profile.tsx`):**
  - Header identitas ringkas: Avatar + Nama + Email + pill stat inline (`N Pesanan · N Kendaraan`), sehingga blok *Ringkasan Aktivitas* lama dilebur.
  - Hapus kartu promosi duplikat `"Butuh bantuan montir?"`.
  - Susun dalam **Grouped Native Settings List** (`Surface` + `ListRow` + `HairlineDivider`):
    1. **Akun:** 1 baris menu **`Data Diri & Identitas`** (menampilkan preview nomor WA/email) yang membuka **`BottomSheet`** detail lengkap (`Nama lengkap`, `Email`, `Nomor WhatsApp`, `Nomor Identitas KTP`, `Bergabung sejak`).
    2. **Aktivitas & Bantuan:** `Pesanan Saya`, `Garasi Saya`, `Notifikasi`, `Keluhan Transaksi` (`/(client)/complaints`), `Daftar Layanan & Bantuan`, serta baris `Email Dukungan` (`support@montirgo.id`).
    3. **Tampilan (di bagian bawah):** Label `TAMPILAN` + `ThemeSwitcher` ringkas (`Sistem | Terang | Gelap`) tanpa deskripsi panjang, tepat di atas tombol `Keluar dari akun`.
  - Tombol `Keluar dari akun` bersih di bagian bawah dengan `ConfirmSheet`.
- **Profil Montir (`(mechanic)/(tabs)/profile.tsx`):**
  - Hero ringkas: Avatar (tap kamera ganti foto) + Nama + Badge Verifikasi + 3 metrik `tabular-nums` (`Rating`, `Ulasan`, `Job selesai`) + badge ringkas plat kendaraan operasional (jika terisi), diikuti `OnlineCard`.
  - Ganti form panjang terbuka menjadi **Grouped Native Settings List** (`ListRow` + `HairlineDivider`) yang membuka **`BottomSheet` terfokus** saat ditekan (tanpa route baru):
    1. `Identitas & Kontak` (Nama lengkap, WA, KTP read-only, Tentang saya, Pengalaman)
    2. `Kendaraan Operasional` (Label kendaraan & Nomor polisi)
    3. `Bengkel & Foto` (Nama bengkel, Alamat, Galeri Foto maks 4)
    4. `Keahlian & Sertifikasi` (Spesialisasi kendaraan, Keahlian, daftar Sertifikasi)
    5. `Ulasan Pelanggan (N)` (`BottomSheet` daftar ulasan dari client)
  - Tambah grup menu **`Keuangan & Bantuan`**: `Pendapatan & Saldo` (`earnings.tsx`), `Rekening Pencairan` (`payout-accounts.tsx`), `Keluhan Transaksi` (`complaints.tsx`), dan `Notifikasi` (`notifications.tsx`).
  - Bagian **`TAMPILAN`** (`ThemeSwitcher` ringkas `Sistem | Terang | Gelap`) diletakkan di bagian bawah tepat di atas tombol `Keluar dari akun`.

## 4. AI Asisten (`assistant-chat.tsx` — Client & Montir)
- Diakses dari shortcut/tombol mengambang di Beranda (Client `Tanya AI` & Montir `AI Asisten`).
- **Percakapan Terpadu (`mode: 'general'`):**
  - Tanpa tab pemisah `Diagnosa | Harga Sparepart` dan tanpa baris chip pemilih kendaraan: pengguna langsung mengetik keluhan maupun pertanyaan harga sparepart dalam 1 chat tunggal.
  - Prompt terpadu di `supabase/functions/ai-assistant/index.ts` otomatis menyesuaikan jawaban (diagnosa kerusakan vs kisaran harga part + jasa), serta memakai info Garasi (dikirim diam-diam di background oleh `(client)/ai-assistant.tsx`) hanya bila pengguna tidak menyebut kendaraan lain (tetap kompatibel dengan constraint DB `ai_chat_messages`).
- **Tampilan Chat Clean ala Mobile Messenger:**
  - Header ringkas: tombol kembali, avatar `ai-assistant`, **`MontirGo AI`**, subtitle 1 baris, dan tombol ikon chat baru (`create-outline`) di kanan saat sudah ada percakapan.
  - Empty state lapang: ikon `ai-assistant` bulat, sapaan 1 kalimat, 4 chip saran singkat campuran (diagnosa + harga), dan 1 baris disclaimer halus.
  - **Avatar AI rata atas** (`alignItems: 'flex-start'`) sejajar dengan sudut atas bubble (`borderTopLeftRadius: 4` untuk AI, `borderTopRightRadius: 4` untuk pengguna), lengkap dengan jam pesan `HH:mm` di pojok bawah bubble.
  - Animasi mengetik 3-titik (`Reanimated`) sejajar avatar AI + **Inline Retry Card** dengan tombol `Coba Lagi` saat request gagal.
  - **Omni input bar mengambang** (tanpa garis border atas kaku, `TextInput` kapsul + tombol kirim bulat Sky Blue) dengan padding bawah aman di atas navigasi 3-tombol Android (`Math.max(insets.bottom + 14, 22)`).

## 5. Notifikasi (`(client)/notifications.tsx`, `(mechanic)/notifications.tsx`, `src/features/notifications/service.ts`)
- Tambah helper `markNotificationRead(notificationId: string)` di [service.ts](file:///d:/projects/montirGo/src/features/notifications/service.ts) (update 1 baris berdasar `id` & `user_id`).
- Seragamkan desain inbox Client & Montir lewat pola yang konsisten:
  - **Penandaan dibaca manual:** Tidak auto-mark-all saat layar dibuka. Tambahkan tombol header **`Tandai dibaca`** (bila ada item unread) dan tandai 1 notifikasi sebagai dibaca **saat item diketuk** (sebelum deep-link ke order terkait, atau sekadar menandai dibaca bila tanpa target order).
  - Filter pill ringan (`Semua | Belum dibaca | Pesanan`) + pengelompokan waktu (*Hari ini*, *Kemarin*, tanggal) + `HairlineDivider`.
  - Item belum dibaca ditandai **titik Sky Blue**, tint background halus, dan judul lebih tegas; item *tap-to-deep-link* menampilkan chevron `>`.

## 6. Komplain / Keluhan Transaksi (`complaints-screen.tsx`, `complaint-form.tsx`, `complaint-card.tsx`)
- **Context-First Order Picker:** Saat `transactionLocked` false (dibuka dari Profil bukan dari detail order), tampilkan tombol/field pemilih transaksi yang membuka **`BottomSheet` daftar pesanan terakhir** user (`listMyRequests` untuk Client / `listMyOrders(false)` untuk Montir) agar bisa dipilih dalam 1 ketukan tanpa menyalin UUID manual (tetap sediakan opsi sekunder `"Masukkan ID manual"` bila perlu).
- Gunakan `TextField variant="filled"`, chip kategori keluhan rapi, preview grid foto lampiran maks 3, dan letakkan tombol utama `Kirim Keluhan` di **`StickyFooter`** (`shape="pill"`).
- Rapikan `ComplaintCard` di tab Riwayat sebagai kartu pelacak tiket dengan status badge jelas dan kotak balasan admin yang nyaman dibaca.

## 7. Final Polish & Verifikasi Menyeluruh
- Audit visual **semua layar utama & sekunder** di HP fisik Android + Emulator pada **Light Mode** & **Dark Mode**.
- Pastikan seluruh gerbang otomatis hijau 100%:
  - `npx tsc --noEmit`
  - `npm run lint` & `npx eslint src --no-cache`
  - `node scripts/generate-design-ratchet.mjs` (`0 hardcoded values`, `0 Alert.alert`)
  - `npm run supabase:check`, `npm run supabase:test:functions`, `npm run test:backend`
  - `npx expo export --platform web`

---

## Kriteria Selesai Phase 6
- [x] Seluruh layar sekunder (`Pesanan`, `Aktivitas`, `Order Aktif`, `Garasi`, `Form Kendaraan`, `Profil Client & Montir`, `AI Asisten`, `Notifikasi`, `Komplain`) kohesif dengan gaya Grab/Uber & palet Sky Blue (zero web-form feel).
- [ ] Uji E2E lengkap (Client di HP fisik + Montir di Emulator/HP, Light + Dark Mode) lulus tanpa error logcat.
- [x] Seluruh gerbang verifikasi otomatis lolos 100%.

---

## Catatan & Revisi User (Silakan Edit / Tambahkan Detail di Sini)
- *(Siap dieksekusi setelah konfirmasi user)*
