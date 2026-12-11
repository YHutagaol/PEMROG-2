# JalurKelas

**JalurKelas** adalah platform manajemen akademik terpadu untuk ketua kelas, pengurus, dan mahasiswa — menyatukan seluruh informasi kelas, tugas pertemuan, forum diskusi, jadwal kuliah, absensi, pembagian kelompok otomatis, serta notifikasi **Bot Telegram** dalam satu wadah.

## Fitur Utama
- **Manajemen Tugas & Checklist**: Daftar tugas per pertemuan, prioritas, tenggat waktu, dan pelacakan progres kelas.
- **Forum Diskusi & Lampiran**: Diskusi per tugas dengan komentar dan lampiran file/gambar.
- **Broadcast & Bot Telegram**: Verifikasi akun anggota via deep-link `/start`, notifikasi japri otomatis untuk tugas baru, pengingat deadline, dan pesan langsung.
- **Direktori, Jadwal & Absensi**: Kelola anggota kelas, pengurus, dosen pengampu, jadwal kuliah, dan sesi presensi.
- **Pembagian Kelompok Otomatis**: Generator pembagian kelompok secara adil dan tersimpan ke database.

## Menjalankan Secara Lokal
1. Install dependensi:
   ```bash
   npm install
   ```
2. Siapkan database MySQL dengan mengimpor `php-backend/schema.sql`, lalu salin `php-backend/` ke web server PHP lokal (Laragon/XAMPP).
3. Salin `.env.example` menjadi `.env.local` dan sesuaikan `PHP_API_URL`, `PHP_API_KEY`, `SESSION_SECRET`, dan `TELEGRAM_BOT_TOKEN`.
4. Jalankan server pengembangan:
   ```bash
   npm run dev
   ```
