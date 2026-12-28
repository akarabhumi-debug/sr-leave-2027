import type { Metadata } from 'next';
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
  description:
    'ระบบบันทึกและวางแผนวันลาประจำปี 2027 สำหรับทีม System Resolution (17 คน) พร้อมวันหยุด BOT 2027 และตัวติดตามกฎ 50% ครึ่งปีแรก',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th">
      <body className="font-sans bg-slate-50 text-slate-800 antialiased min-h-screen flex flex-col">
        {children}
      </body>
    </html>
  );
}
