# Panduan Integrasi PHP + MySQL & Hosting (Laragon/XAMPP + cPanel + Vercel)

## 1. Setup Lokal (Laragon / XAMPP)
1. Buka **Laragon** (atau XAMPP), klik **Start All** (pastikan Apache & MySQL aktif).
2. Buka **phpMyAdmin** (`http://localhost/phpmyadmin`), pilih tab **Import**, lalu pilih file `php-backend/schema.sql` dan klik **Go**.
   - Ini akan membuat database `kelassync_db` beserta seluruh tabelnya dalam kondisi kosong.
3. Salin seluruh isi folder `php-backend/` ke folder web server lokal:
   - **Laragon**: `D:\laragon\www\kelassync-api\`
   - **XAMPP**: `C:\xampp\htdocs\kelassync-api\`
4. Tes koneksi di browser:
   `http://localhost/kelassync-api/api.php?action=health`
   Jika berhasil, akan tampil: `{"ok":true,"database":"kelassync_db","membersCount":0}`.
5. Buat file `.env.local` di root proyek Next.js ini dengan isi:
   ```env
   PHP_API_URL="http://localhost/kelassync-api/api.php"
   PHP_API_KEY="kelassync-07tplp017-local-secret-key"
   SESSION_SECRET="rahasia-sesi-lokal-minimal-16-karakter"
   ```
6. Restart `npm run dev` dan buka `http://localhost:3000`. Karena tabel `members` masih kosong, halaman **Aktivasi Pengurus** akan muncul otomatis untuk membuat akun Ketua Kelas pertama ke MySQL.

---

## 2. Hosting PHP + MySQL di cPanel / Shared Hosting
1. Masuk ke **cPanel** -> **MySQL Databases**:
   - Buat database baru (misal: `user_kelassync`).
   - Buat user database baru & catat password-nya.
   - Tambahkan user tersebut ke database dengan **ALL PRIVILEGES**.
2. Buka **phpMyAdmin** di cPanel, pilih database `user_kelassync`, lalu **Import** `php-backend/schema.sql` (hapus baris `CREATE DATABASE` dan `USE` jika cPanel tidak mengizinkannya).
3. Buka **File Manager** cPanel -> masuk ke folder `public_html/kelassync-api/` (atau subdomain `api.domainkamu.com`):
   - Upload `api.php` dan `config.php`.
   - Edit `config.php`: isi `db_host` (`localhost`), `db_name`, `db_user`, `db_pass`, dan `api_key` (buat kunci acak yang panjang).
4. Tes di browser: `https://domainkamu.com/kelassync-api/api.php?action=health`.

---

## 3. Hosting Next.js di Vercel
1. Push proyek Next.js ini ke GitHub (file `php-backend/config.php` dan `.env.local` otomatis diabaikan oleh `.gitignore`).
2. Buka [Vercel](https://vercel.com), klik **Add New Project**, pilih repository GitHub Anda.
3. Di bagian **Environment Variables**, tambahkan:
   - `PHP_API_URL` = `https://domainkamu.com/kelassync-api/api.php`
   - `PHP_API_KEY` = (isi kunci acak yang sama persis dengan `config.php` di cPanel)
   - `SESSION_SECRET` = (string acak minimal 32 karakter)
4. Klik **Deploy**. Setelah selesai, buka URL Vercel Anda dan buat akun Ketua Kelas pertama!
