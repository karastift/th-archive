import React, { useEffect, useState } from 'react';
import { Search, Upload, User, Plus } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import logo from '../public/TH_Wildau_Logo.png';
import { fetchUsers, type UserResponse } from '../lib/api';
import { useUserSession } from '../lib/session';

export const Navbar: React.FC = () => {
  const router = useRouter();
  const { user, setUser } = useUserSession();
  const [users, setUsers] = useState<UserResponse[]>([]);

  useEffect(() => {
    fetchUsers()
      .then((list) => {
        setUsers(list);
        // If no user selected yet, default to the first available user
        if (!user && list.length > 0) {
          setUser(list[0]);
        }
      })
      .catch(() => {
        // ignore silently for now; dropdown will be empty
      });
  }, []);

  return (
    <nav className="border-b border-gray-200 bg-white px-6 py-4">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Link href="/" className="flex items-center justify-center transition">
            <img 
              src={logo.src} 
              alt="TH Archive Logo" 
              className="h-10 w-auto"
            />
          </Link>
          <Link 
            href="/"
            className="text-2xl font-bold text-gray-900 cursor-pointer transition"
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
          <div className="min-w-[180px]">
            <select
              value={user?.id ?? ''}
              onChange={(e) => {
                const val = e.target.value;
                const next = users.find(u => String(u.id) === val) || null;
                setUser(next ?? null);
              }}
              className="bg-gray-100 text-gray-900 px-3 py-2 rounded-lg w-full focus:outline-none focus:ring-2 focus:ring-blue-500"
              title="Select user (temporary login)"
            >
              <option value="">Select user</option>
              {users.map(u => (
                <option key={u.id} value={u.id}>
                  {u.username} ({u.role})
                </option>
              ))}
            </select>
          </div>
          <Link
            href="/users/new"
            className="flex items-center space-x-1 bg-gray-100 hover:bg-gray-200 text-gray-900 px-3 py-2 rounded-lg transition"
            title="Create user"
          >
            <Plus size={16} />
            <span>New</span>
          </Link>
          {user?.role === 'professor' && (
            <Link 
              href="/upload"
              className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition"
            >
              <Upload size={18} />
              <span>Hochladen</span>
            </Link>
          )}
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