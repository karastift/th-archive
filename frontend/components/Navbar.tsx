import React from 'react';
import { Search, Upload, User } from 'lucide-react';
import logo from '../assets/TH_Wildau_Logo.png';

interface NavbarProps {
  currentPage: string;
  onNavigate: (page: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentPage, onNavigate }) => {
  return (
    <nav className="bg-gray-900 border-b border-gray-800 px-6 py-4">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => onNavigate('home')}
            className="flex items-center justify-center hover:opacity-80 transition"
          >
            <img 
              src={logo.src} 
              alt="TH Archive Logo" 
              className="h-10 w-auto"
            />
          </button>
          <h1 
            onClick={() => onNavigate('home')}
            className="text-2xl font-bold text-white cursor-pointer hover:text-blue-400 transition"
          >
            TH Archive
          </h1>
        </div>
        <div className="flex items-center space-x-4">
          <div className="relative">
            <input 
              type="text" 
              placeholder="Search videos..." 
              className="bg-gray-800 text-white pl-10 pr-4 py-2 rounded-lg w-64 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
          </div>
          <button 
            onClick={() => onNavigate('upload')}
            className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition"
          >
            <Upload size={18} />
            <span>Upload</span>
          </button>
          <button 
            onClick={() => onNavigate('profile')}
            className="flex items-center space-x-2 text-gray-300 hover:bg-gray-800 px-4 py-2 rounded-lg transition"
          >
            <User size={18} />
          </button>
        </div>
      </div>
    </nav>
  );
};