import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { AuthProvider } from '@/components/AuthProvider';
import { FavoritesProvider } from '@/components/FavoritesProvider';
import './globals.css';

export const metadata = {
  title: 'KRIMEAL · Moti. Mati. Meal.',
  description: 'מסעדת הבוטיק של משפחת קרימלובסקי',
};

// הגופנים נטענים בדפדפן (ולא בזמן ה-build), כדי שהבנייה ב-Docker לא תצטרך גישה לגוגל
export default function RootLayout({ children }) {
  return (
    <html lang="he" dir="rtl">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Heebo:wght@300;400;500;700&family=Montserrat:wght@300;500;700&display=swap"
        />
      </head>
      <body>
        <AuthProvider>
          <FavoritesProvider>
            <Header />
            <main>{children}</main>
            <Footer />
          </FavoritesProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
