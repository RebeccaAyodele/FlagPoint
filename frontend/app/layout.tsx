import type { Metadata } from 'next';
import './globals.css';
import Navbar from '@/components/Navbar';

export const metadata: Metadata = {
  title: 'FlagPoint — Early Outbreak Cluster Detector',
  description: 'Detect early outbreak symptom clusters across clinics before traditional surveillance.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-background text-ink antialiased">
        <Navbar />
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {children}
        </main>
        <footer className="bg-white border-t border-muted/20 py-4 text-center text-xs text-muted">
          FlagPoint — Ontomorph Hackathon 2026 | Cross-Clinic Early Outbreak Clustering System
        </footer>
      </body>
    </html>
  );
}
