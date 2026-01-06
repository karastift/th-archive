import React, { useState, useEffect } from 'react';
import { Navbar } from '../components/Navbar';
import { VideoDashboard } from '../components/VideoDashboard';
import { Video } from '../types';
import { useRouter } from 'next/router';

const API_BASE_URL = 'http://localhost:8000';
const VIDEOS_BASE = `${API_BASE_URL}/api/videos/`;

export default function Home() {
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const fetchVideos = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch(`${VIDEOS_BASE}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch videos');
      }
      
      const data = await response.json();
      const mapped = data.map((v: any) => ({
        id: v.id,
        title: v.title,
        thumbnail: v.filename ? `${VIDEOS_BASE}/${v.id}/stream` : '/assets/placeholder.jpg',
        duration: undefined,
        views: v.views ?? 0,
        uploadDate: v.created_at ? new Date(v.created_at).toLocaleDateString() : '',
        author: `User ${v.user_id}`,
        streamUrl: `${VIDEOS_BASE}/${v.id}/stream`,
        filename: v.filename
      }));
      setVideos(mapped);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
      console.error('Error fetching videos:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVideos();
  }, []);

  const handleVideoSelect = (video: Video) => {
    router.push(`/${video.id}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex items-center justify-center mt-20">
          <div className="text-gray-700 text-xl">Loading videos...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      {error && (
        <div className="bg-red-500 text-white px-4 py-3 text-center">
          {error}
        </div>
      )}
      
      <VideoDashboard videos={videos} onVideoSelect={handleVideoSelect} />
    </div>
  );
}
