import { Heebo, Montserrat } from 'next/font/google';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import './globals.css';

const heebo = Heebo({ subsets: ['hebrew', 'latin'], weight: ['300', '400', '500', '700'], variable: '--font-heebo' });
const montserrat = Montserrat({ subsets: ['latin'], weight: ['300', '500', '700'], variable: '--font-montserrat' });

export const metadata = {
  title: 'KRIMEAL · Moti. Mati. Meal.',
  description: 'מסעדת הבוטיק של משפחת קרימלובסקי',
};

export default function RootLayout({ children }) {
  return (
    <html lang="he" dir="rtl" className={`${heebo.variable} ${montserrat.variable}`}>
      <body>
        <Header />
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
