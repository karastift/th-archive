import React from 'react';
import { Video } from '../types';

interface ProfilePageProps {
  userVideos: Video[];
}

export const ProfilePage: React.FC<ProfilePageProps> = ({ userVideos }) => {
  return (
    <div className="max-w-5xl mx-auto px-6 py-8">
      <div className="bg-gray-800 rounded-lg p-8 mb-8">
        <div className="flex items-start space-x-6">
          <div className="w-24 h-24 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white text-3xl font-bold">
            TC
          </div>
          <div className="flex-1">
            <h2 className="text-3xl font-bold text-white mb-2">Tech Creator</h2>
            <p className="text-gray-400 mb-4">@techcreator • 1.5M subscribers</p>
            <p className="text-gray-300">
              Creating educational content about web development, programming, and technology.
            </p>
          </div>
          <button className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg transition">
            Edit Profile
          </button>
        </div>
      </div>
      <div className="bg-gray-800 rounded-lg p-6">
        <h3 className="text-xl font-bold text-white mb-4">Your Videos</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {userVideos.map(video => (
            <div key={video.id} className="bg-gray-700 rounded-lg overflow-hidden">
              <img 
                src={video.thumbnail} 
                alt={video.title} 
                className="w-full aspect-video object-cover" 
              />
              <div className="p-4">
                <h4 className="text-white font-semibold mb-2">{video.title}</h4>
                <p className="text-gray-400 text-sm">{video.views} views</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
