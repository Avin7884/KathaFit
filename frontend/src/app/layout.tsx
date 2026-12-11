import type { Metadata } from 'next';
import { Footer } from '../components/footer';
import { Navbar } from '../components/navbar';
import { ToastProvider } from '../components/toast-provider';
import './globals.css';

export const metadata: Metadata = {
  title: 'KathaFit',
  description: 'Fashion that fits you.'
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <ToastProvider>
          <Navbar />
          <main>{children}</main>
          <Footer />
        </ToastProvider>
      </body>
    </html>
  );
}
