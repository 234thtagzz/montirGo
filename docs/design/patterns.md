# Pola UX & Arsitektur Layar — Calm Utility & High-Trust

Dokumen ini menjadi panduan desain interaksi untuk seluruh alur Client dan Montir di **MontirGo** (diperbarui sesuai implementasi akhir Phase 0–6).

---

## 1. Beranda Map-First, Booking & Live Tracker (Client)

Pengendara yang mogok di pinggir jalan sering berada dalam kondisi panik, satu tangan, cahaya terik/malam hari, dan sinyal lemah:
1. **Beranda Map-First (`(client)/(tabs)/index.tsx`)**:
   - Peta Leaflet full-screen sebagai kanvas utama dengan kontrol mengambang di atas (`FloatingMapControls`: pill lokasi terkini + ikon notifikasi sejajar di kanan atas, serta tombol re-center GPS & pintasan **`Tanya AI`**).
   - **`DraggableSheet`** di bagian bawah:
     - Bilah status pesanan aktif ringkas di atas (dengan animasi ikon kaca pembesar mengorbit saat `requested`) bila ada order berjalan.
     - Bar aksi *"Kendaraan bermasalah?"* + **Triase Visual 3×2 (`ServiceGrid`)** menggunakan ikon Soft 2.5D (`Ban Bocor`, `Aki & Kelistrikan`, `Mogok / Mesin`, `Butuh Derek`, `Bensin Darurat`, `Servis Ringan`) dengan `garasi` diakses saat sheet ditarik penuh.
   - Pre-warm GPS (`getLastKnownPositionAsync`), daftar Garasi (dengan prioritas Kendaraan Utama), dan tarif biaya panggil dilakukan sejak Beranda dimuat.
2. **Alur Booking 2 Langkah Full-Screen (`request/new`)**:
   - **Langkah 1 — Pastikan Lokasi (`BookingStepLocation`)**: Peta interaktif penuh di atas (~55–65% layar) dengan pin tengah tetap (debounce reverse geocode 500ms) + panel bawah berisi alamat lengkap terbaca utuh (dengan toggle edit manual inline), input **`Patokan lokasi (opsional)`** yang terpisah dari hasil reverse-geocode, jalur darurat CS (WhatsApp & Telepon), serta `StickyFooter` **`Gunakan Lokasi Ini →`**.
   - **Langkah 2 — Detail Permintaan (`BookingStepDetails`)**: Layar full-screen scrollable berisi ringkasan lokasi (+ tombol `Ubah` ke Langkah 1), **Jenis Layanan** (6 tile kategori; dibiarkan kosong saat masuk dari tombol umum *"Kendaraan bermasalah? Panggil"*), **Kendaraan** (pilihan Garasi atau **form kendaraan ringkas inline** yang otomatis disimpan ke Garasi saat konfirmasi final), **Armada terkunci sesuai jenis kendaraan** (`Motor` → `Montir Motor | Derek`; `Mobil` → `Montir Mobil | Derek`; `Lainnya` → ketiga opsi), **Keluhan & Gejala wajib** (6 chip gejala umum + kolom keluhan bebas tanpa teks template otomatis), dan **Nomor WhatsApp aktif** terlihat langsung.
   - **Popup Konfirmasi Ringkasan (`BookingConfirmSheet`)**: Muncul 1x sebelum order dikirim, menampilkan lokasi & patokan, kendaraan & plat nomor, layanan & keluhan, nomor WA, dan **Biaya Panggil Pasti** dengan tombol `Ubah Lagi` dan `Ya, Panggil Montir`. Tombol Back fisik Android di Langkah 2 kembali ke Langkah 1.
3. **Pelacakan & Pembayaran Terpadu (`orders/[id]`)**:
   - **Mode A (`requested` → `mechanic_assigned` → `mechanic_accepted` → `on_the_way`)**: Pengalaman Peta + `DraggableSheet` dengan **`LiveJourneyStepper`** 4 langkah (`Cari → Menuju → Perbaikan → Selesai`, animasi *Traveling Sweep*, ikon status `journey-searching` / `journey-ready`), konfirmasi montir 5 menit, badge plat nomor berkontras tinggi, split Call/WhatsApp, serta sinkronisasi **Live Order Notification (Tahap A)** via 3 channel Android (anti-cooldown Android 15).
   - **Mode B (`arrived` → `payment` → `paid` / `cancelled`)**: Transisi otomatis ke halaman full-screen bersih untuk fokus pada Digital Approval, pembayaran QRIS/Tunai (`ListRow` `pay-qris` / `pay-cash`), struk, dan ulasan dengan quick-tag ikon Soft 2.5D.
4. **Kesiapan Sinyal Lemah & Offline**:
   - Draf form permintaan (v2) disimpan otomatis di `AsyncStorage` per user dengan TTL 2 jam.
   - Leaflet 1.9.4 dibundel lokal (tanpa CDN eksternal) serta fallback input alamat manual dan jalur bantuan langsung CS via WhatsApp / telepon `tel:`.

---

## 2. Alur Kerja Montir di Lapangan

Montir bekerja di ruang bising dengan tangan kotor/basah dan butuh aksi cepat saat menerima order, namun perlindungan ekstra pada aksi berisiko:
1. **Beranda GrabDriver / Uber Driver (`(mechanic)/(tabs)/index.tsx`)**:
   - Peta full-screen dengan kontrol mengambang: avatar + titik verifikasi, **Pill Pendapatan Bersih Hari Ini** (tappable ke `earnings.tsx`), bell notifikasi, serta tombol re-center & **`AI Asisten`**.
   - **Tombol bulat dominan `SIAGA`** ala Uber saat offline; strip status aktif + jumlah request tersedia saat online.
   - **Hybrid `MechanicIncomingCard`**: pratinjau langsung request terdekat di atas peta lengkap dengan badge jarak/AI, tautan `Lihat semua (N)` ke tab `Request`, dan tombol cepat `Ajukan Diri`.
   - Kartu ringkas order aktif (`Order Aktif`) bila sedang menangani order.
2. **Respon Cepat vs Pengaman Gestur**:
   - Pada feed request masuk (`requested`), gunakan tombol standar **56px** (`Ajukan Diri`) agar cepat ditekan — client tetap memegang konfirmasi 5 menit (`mechanic_assigned`).
   - Gunakan **`SwipeAction`** (`edgeInset >= 20px`) khusus pada 3 transisi pasca-terima yang berisiko tinggi:
     1. `Mulai Perjalanan` (`mechanic_accepted` -> `on_the_way`)
     2. `Sampai di Lokasi` (`on_the_way` -> `arrived`)
     3. `Konfirmasi Terima Tunai` (`payment` -> `paid` jalur cash)

---

## 3. Persetujuan Estimasi Digital di Dalam `arrived`

Tanpa mengubah kontrak **8 status resmi** (`service_requests.status`), proses persetujuan biaya pra-kerja dimodelkan melalui sub-status `quote_status` (`draft | pending_approval | approved | callout_only`) di dalam status `arrived`:
- Montir mengisi rincian menggunakan quick-pick chip (`Jasa` / `Suku Cadang`) + foto bukti kerusakan opsional (terkompresi <= 300 KB, maks 3 foto — upload terpisah agar tidak memblokir pengiriman estimasi di sinyal 1-bar).
- Baris `Biaya Panggil` (`callout_fee`) selalu terkunci otomatis dan ditambahkan di atas jasa/suku cadang dalam 1x pembayaran akhir.
- Client dapat menyetujui estimasi, meminta revisi via `BottomSheet`, atau memilih **Bayar Biaya Panggil Saja** (`callout_only`).

---

## 4. Hierarki Umpan Balik (Pengganti `Alert.alert`)

`Alert.alert()` dilarang di UI produksi. Gunakan hierarki berikut:
1. **Validasi Inline (`TextField`)**: untuk kesalahan input form (tampil pasca-blur atau submit).
2. **Banner Non-Blocking (`Toast` / `useToast`)**: untuk konfirmasi sukses ringan, info sinkronisasi, atau error jaringan sementara.
3. **Panel Bawah (`ConfirmSheet` / `BottomSheet`)**: untuk keputusan penting, konfirmasi finansial, pembatalan, atau penghapusan data.

---

## 5. Dark Mode & Peta Leaflet

- Peta Leaflet mendukung `window.TripMap.setTheme(tokens)` melalui `injectJavaScript` tanpa memuat ulang WebView:
  - Di Dark Mode, filter CSS diterapkan khusus pada `.leaflet-tile-pane` sehingga marker, rute polyline, dan label posisi tetap tajam dan kontras.
  - Opsional mendukung tile provider gelap via `EXPO_PUBLIC_MAP_TILE_URL_DARK` di environment produksi.

---

## 6. Pola Layar Sekunder (Phase 6)

- **Riwayat & Aktivitas**: Filter segmented tanpa box counter dashboard, grouped by day dalam `Surface` + `HairlineDivider`, serta aksi **`Panggil Lagi`** (pre-fill kendaraan & armada di `request/new` tanpa menyalin deskripsi keluhan lama).
- **Garasi & Kendaraan Utama**: Pilihan **Kendaraan Utama** disimpan di `AsyncStorage` per user (`src/features/vehicles/primary-storage.ts`), ditampilkan teratas dengan badge `Utama` + badge plat nomor berkontras tinggi, dan otomatis dipilih di `request/new`.
- **Profil Native Grouped List**: Ringkasan identitas + daftar menu terkelompok (`ListRow` + `HairlineDivider`) yang membuka **`BottomSheet` terfokus** untuk detail akun maupun edit profil montir, dengan pengaturan **Tema (`Sistem | Terang | Gelap`)** ditempatkan ringkas di bagian bawah tepat di atas tombol `Keluar dari akun`.
- **AI Asisten Terpadu (`MontirGo AI`)**: 1 alur percakapan tunggal (`mode: 'general'`) yang otomatis menjawab diagnosa gejala maupun taksiran harga part/jasa, menyertakan konteks Garasi secara diam-diam di background, avatar AI rata atas sejajar sudut bubble, jam pesan, inline retry, dan omni input mengambang dengan jarak aman dari navigasi Android.
- **Notifikasi & Komplain**: `NotificationInbox` bersama dengan penandaan dibaca manual (tombol `Tandai dibaca` & tap item via `markNotificationRead`), serta **Picker Pesanan Terakhir (`BottomSheet`)** di `ComplaintsScreen` agar pelapor tidak perlu menyalin UUID secara manual.
