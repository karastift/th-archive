import React from 'react';
import { Search, Upload, User } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import logo from '../public/TH_Wildau_Logo.png';

export const Navbar: React.FC = () => {
  const router = useRouter();

  return (
    <nav className="border-b border-gray-200 bg-white px-6 py-4">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Link href="/" className="flex items-center justify-center hover:opacity-80 transition">
            <img 
              src={logo.src} 
              alt="TH Archive Logo" 
              className="h-10 w-auto"
            />
          </Link>
          <Link 
            href="/"
            className="text-2xl font-bold text-gray-900 cursor-pointer hover:text-blue-600 transition"
          >
            TH Archive
          </Link>
        </div>
        <div className="flex items-center space-x-4">
          <div className="relative">
            <input 
              type="text" 
              placeholder="Aufzeichnung suchen..." 
              className="bg-gray-100 text-gray-900 pl-10 pr-4 py-2 rounded-lg w-64 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
          </div>
          <Link 
            href="/upload"
            className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition"
          >
            <Upload size={18} />
            <span>Hochladen</span>
          </Link>
          <Link 
            href="/profile"
            className="flex items-center space-x-2 text-gray-700 hover:bg-gray-100 px-4 py-2 rounded-lg transition"
          >
            <User size={18} />
          </Link>
        </div>
      </div>
    </nav>
  );
};