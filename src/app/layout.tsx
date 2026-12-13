import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'STAS-Scripts',
  description: 'Cloud-synced script vault for STAS-Scripts',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
