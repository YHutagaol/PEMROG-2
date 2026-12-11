import type {Metadata} from 'next';
import {Plus_Jakarta_Sans, DM_Sans, JetBrains_Mono} from 'next/font/google';
import {TransitionProvider} from '@/components/TransitionProvider';
import {SmoothScrollProvider} from '@/components/SmoothScrollProvider';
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
  title: 'JalurKelas — Satu Wadah Informasi, Tugas & Diskusi Kelas',
  description:
    'JalurKelas adalah platform manajemen akademik terpadu untuk ketua kelas dan mahasiswa: kelola tugas mingguan, checklist penyelesaian mandiri, forum diskusi tugas, jadwal & absensi kuliah, generator kelompok, serta broadcast notifikasi Telegram.',
  icons: {
    icon: '/LOGO_JK_WHITE.png',
    shortcut: '/LOGO_JK_WHITE.png',
    apple: '/LOGO_JK_WHITE.png',
  },
  openGraph: {
    title: 'JalurKelas — Satu Wadah Informasi, Tugas & Diskusi Kelas',
    description:
      'JalurKelas — Satu wadah untuk seluruh informasi, tugas, jadwal, dan diskusi kelas.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'JalurKelas — Satu Wadah Informasi, Tugas & Diskusi Kelas',
    description:
      'JalurKelas — Satu wadah untuk seluruh informasi, tugas, jadwal, dan diskusi kelas.',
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
        <SmoothScrollProvider>
          <TransitionProvider>{children}</TransitionProvider>
        </SmoothScrollProvider>
      </body>
    </html>
  );
}
