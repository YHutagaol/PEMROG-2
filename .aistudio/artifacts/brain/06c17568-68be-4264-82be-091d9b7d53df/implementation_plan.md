# KelasSync — Sistem Informasi & Manajemen Kelas Terpadu (PRD & Implementation Plan)

Platform manajemen akademik dan kolaborasi mahasiswa terpusat yang dirancang khusus untuk Ketua Kelas, Pengurus Kelas, dan Anggota Kelas pada mata kuliah Pemrograman Web 2. Menyelesaikan masalah informasi yang tercecer di grup chat melalui pelacakan tugas mingguan yang transparan, forum diskusi per tugas, direktori kelas, jadwal & absensi mandiri, generator kelompok otomatis, serta integrasi pengingat & broadcast real-time ke Bot Telegram.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> Berikut adalah rangkuman keputusan produk yang telah disepakati bersama serta panduan sebelum kita mengeksekusi kode:

- **Confirmed Decision 1 (Arsitektur Full-Stack)**: Menggunakan **Full-Stack Next.js App Router (API Routes) + Database Cloud/Persisten** sehingga aplikasi langsung berjalan penuh (live) dan dapat diuji oleh dosen secara langsung, dilengkapi fitur **Ekspor Dokumentasi API & Skema SQL/Laravel Migration** bagi kebutuhan laporan tertulis Pemrograman Web 2.
- **Confirmed Decision 2 (Fitur Nilai Plus Dosen)**: Menambahkan **Generator Pembagian Kelompok Otomatis & Acak** (adil & proporsional per mata kuliah) serta **Absensi Mandiri & Pencatatan Kehadiran Kuliah** di samping fitur inti.
- **Confirmed Decision 3 (Integrasi Bot Telegram)**: Menghadirkan **Koneksi API Bot Telegram Nyata** (input Bot Token & Chat ID grup/channel kelas untuk kirim pesan & pengingat langsung ke Telegram) **plus Simulator Live Preview Telegram di dalam web** agar saat presentasi di depan dosen, alur notifikasi tetap bisa didemokan secara instan meskipun tanpa membuka aplikasi Telegram.
- **Confirmed Decision 4 (Identitas Visual & Desain Fleksibel)**: Mengadopsi gaya **Modern Academic Clean (ala Notion & Linear)** yang rapi, cepat, dan terstruktur dengan kemampuan penyesuaian penuh begitu Anda mengirimkan gambar referensi desain.

> [!NOTE]
> **Kapan Mengirimkan Referensi Desain?**
> Anda dapat langsung melampirkan gambar/screenshot desain yang Anda miliki di chat sambil menekan tombol **Proceed** (atau memberikan revisi), dan antarmuka akan dibangun mengikuti struktur visual tersebut secara presisi.

---

## 1. Overview & Core Concept (Ringkasan Produk)

- **Apa yang Dilakukan Aplikasi Ini (What It Does)**:
  KelasSync adalah portal operasional kelas satu pintu. Ketua Kelas dan Pengurus dapat membuat tugas mingguan, mengirim pengumuman broadcast penting ke web dan Telegram, mengatur jadwal & dosen pengampu, membuka sesi absensi, dan mengacak kelompok tugas. Sementara itu, Anggota Kelas dapat menandai sendiri tugas yang sudah mereka selesaikan, melihat daftar teman yang sudah selesai (peer progress transparency), berdiskusi serta membagikan referensi/catatan penyelesaian di forum khusus tiap tugas, dan mencatat kehadiran kuliah.
- **Target Pengguna & Peran (Personas & Role-Based Access)**:
  1. **Ketua Kelas (Super Admin Kelas)**: Akses penuh mengelola seluruh modul (CRUD Tugas Mingguan, Broadcast Info Penting, Konfigurasi Bot Telegram, Data Anggota & Dosen, Jadwal Kuliah, Sesi Absensi, dan Generator Kelompok).
  2. **Pengurus Kelas (Wakil / Sekretaris / Bendahara)**: Akses membuat & memperbarui tugas mingguan, mengirim broadcast pengumuman, dan mengelola absensi.
  3. **Anggota Kelas (Mahasiswa)**: Akses melihat jadwal & tugas, mengubah status penyelesaian tugas miliknya sendiri (*Mark as Done*), melihat daftar progres teman sekelas, berpartisipasi di forum diskusi & berbagi tugas, serta mengisi absensi mandiri.
- **Nilai Utama bagi Penilaian Dosen (Academic & Practical Value)**:
  - **Kegunaan Nyata (Real-World Utility)**: Bukan sekadar CRUD statis, melainkan sistem kolaboratif aktif yang memecahkan masalah nyata ketua kelas (deadlines terlupa, tanya-jawab berulang, pembagian kelompok yang lama).
  - **Transparansi & Peer Learning**: Melihat siapa teman yang sudah menyelesaikan tugas mendorong motivasi belajar dan memudahkan mahasiswa bertanya langsung ke teman yang sudah paham melalui forum terintegrasi.

---

## 2. User Experience & Visual Design

### Alur Pengguna Utama (Key User Flows)

1. **Alur Peran & Simulasi Akses Cepat (Role Switcher / Auth)**:
   - Pengguna dapat masuk sebagai akun mahasiswa/pengurus atau menggunakan kontrol **Simulasi Peran Cepat (Ketua Kelas / Pengurus / Anggota Mahasiswa)** di bagian workspace agar dosen penguji dapat menguji perbedaan hak akses (RBAC) dalam satu klik.
2. **Alur Tugas Mingguan, Checklist Mandiri & Transparansi Progres**:
   - Ketua Kelas menambahkan tugas baru (Judul, Mata Kuliah, Dosen, Minggu ke-, Deadline, Deskripsi, Tingkat Prioritas).
   - Anggota Kelas melihat daftar tugas mingguan yang dikelompokkan berdasarkan status (*Belum Selesai*, *Sedang Dikerjakan*, *Selesai*) dan tenggat waktu.
   - Saat anggota menekan tombol **"Tandai Selesai"**, mereka dapat menyertakan tautan tugas/catatan singkat. Seketika bilah progres kelas (misal: `24/32 Mahasiswa Selesai · 75%`) bertambah, dan nama mereka muncul di daftar **"Anggota yang Sudah Selesai"** yang dapat dilihat oleh seluruh kelas.
3. **Alur Forum Diskusi & Berbagi Tugas (Peer Sharing Forum)**:
   - Setiap kartu tugas mingguan memiliki panel/halaman **Forum Diskusi & Share Solusi**.
   - Mahasiswa yang sudah selesai dapat membagikan rangkuman pendekatan, potongan kode, atau tautan referensi, dan anggota lain dapat memberikan balasan/pertanyaan berulir (*threaded replies*) serta memberikan apresiasi (*helpful upvote*).
4. **Alur Broadcast Info Penting & Pengingat Bot Telegram**:
   - Hanya Ketua Kelas & Pengurus yang melihat tombol **"Buat Broadcast Baru"** dan **"Kirim Pengingat Tugas ke Telegram"**.
   - Saat pesan ditulis dan dikirim, sistem menyimpannya ke papan pengumuman utama kelas dan menembakkan payload terformat ke API Telegram (`sendMessage` ke Chat ID grup kelas), sekaligus menampilkan pratinjau pesan di **Simulator Bot Telegram** di layar.
5. **Alur Direktori Kelas, Dosen Pengampu & Jadwal Kuliah**:
   - Direktori interaktif berisi daftar lengkap **Anggota Kelas** (NIM, Nama Lengkap, Peran, Username Telegram, Persentase Ketuntasan Tugas) dan **Dosen Pengampu** (NIP/NIDN, Nama & Gelar, Mata Kuliah, Kontak/Ruangan, Jam Konsultasi).
   - Tampilan **Jadwal Kuliah Mingguan** (Senin–Jumat/Sabtu) lengkap dengan jam, ruangan, SKS, dosen pengampu, dan tombol **Absensi Mandiri** per pertemuan.
6. **Alur Generator Pembagian Kelompok Otomatis**:
   - Ketua Kelas memilih mata kuliah, menentukan jumlah kelompok (atau jumlah anggota per kelompok), dan menekan **"Acak Kelompok Sekarang"**. Sistem membagi seluruh NIM/Nama anggota kelas secara merata dan hasilnya dapat disimpan atau dibagikan ke Telegram kelas.

### Identitas Visual & Tema (Visual Identity & Theme)

- **Aesthetic Direction**: **Modern Academic Clean (Notion / Linear Inspired)** — Mengutamakan keterbacaan tinggi, hierarki ruang yang tenang, garis pembatas tipis (*1px hairline borders*), dan tata letak kerja (*workspace layout*) yang terfokus tanpa dekorasi berlebihan.
- **Color Palette & Mood (60-30-10 Rule)**:
  - **60% Dominant Neutral Canvas**: Putih bersih (`#FFFFFF`) dan abu-abu kertas hangat sangat muda (`#F8FAFC` / `slate-50`) untuk area baca utama.
  - **30% Structural Surfaces & Typography**: Permukaan panel navigasi (`#F1F5F9`), garis batas halus (`#E2E8F0`), teks utama arang gelap (`#0F172A`), dan teks sekunder (`#475569`).
  - **10% High-Intent Accent & Semantic Status**:
    - Primary Brand Accent: Academic Indigo (`#4F46E5` / `indigo-600`) untuk aksi utama dan navigasi aktif.
    - Telegram Integration Accent: Sky Blue (`#0284C7` / `sky-600`) khusus pada indikator dan aksi Bot Telegram.
    - Semantic States: Emerald (`#16A34A`) untuk tugas selesai/hadir, Amber (`#D97706`) untuk deadline $\le 48$ jam, dan Crimson (`#DC2626`) untuk tugas melewati tenggat/penting.
- **Typography & Hierarchy**:
  - **Display & Headings**: `Plus Jakarta Sans` (SemiBold/Bold 600–700) — memberikan kesan akademik modern dan tegas.
  - **Body & Forum Prose**: `DM Sans` (Regular 400, Medium 500) — nyaman dibaca untuk deskripsi tugas dan diskusi panjang.
  - **Data, NIM, Waktu & Statistik**: `JetBrains Mono` dengan `tabular-nums` — memastikan deretan NIM mahasiswa, jam kuliah, hitung mundur deadline, dan persentase progres sejajar secara vertikal.
- **Layout & Component Styling**:
  - **Workspace Architecture**: Sidebar navigasi kiri ($260\text{px}$) + Top Header Bar kontekstual (3 zona bersih: Judul Halaman/Breadcrumb, Navigasi Cepat, dan 1 Tombol Aksi Utama) + Area Konten Utama berbasis grid proporsional.
  - **Zero-Pill Metadata Discipline**: Metadata statis (seperti nama mata kuliah, minggu ke-, NIM, atau waktu kirim) ditampilkan sebagai teks bersih dengan pemisah tipografis (`Pemrograman Web 2 · Minggu 06 · Tenggat 18 Nov`), menghindari tumpukan badge warna-warni yang berantakan.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1: Arsitektur Full-Stack Next.js + Dokumentasi Skema PHP/Laravel**
  - *Chosen Approach*: Membangun backend menggunakan Next.js App Router API Routes (`/api/*`) dengan penyimpanan data terstruktur yang langsung berfungsi penuh di preview, disertai modal/fitur **"Export Skema SQL & Contoh Endpoint Laravel"** untuk lampiran laporan tugas akhir Anda.
  - *Why*: Lingkungan cloud preview menggunakan runtime Node.js. Dengan pendekatan ini, website Anda **100% hidup dan interaktif** saat didemokan di depan dosen, sekaligus Anda tetap memiliki kode migrasi tabel MySQL/Laravel & REST API spec jika dosen menanyakan struktur backend PHP/Laravel.
- **Decision 2: Dual-Mode Telegram Bot (Live Telegram HTTP API + In-App Bot Simulator)**
  - *Chosen Approach*: Mendukung pengiriman pesan nyata lewat Telegram Bot API (`https://api.telegram.org/bot<TOKEN>/sendMessage`) menggunakan Bot Token & Chat ID Anda, dipadukan dengan widget **Interactive Telegram Group Simulator** di dalam aplikasi.
  - *Why*: Saat uji coba atau sidang di kelas, koneksi internet kampus atau proyektor kadang menyulitkan berpindah layar ke aplikasi Telegram. Simulator interaktif membuktikan secara visual bahwa payload pengingat otomatis dan broadcast bekerja dengan format pesan Telegram yang autentik, sembari tetap mengirim pesan asli ke grup Telegram kelas.
- **Decision 3: Role-Based Access Control (RBAC) dengan Interactive Role Switcher**
  - *Chosen Approach*: Mengunci fitur manajemen (Tambah/Edit Tugas, Kirim Broadcast, Kelola Jadwal/Anggota) hanya untuk peran `Ketua Kelas` dan `Pengurus`, tetapi menyediakan pemilih identitas pengguna aktif di sudut workspace.
  - *Why*: Memudahkan Anda mendemokan skenario *"Apa yang dilihat Ketua Kelas saat membuat tugas & broadcast"* lalu berpindah dalam 1 detik ke *"Apa yang dilihat Anggota Kelas saat menandai tugas selesai dan berdiskusi di forum"*.

---

## 4. Technical Architecture & Data Strategy

### Architecture & Component Diagram

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│                     KELASSYNC WORKSPACE UI (Next.js 15)                      │
│  ┌────────────────────┐  ┌────────────────────────────────────────────────┐  │
│  │ Sidebar Navigation │  │ Contextual Top Bar (Breadcrumb & Primary CTA)  │  │
│  │ ────────────────── │  ├────────────────────────────────────────────────┤  │
│  │ • Ringkasan Kelas  │  │ Active View Viewport:                          │  │
│  │ • Tugas Mingguan   │  │ ┌────────────────────┐ ┌─────────────────────┐ │  │
│  │ • Forum & Diskusi  │  │ │ Weekly Task Board  │ │ Peer Completion &   │ │  │
│  │ • Broadcast & Bot  │  │ │ & Self-Checklists  │ │ Task Forum Drawer   │ │  │
│  │ • Jadwal & Absensi │  │ └────────────────────┘ └─────────────────────┘ │  │
│  │ • Anggota & Dosen  │  │ ┌────────────────────┐ ┌─────────────────────┐ │  │
│  │ • Acak Kelompok    │  │ │ Telegram Broadcast │ │ Class Directory,    │ │  │
│  │ ────────────────── │  │ │ & Live Simulator   │ │ Schedule & Groups   │ │  │
│  │ [Role Switcher UI] │  │ └────────────────────┘ └─────────────────────┘ │  │
│  └────────────────────┘  └────────────────────────────────────────────────┘  │
└───────────────────────────────────────┬──────────────────────────────────────┘
                                        │
                         REST / JSON Mutations & Queries
                                        ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                     NEXT.JS SERVER API ROUTES (/api/*)                       │
│  ┌────────────────────────┐  ┌─────────────────────┐  ┌───────────────────┐  │
│  │ /api/tasks & /progress │  │ /api/forum          │  │ /api/broadcast    │  │
│  │ CRUD Tugas & Toggle    │  │ Diskusi & Berbagi   │  │ Validasi Role &   │  │
│  │ Status Selesai Anggota │  │ Referensi Tugas     │  │ Riwayat Pengumuman│  │
│  └───────────┬────────────┘  └──────────┬──────────┘  └─────────┬─────────┘  │
│              │                          │                       │            │
│              ▼                          ▼                       ▼            │
│  ┌─────────────────────────────────────────────────┐  ┌───────────────────┐  │
│  │       Unified Class Data Store & Sync           │  │ /api/telegram     │  │
│  │ (Anggota, Dosen, Jadwal, Tugas, Absensi, Grup)  │  │ Proxy ke Telegram │  │
│  └─────────────────────────────────────────────────┘  │ Bot HTTP API      │  │
│                                                       └─────────┬─────────┘  │
└─────────────────────────────────────────────────────────────────┼────────────┘
                                                                  │
                                                                  ▼
                                                   ┌───────────────────────────┐
                                                   │ Telegram Bot API Server   │
                                                   │ api.telegram.org/bot<TKN> │
                                                   └───────────────────────────┘
```

### Data Model & Entities (Kamus Data)

1. **`ClassMember` (Anggota Kelas)**:
   - `id`, `nim` (unik, tabular), `name`, `role` (`ketua_kelas` | `pengurus` | `anggota`), `telegramUsername`, `email`, `avatarInitials`, `completedTaskIds[]`, `attendanceRate`.
2. **`Lecturer` (Dosen Pengampu)**:
   - `id`, `nidn`, `name`, `courses[]`, `email`, `phone`, `officeRoom`, `consultationHours`.
3. **`CourseSchedule` (Jadwal Kuliah)**:
   - `id`, `courseCode`, `courseName`, `lecturerId`, `dayOfWeek` (`Senin`–`Sabtu`), `startTime`, `endTime`, `room`, `sks`, `semester`.
4. **`WeeklyTask` (Tugas Mingguan)**:
   - `id`, `weekNumber` (Minggu 1–16), `courseId`, `title`, `description`, `dueDate`, `priority` (`normal` | `penting` | `mendesak`), `createdBy`, `attachmentUrl`, `reminderSentAt`.
5. **`TaskCompletion` (Rekap Penyelesaian Tugas Mandiri)**:
   - `id`, `taskId`, `memberId`, `completedAt`, `submissionNote` (catatan singkat / link repo atau dokumen yang ingin dibagikan ke teman), `isSharedToForum`.
6. **`ForumPost` & `ForumReply` (Forum Diskusi & Berbagi Tugas)**:
   - `id`, `taskId`, `authorId`, `category` (`share_tugas` | `tanya_jawab` | `tips_referensi`), `title`, `content`, `referenceLink`, `upvotedByIds[]`, `createdAt`, `replies[]`.
7. **`BroadcastMessage` (Broadcast Info Penting & Pengingat Telegram)**:
   - `id`, `title`, `content`, `category` (`info_kelas` | `perubahan_jadwal` | `pengingat_tugas` | `info_ujian`), `senderId` (wajib Ketua/Pengurus), `sentToTelegram` (boolean), `telegramMessageId`, `createdAt`.
8. **`AttendanceSession` & `StudyGroup` (Absensi & Kelompok Belajar)**:
   - Rekaman kehadiran mahasiswa per sesi pertemuan (`Hadir` | `Izin` | `Sakit` | `Alfa`) serta hasil pengacakan kelompok belajar per mata kuliah.

### Interactive Component & State Mapping

- **Modul Tugas Mingguan & Checklist Mandiri**:
  - *Filter & Pencarian*: Filter berdasarkan Minggu (`Semua Minggu`, `Minggu Ini`, `Belum Selesai`, `Selesai`) dan Mata Kuliah.
  - *Self-Completion Toggle*: Klik tombol **"Tandai Selesai"** membuka dialog singkat opsional untuk melampirkan catatan/link hasil kerja. Menyimpan status akan memperbarui daftar **"Teman yang Sudah Selesai"** secara real-time beserta waktu selesai mereka.
  - *Aksi Ketua Kelas*: Modal form tambah/edit/hapus tugas mingguan dan tombol **"Ingatkan via Bot Telegram"** yang langsung mengirim rincian tugas & daftar pengingat ke Telegram.
- **Modul Forum Diskusi & Share Tugas**:
  - Terhubung langsung dari setiap tugas mingguan maupun dari tab navigasi utama.
  - Mahasiswa dapat memfilter kiriman tipe **"Share Tugas Selesai"** vs **"Diskusi / Pertanyaan"**, menulis balasan komentar, menyematkan tautan kode/dokumen, dan memberikan upvote.
- **Modul Broadcast & Integrasi Bot Telegram**:
  - *Guard Hak Akses*: Jika pengguna aktif adalah `Anggota`, form pembuatan broadcast terkunci dengan pemberitahuan sopan bahwa hanya Ketua Kelas dan Pengurus yang dapat mengirim broadcast.
  - *Konfigurasi & Simulator Bot*: Panel pengaturan Bot Token & Chat ID Telegram yang aman (diproses melalui server proxy `/api/telegram`), tombol tes koneksi, dan layar **Live Telegram Bot Feed** yang menampilkan pesan broadcast serta pengingat otomatis lengkap dengan tombol inline simulasi.
- **Modul Direktori Kelas, Jadwal, Absensi & Generator Kelompok**:
  - Pencarian real-time berdasarkan NIM atau Nama Mahasiswa, modal tambah/edit anggota dan dosen pengampu (khusus Ketua/Pengurus), pencatatan status hadir mandiri pada jadwal kuliah aktif, serta generator pengacak kelompok dengan fitur salin hasil ke format pesan Telegram.
