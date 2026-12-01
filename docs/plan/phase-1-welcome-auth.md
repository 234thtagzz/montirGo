# Phase 1 — Welcome Screen & Auth Flow Native Mobile

> **Tujuan Phase:** Mengubah pengalaman pertama saat pengguna membuka MontirGo menjadi ramah, meyakinkan, dan terasa **100% native mobile app** (tanpa kotak kartu form web) — mengikuti referensi `MontirGo-welcome-or-login-screen.png` dan prinsip `mobile-app-ui-design` (*thumb zone*, *progressive disclosure*, *8pt grid*, *Peak-End Rule*).

---

## Keputusan Terkunci (Hasil Diskusi & `/grill-me`)

1. **Ilustrasi Welcome (`assets/images/welcome-hero.png` — Opsi 2A Flat Design Minimalism):** Ilustrasi vektor geometris *flat design minimalism* ala Grab/Wise (montir geometris ramah + skuter servis putih-navy + kunci pas + pin lokasi Sky Blue di atas lengkungan rute putus-putus, tanpa outline hitam anime, tanpa gradient, PNG transparan bersih).
2. **Komposisi Layar Welcome (Opsi 1B — Solid Color Split + Curved Bottom Sheet, 100% Tanpa Gradient):** Bagian atas kanvas **solid** (`#E0F2FE` Light / `#0F1F38` Dark) berisi `BrandLogo`, tagline, halo solid lembut, dan ilustrasi flat transparan; dipisah batas lengkung bersih (`borderRadius: 32`) menuju panel bawah solid (`#FFFFFF` Light / `#0B1120` Dark) berisi 2 tombol pill di *thumb zone*.
3. **Loading Screen Baru (`AppLoadingScreen` — Opsi 3A Brand-Solid Sky Blue Continuity):** Latar solid Sky Blue `#0284C7` (identik dengan `expo-splash-screen` di `app.json` untuk transisi tanpa kedip), bebas gradient & orbit sci-fi, ikon kunci pas putih meluncur lembut dari kiri + wordmark `MontirGo` (dengan padding aman agar tidak terpotong di Android) + 3 titik wave lembut.
3. **Gaya Form Native Mobile:** **Full-Bleed Flat + Soft-Filled Inputs** — menghapus total pola kartu `Surface` mengambang di atas kanvas abu-abu. Input tinggi `54px` dengan latar lembut (`bgSurfaceSubtle`), border halus `>= 3:1` yang menyala Sky Blue (`borderFocus`) saat aktif, perpindahan fokus otomatis via tombol `Next` keyboard, dan CTA pill menempel di `StickyFooter` sadar keyboard.
4. **Alur Pendaftaran Bertahap:** `Welcome` (`Daftar Akun`) / `Login` (`Daftar sekarang`) → **`Choose Role`** (2 kartu visual besar memakai `CustomIcon` `tier-mobil` & `tier-motor` + tombol pill `Lanjutkan ->`) → **`Register` 2 Langkah**:
   - **Step 1 (Akun):** Nama Lengkap, Email, Kata Sandi (dengan indikator real-time minimal 6 karakter).
   - **Step 2 (Identitas):** Nomor WhatsApp (opsional) + Nomor KTP 16 digit (dengan counter `0/16` `tabular-nums` & catatan privasi ringkas).
5. **Pengalaman Pasca-Daftar (*Peak-End Moment*):**
   - Jika Supabase langsung mengembalikan sesi aktif (`!needsConfirmation && user`): tampilkan toast sukses lalu **langsung masuk ke Beranda** (`/(client)/(tabs)` atau `/(mechanic)/(tabs)`) tanpa memaksa login ulang.
   - Jika verifikasi email aktif (`needsConfirmation`): tampilkan layar bersih **"Cek Email Kamu"** dengan alamat email tujuan dan tombol pill **`Lanjut ke Masuk`**.
6. **Gerbang Utama & Redirect Logout:** Seluruh jalur belum login (`src/app/index.tsx`, layout guard `(client)` & `(mechanic)`, serta aksi Keluar/Logout) mengarah ke **`/(auth)/welcome`**.
7. **Layar Pendukung Auth Diseragamkan:** `IdentityRequiredScreen`, `AdminOnlyScreen`, dan `SessionRetryScreen` dirapikan sekalian di Phase 1 ke gaya full-bleed native mobile + `BrandLogo` + tombol pill.

### Keputusan Non-Scope / Ditunda (Terdokumentasi)
- **Tombol "Lanjut dengan Google":** Sengaja **tidak ditampilkan** di Phase 1 hingga Google OAuth Supabase dikonfigurasi penuh (dilarang membuat tombol OAuth palsu).
- **Fitur "Lupa kata sandi?":** Sengaja **ditunda / tidak ditambahkan** di Phase 1. Akan ditambahkan pada iterasi terpisah ketika alur email reset password & deep-link recovery Supabase (`montirgo://...`) sudah disiapkan secara end-to-end.

---

## Rincian Layar & Komponen Phase 1

### 1. Aset Hero Welcome (`assets/images/welcome-hero.png`)
- Generate ilustrasi montir ramah bergaya 2D *clean-line* modern sesuai `MontirGo-welcome-or-login-screen.png` (seragam biru MontirGo + topi berlogo kunci pas, mengacungkan jempol, bengkel + mobil kap terbuka, siluet kota biru langit pucat di latar belakang, tanpa teks/logo/tombol UI).
- Dipasang dengan `expo-image` (`contentFit="cover"`) + `LinearGradient` fade lembut di tepi atas & bawah menuju `bgSurface` (Light) / `bgCanvas` (Dark).

### 2. Layar Welcome (`src/app/(auth)/welcome.tsx`)
- **Top:** `BrandLogo` (`variant="full"`, `layout="vertical"`, `size="lg"`) + tagline *"Cari montir terpercaya, kapan saja, di mana saja."*
- **Middle:** Ilustrasi `welcome-hero.png` *edge-to-edge* fleksibel terhadap tinggi layar (aman di HP kecil 360dp maupun layar tinggi 20:9).
- **Bottom (*Thumb Zone*):**
  - Pill penuh Sky Blue solid: **`Masuk`** (`shape="pill"`, `size="cta"`, `trailingIcon="arrow-forward"`) → `/(auth)/login`.
  - Pill penuh Sky Blue outlined: **`Daftar Akun`** (`shape="pill"`, `size="cta"`, border Sky Blue + teks `textBrand`) → `/(auth)/choose-role`.

### 3. Kerangka Auth & Input Native Mobile
- **`TextField` (`src/components/ui/text-field.tsx`):** Tambah prop `variant?: 'outlined' | 'filled'` (default tetap `'outlined'` agar layar lain tidak berubah tiba-tiba; `'filled'` memakai tinggi `54px`, radius `14px`, latar `bgSurfaceSubtle`, border halus `>= 3:1` yang berubah ke `borderFocus` saat fokus) + dukung `ref` penerusan fokus (`Next` → field berikutnya).
- **`AuthScreen` (`src/features/auth/components/auth-screen.tsx`):** Dirombak total dari layout kartu web menjadi **full-bleed flat mobile screen** (`bgSurface` Light / `bgCanvas` Dark), bar navigasi atas ringan (`Back` bulat `48x48` + slot `topRight` opsional untuk progress/role pill), judul besar (`h1`), `ScrollView` lega, dan slot `footer` menempel di `StickyFooter` dalam `KeyboardAvoidingView`.

### 4. Layar Login (`src/app/(auth)/login.tsx`)
- Tombol kembali ke `/(auth)/welcome`.
- Judul besar **"Selamat datang kembali"** + subjudul 1 baris.
- 2 input `filled`: **Email** (`returnKeyType="next"` → fokus otomatis ke Kata sandi) & **Kata sandi** (toggle mata, `returnKeyType="done"` → submit).
- `StickyFooter`: tombol pill **`Masuk`** (`trailingIcon="arrow-forward"`) + tautan *"Belum punya akun? **Daftar sekarang**"* → `/(auth)/choose-role`.

### 5. Layar Pilih Peran (`src/app/(auth)/choose-role.tsx`)
- Judul besar **"Gabung sebagai apa?"** + subjudul singkat.
- 2 kartu pilihan besar & taktil memakai `CustomIcon`:
  - **Pelanggan** (`tier-mobil`, `size={52}`): *"Panggil montir darurat ke lokasimu kapan saja."* + 2 poin manfaat + radio aktif.
  - **Mitra Montir** (`tier-motor`, `size={52}`): *"Terima order sekitar & kelola penghasilan bengkel."* + 2 poin manfaat + radio aktif.
- State aktif: latar `brandSurfaceSubtle`, border `borderFocus`, radio Sky Blue.
- `StickyFooter`: tombol pill **`Lanjutkan`** (`trailingIcon="arrow-forward"`) → `/(auth)/register?role=...`.

### 6. Layar Register 2 Langkah (`src/app/(auth)/register.tsx`)
- Progress bar tipis Sky Blue di atas (`50%` → `100%`) + label `"Langkah 1 dari 2"` / `"Langkah 2 dari 2"` + pill peran aktif (`Pelanggan` / `Mitra Montir`) yang bisa diketuk untuk ganti peran cepat.
- **Step 1 — Buat Akun:**
  - `Nama lengkap` → `Email` → `Kata sandi` (auto-focus `Next` berantai + indikator real-time `"Minimal 6 karakter"`).
  - `StickyFooter`: pill **`Lanjutkan`** (`trailingIcon="arrow-forward"`).
- **Step 2 — Kontak & Verifikasi KTP:**
  - Tombol kembali ke Step 1 tanpa menghapus isian.
  - `Nomor WhatsApp (opsional)` → `Nomor Identitas (KTP)` (16 digit angka + counter `0/16` `tabular-nums` + catatan keamanan halus).
  - `StickyFooter`: pill **`Buat Akun`** (`trailingIcon="checkmark"`) + tautan *"Sudah punya akun? Masuk"*.
- **State Pasca-Daftar:**
  - Sesi aktif → toast sukses + `router.replace('/(client)/(tabs)' | '/(mechanic)/(tabs)')`.
  - Butuh verifikasi email → tampilan penuh **"Cek Email Kamu"** + pill **`Lanjut ke Masuk`**.

### 7. Layar Pendukung Auth & Routing Terpadu
- **`IdentityRequiredScreen` (`src/features/auth/components/identity-required.tsx`):** Full-bleed flat + input KTP `filled` ber-counter `0/16` + catatan permanen + `StickyFooter` pill **`Simpan & Lanjutkan`** + tombol keluar halus (`ConfirmSheet`).
- **`AdminOnlyScreen` (`src/app/(auth)/admin-only.tsx`):** Layar tenang dengan `BrandLogo`, badge ikon, penjelasan singkat, dan `StickyFooter` pill **`Keluar`**.
- **`SessionRetryScreen` (`src/features/auth/components/session-retry.tsx`):** Layar tenang dengan `BrandLogo`, ikon offline, dan tombol pill **`Coba Lagi`**.
- **Routing Redirects:** Selaraskan seluruh redirect belum-login / logout ke `/(auth)/welcome` (`index.tsx`, `(client)/_layout.tsx`, `(mechanic)/_layout.tsx`, `profile.tsx`, `use-mechanic-profile.ts`, `admin-only.tsx`, `identity-required.tsx`, `screen-header.tsx`, `use-new-request.ts`) dan regenerasi `.expo/types/router.d.ts`.

---

## Kriteria Selesai Phase 1
- [x] Aset `assets/images/welcome-hero.jpg` di-generate seragam (~117 KB), diverifikasi visual untuk Light & Dark Mode.
- [x] Layar Welcome tampil seamless full-bleed mendekati `MontirGo-welcome-or-login-screen.png` di Light & Dark Mode tanpa tombol OAuth palsu.
- [x] Login, Choose Role, dan Register 2 Langkah memakai layout full-bleed native mobile + input `filled` + `StickyFooter` sadar keyboard, tanpa tombol "Lupa kata sandi?" (keputusan terdokumentasi).
- [x] Pasca-daftar dengan sesi aktif langsung masuk ke Beranda sesuai role; state `needsConfirmation` menampilkan layar "Cek Email Kamu".
- [x] `IdentityRequiredScreen`, `AdminOnlyScreen`, `SessionRetryScreen`, dan seluruh redirect logout/unauthenticated menuju `/(auth)/welcome` terselaraskan.
- [x] `npx tsc --noEmit`, `npm run lint`, `npx eslint src --no-cache`, dan ratchet `0` lolos.

---

## Catatan & Revisi User (Silakan Edit / Tambahkan Detail di Sini)
- *(Semua 5 keputusan inti sudah dikunci melalui `/grill-me`. Tambahkan catatan tambahan di sini jika masih ada detail copywriting atau animasi khusus yang diinginkan.)*
