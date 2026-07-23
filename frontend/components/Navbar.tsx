'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ShieldAlert, ClipboardList, LayoutDashboard } from 'lucide-react';

export default function Navbar() {
  const pathname = usePathname();

  const isEncounter = pathname === '/encounter';
  const isDashboard = pathname === '/dashboard' || pathname === '/';

  return (
    <header className="bg-primary text-white border-b border-primary/20 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          
          {/* Logo & Header Title */}
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-alert rounded-lg shadow-sm">
              <ShieldAlert className="w-7 h-7 text-white" />
            </div>
            <div>
              <Link href="/dashboard" className="text-2xl font-bold tracking-tight hover:opacity-90">
                FlagPoint
              </Link>
              <p className="text-xs font-mono text-white/80 uppercase tracking-wider">
                Early Outbreak Cluster Detector
              </p>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="flex items-center space-x-3">
            <Link
              href="/encounter"
              className={`px-4 py-2.5 rounded-md font-medium text-base transition-colors flex items-center space-x-2 ${
                isEncounter
                  ? 'bg-white text-primary font-semibold shadow'
                  : 'text-white/90 hover:bg-white/10 hover:text-white'
              }`}
            >
              <ClipboardList className="w-5 h-5" />
              <span>Log Encounter</span>
            </Link>

            <Link
              href="/dashboard"
              className={`px-4 py-2.5 rounded-md font-medium text-base transition-colors flex items-center space-x-2 ${
                isDashboard
                  ? 'bg-white text-primary font-semibold shadow'
                  : 'text-white/90 hover:bg-white/10 hover:text-white'
              }`}
            >
              <LayoutDashboard className="w-5 h-5" />
              <span>Cluster Dashboard</span>
            </Link>
          </nav>

        </div>
      </div>
    </header>
  );
}
