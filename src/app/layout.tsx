import type { Metadata, Viewport } from 'next';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/noto-sans-thai/400.css';
import '@fontsource/noto-sans-thai/500.css';
import '@fontsource/noto-sans-thai/600.css';
import '@fontsource/noto-sans-thai/700.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'System Resolution — Leave Record 2027',
  applicationName: 'Leave 2027',
  description:
    'ระบบบันทึกและวางแผนวันลาประจำปี 2027 สำหรับทีม System Resolution (17 คน) พร้อมวันหยุด BOT 2027 และตัวติดตามกฎ 50% ครึ่งปีแรก',
  appleWebApp: {
    capable: true,
    title: 'Leave 2027',
    statusBarStyle: 'default',
  },
};

export const viewport: Viewport = {
  themeColor: '#FFD400',
};

const THEME_INIT_SCRIPT = `(function(){try{var k='sr_leave_record_2027_theme';var s=localStorage.getItem(k);var d=s==='dark'||(s!=='light'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d);}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="font-sans bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 antialiased min-h-screen flex flex-col transition-colors duration-150">
        {children}
      </body>
    </html>
  );
}
