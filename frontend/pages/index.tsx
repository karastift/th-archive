
import React, { useState, useEffect } from 'react';
import { Navbar } from '../components/Navbar';
import { VideoDashboard } from '../components/VideoDashboard';
import { Video } from '../types';
import { useRouter } from 'next/router';
import { fetchAllVideos } from '../lib/api';

export default function Home() {
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();


  const fetchVideos = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await fetchAllVideos();
      const mapped = data.map((v: any) => {
        const authorName = typeof v.author === 'string'
          ? v.author
          : (v.author?.username ?? v.author?.name ?? `User ${v.user_id}`);
        return {
          id: v.id,
          title: v.title,
          duration: undefined,
          views: v.views ?? 0,
          uploadDate: v.created_at ? new Date(v.created_at).toLocaleDateString() : '',
          authorName,
          streamUrl: `http://localhost:8000/api/videos/${v.id}/stream`,
          filename: v.filename,
        };
      });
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
