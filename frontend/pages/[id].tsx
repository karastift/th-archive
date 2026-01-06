import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { VideoPlayer } from '../components/VideoPlayer';
import { Video } from '../types';
import { Navbar } from '../components/Navbar';

const API_BASE_URL = 'http://localhost:8000';
const VIDEOS_BASE = `${API_BASE_URL}/api/videos/`;

export default function VideoPage() {
  const router = useRouter();
  const { id } = router.query;
  const [video, setVideo] = useState<Video | null>(null);
  const [suggestedVideos, setSuggestedVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;

    const fetchVideo = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Fetch the specific video
        const videoResponse = await fetch(`${VIDEOS_BASE}${id}`);
        if (!videoResponse.ok) {
          throw new Error('Failed to fetch video');
        }
        
        const videoData = await videoResponse.json();
        const mappedVideo: Video = {
          id: videoData.id,
          title: videoData.title,
          thumbnail: videoData.filename ? `${VIDEOS_BASE}/${videoData.id}/stream` : '/assets/placeholder.jpg',
          duration: undefined,
          views: videoData.views ?? 0,
          uploadDate: videoData.created_at ? new Date(videoData.created_at).toLocaleDateString() : '',
          author: `User ${videoData.user_id}`,
          streamUrl: `${VIDEOS_BASE}/${videoData.id}/stream`,
          filename: videoData.filename
        };
        setVideo(mappedVideo);

        // Fetch all videos for suggested videos
        const allVideosResponse = await fetch(VIDEOS_BASE);
        if (allVideosResponse.ok) {
          const allVideosData = await allVideosResponse.json();
          const mappedSuggested = allVideosData
            .filter((v: any) => v.id !== videoData.id)
            .slice(0, 5)
            .map((v: any) => ({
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
          setSuggestedVideos(mappedSuggested);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
        console.error('Error fetching video:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchVideo();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex items-center justify-center mt-20">
          <div className="text-gray-700 text-xl">Loading video...</div>
        </div>
      </div>
    );
  }

  if (error || !video) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex flex-col items-center justify-center mt-20">
          <div className="text-red-600 text-xl mb-4">{error || 'Video not found'}</div>
          <button
            onClick={() => router.push('/')}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg transition"
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <VideoPlayer video={video} />
            <div className="mt-6 bg-white rounded-lg p-6 shadow">
              <h1 className="text-2xl font-bold text-gray-900 mb-4">{video.title}</h1>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-4">
                  <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full"></div>
                  <div>
                    <p className="text-gray-900 font-semibold">{video.author}</p>
                    <p className="text-gray-600 text-sm">1.2M subscribers</p>
                  </div>
                  <button className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-full transition ml-4">
                    Subscribe
                  </button>
                </div>
                <div className="flex space-x-2">
                  <button className="bg-gray-100 hover:bg-gray-200 text-gray-900 px-4 py-2 rounded-full transition">
                    👍 Like
                  </button>
                  <button className="bg-gray-100 hover:bg-gray-200 text-gray-900 px-4 py-2 rounded-full transition">
                    Share
                  </button>
                </div>
              </div>
              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-gray-700">
                  {video.views} views • {video.uploadDate}
                </p>
                <p className="text-gray-700 mt-2">
                  This is a sample video description. Learn about the latest web development 
                  techniques and best practices.
                </p>
              </div>
            </div>
          </div>
          <div className="lg:col-span-1">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Suggested Videos</h3>
            <div className="space-y-4">
              {suggestedVideos.map(suggVideo => (
                <button
                  key={suggVideo.id}
                  onClick={() => router.push(`/${suggVideo.id}`)}
                  className="w-full text-left group cursor-pointer hover:opacity-80 transition"
                >
                  <div className="flex gap-3">
                    <img 
                      src={suggVideo.thumbnail} 
                      alt={suggVideo.title}
                      className="w-24 h-16 rounded object-cover"
                    />
                    <div className="flex-1 min-w-0">
                      <h4 className="text-gray-900 font-semibold text-sm group-hover:text-blue-600 transition line-clamp-2">
                        {suggVideo.title}
                      </h4>
                      <p className="text-gray-600 text-xs">{suggVideo.author}</p>
                      <p className="text-gray-600 text-xs">{suggVideo.views} views</p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
