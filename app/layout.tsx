import type {Metadata} from 'next';
import {Plus_Jakarta_Sans, DM_Sans, JetBrains_Mono} from 'next/font/google';
import './globals.css'; // Global styles

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-sans',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
});

export const metadata: Metadata = {
  title: 'KelasSync 07TPLP017 — Sistem Manajemen Kelas & Broadcast',
  description:
    'Platform manajemen akademik kelas 07TPLP017 untuk pengurus dan anggota: kelola tugas mingguan, checklist penyelesaian mandiri, forum diskusi tugas, jadwal & absensi kuliah, generator kelompok, serta broadcast notifikasi Telegram.',
  openGraph: {
    title: 'KelasSync 07TPLP017 — Sistem Manajemen Kelas & Broadcast',
    description:
      'Platform manajemen akademik kelas 07TPLP017 untuk pengurus dan anggota.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'KelasSync 07TPLP017 — Sistem Manajemen Kelas & Broadcast',
    description:
      'Platform manajemen akademik kelas 07TPLP017 untuk pengurus dan anggota.',
  },
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html
      lang="id"
      className={`${plusJakarta.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="bg-slate-50 text-slate-900 antialiased font-sans selection:bg-indigo-600 selection:text-white"
      >
        {children}
      </body>
    </html>
  );
}
