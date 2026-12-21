# Pustaka Praktik Ners

Catatan nama obat dan alat beserta fungsinya, dicatat saat praktik. Semua orang yang punya link bisa membaca. Hanya akun kamu yang bisa menambah, mengubah, dan menghapus, termasuk dari HP.

Teknologi: Vite + JavaScript biasa, Supabase (database dan login), GitHub Pages (hosting).

## 1. Siapkan Supabase

1. Buat project baru di supabase.com.
2. Buka SQL Editor, tempel isi `supabase/schema.sql`, lalu jalankan. Ini membuat tabel `catatan` dan aturan keamanannya (RLS).
3. Buka Authentication, bagian Users, lalu Add user. Isi email dan kata sandi kamu, centang konfirmasi otomatis.
4. Masih di Authentication, matikan pendaftaran baru ("Allow new users to sign up"). Ini penting supaya orang lain tidak bisa membuat akun sendiri.
5. Buka Project Settings, bagian API. Salin Project URL dan anon key (atau publishable key).

## 2. Jalankan di laptop

```bash
cp .env.example .env   # isi dengan URL dan key dari langkah 1.5
npm install
npm run dev
```

Buka alamat yang muncul, tekan Masuk, lalu coba Tambah catatan.

## 3. Taruh di GitHub dan deploy

1. Buat repo baru di GitHub, lalu push project ini ke branch `main`.
2. Di repo, buka Settings, Pages, lalu pilih Source: GitHub Actions.
3. Buka Settings, Secrets and variables, Actions, lalu buat dua secret:
   `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`.
4. Push lagi (atau jalankan workflow manual di tab Actions). Setelah selesai, link web ada di Settings, Pages.

## 4. Tambah catatan dari HP

Buka link web di HP, tekan Masuk, lalu Tambah catatan. Data langsung tersimpan dan muncul di semua perangkat. Tips: di browser HP, pilih "Tambahkan ke Layar Utama" biar terasa seperti aplikasi.

## Keamanan

- Anon key memang terlihat di kode web. Yang menjaga data adalah RLS di `schema.sql`, jadi jangan dihapus.
- Jangan pernah menaruh `service_role` key di repo atau di kode web.
- Web ini publik. Jangan tulis data pasien atau data pribadi.
- Isi catatan dengan kata-katamu sendiri dan cek ulang ke sumber resmi.
