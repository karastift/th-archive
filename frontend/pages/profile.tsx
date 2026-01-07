
import React, { useState, useEffect } from 'react';
import { Video } from '../types';
import { Navbar } from '../components/Navbar';
import { useRouter } from 'next/router';
import { fetchUserVideos, getThumbnailUrl } from '../lib/api';
import { useUserSession } from '../lib/session';

export default function ProfilePage() {
  const [userVideos, setUserVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const { user } = useUserSession();

  useEffect(() => {
    const getUserVideos = async () => {
      try {
        if (!user?.id) return;
        const data = await fetchUserVideos(user.id);
        const mapped = data.map((v: any) => {
          const authorName = typeof v.author === 'string'
            ? v.author
            : (v.author?.username ?? v.author?.name ?? `User ${v.user_id}`);
          return {
            id: v.id,
            title: v.title,
            thumbnail: `http://localhost:8000/api/videos/${v.id}/stream`,
            duration: undefined,
            views: v.views ?? 0,
            uploadDate: v.created_at ? new Date(v.created_at).toLocaleDateString() : '',
            authorName,
            streamUrl: `http://localhost:8000/api/videos/${v.id}/stream`,
            filename: v.filename
          };
        });
        setUserVideos(mapped);
      } catch (err) {
        console.error('Error fetching user videos:', err);
      } finally {
        setLoading(false);
      }
    };
    getUserVideos();
  }, [user?.id]);

  const handleVideoClick = (videoId: number) => {
    router.push(`/${videoId}`);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-5xl mx-auto px-6 py-8">
      <div className="bg-white rounded-lg p-8 mb-8 shadow">
        <div className="flex items-start space-x-6">
          <div className="w-24 h-24 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white text-3xl font-bold">
            SR
          </div>
          <div className="flex-1">
            <h2 className="text-3xl font-bold text-gray-900 mb-2">Herr Rönnau</h2>
            <p className="text-gray-600 mb-4">@roennau • 1.5M subscribers</p>
            <p className="text-gray-700">
              Creating educational content about web development, programming, and technology.
            </p>
          </div>
          <button className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg transition">
            Profil bearbeiten
          </button>
        </div>
      </div>
      <div className="bg-white rounded-lg p-6 shadow">
        <h3 className="text-xl font-bold text-gray-900 mb-4">Your Videos</h3>
        {loading ? (
          <div className="text-gray-600">Loading videos...</div>
        ) : !user?.id ? (
          <div className="text-gray-600">Please select a user from the top-right to view your videos.</div>
        ) : userVideos.length === 0 ? (
          <div className="text-gray-600">No videos yet</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {userVideos.map(video => (
              <button
                key={video.id}
                onClick={() => handleVideoClick(video.id)}
                className="bg-white rounded-lg overflow-hidden shadow hover:shadow-lg transition text-left"
              >
                <img 
                  src={getThumbnailUrl(video.id)} 
                  alt={video.title} 
                  className="w-full aspect-video object-cover" 
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = '/thumbnail-placeholder.svg';
                    e.currentTarget.classList.remove('object-cover');
                    e.currentTarget.classList.add('object-contain', 'bg-gray-100');
                  }}
                />
                <div className="p-4">
                  <h4 className="text-gray-900 font-semibold mb-2">{video.title}</h4>
                  <p className="text-gray-600 text-sm">{video.views} views</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
    </div>
  );
}
