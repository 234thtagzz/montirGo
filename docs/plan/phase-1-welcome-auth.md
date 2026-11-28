# Phase 1 — Welcome Screen & Auth Flow Native Mobile

> **Tujuan Phase:** Mengubah pengalaman pertama saat pengguna membuka MontirGo menjadi ramah, meyakinkan, dan terasa 100% seperti aplikasi mobile modern—mengikuti referensi `MontirGo-welcome-or-login-screen.png` dan `login-page-grab.webp`.

---

## 1. Layar Welcome Baru (`src/app/(auth)/welcome.tsx` atau indeks `(auth)`)
Mengadaptasi langsung `MontirGo-welcome-or-login-screen.png`:
- **Bagian Atas (Hero Brand):**
  - Logo baru `BrandLogo` (ikon kunci pas melaju + wordmark `MontirGo`).
  - Tagline bersih: *"Cari montir terpercaya, kapan saja, di mana saja."*
- **Bagian Tengah (Ilustrasi Maskot):**
  - Ilustrasi maskot montir ramah di depan bengkel (disiapkan sebagai aset gambar lokal beresolusi bersih di `assets/images/welcome-hero.png` yang menyatu halus dengan kanvas Light Mode & disesuaikan elegan untuk Dark Mode).
- **Bagian Bawah (*Thumb Zone* — Sticky Bottom Actions):**
  - Tombol pill penuh Sky Blue solid: **`Masuk`** (dengan ikon panah `->` di kanan).
  - Tombol pill penuh outlined Sky Blue: **`Daftar Akun`**.
  - **Tanpa tombol palsu Google** (akan ditambahkan nanti jika Google OAuth Supabase sudah dikonfigurasi).

## 2. Layar Login (`src/app/(auth)/login.tsx`)
Menghilangkan rasa "form web di tengah halaman":
- Header ringan dengan tombol kembali ke Welcome + judul besar (*large title*): **"Selamat datang kembali"**.
- Input email & kata sandi yang lega (tinggi 52–56px, radius modern, border halus fokus Sky Blue, ikon show/hide password).
- Validasi inline halus di bawah input (tanpa `Alert.alert`).
- Tombol **`Masuk`** berbentuk pill penuh yang menempel di area ibu jari (*keyboard-aware sticky footer*).
- Tautan ringkas di bawah: *"Belum punya akun? Daftar sekarang"*.

## 3. Layar Register (`src/app/(auth)/register.tsx`) & Choose Role (`choose-role.tsx`)
- **Choose Role:** Pilihan peran **Pelanggan (Butuh Montir)** vs **Mitra Montir** berbentuk 2 kartu pilihan besar yang visual (ikon jelas, 1 kalimat manfaat, border Sky Blue saat terpilih) + tombol pill lanjut di bawah.
- **Register:** Form dibuat terasa ringan dengan pengelompokan rapi (tidak terasa seperti form administrasi web), indikator progres singkat bila bertahap, dan sticky CTA **`Buat Akun`** di bawah.
- **`admin-only.tsx`:** Diselaraskan dengan palet Sky Blue & tipografi baru.

## 4. Routing & Transisi
- Pastikan pengguna yang belum login di `src/app/index.tsx` diarahkan mulus ke layar **Welcome** (bukan langsung ke form login kosong), sedangkan pengguna yang sudah login tetap langsung masuk ke Beranda sesuai role (`CLIENT` / `MONTIR`).

---

## Kriteria Selesai Phase 1
- [ ] Layar Welcome tampil sangat dekat dengan `MontirGo-welcome-or-login-screen.png` di Light & Dark Mode.
- [ ] Tidak ada tombol OAuth palsu; alur Login, Register, dan Choose Role berfungsi penuh terhadap Supabase lokal.
- [ ] Keyboard tidak menutupi tombol submit (*keyboard-aware thumb zone*).
- [ ] `tsc`, `lint`, zero-hardcode ratchet lolos + uji visual di HP fisik.

---

## Catatan & Revisi User (Silakan Edit / Tambahkan Detail di Sini)
- *(Misal: apakah ingin ilustrasi maskot dipotong/diambil langsung dari `MontirGo-welcome-or-login-screen.png` atau di-generate ulang dengan latar transparan yang lebih bersih untuk Light & Dark Mode?)*
