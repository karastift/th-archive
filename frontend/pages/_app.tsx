import React, { useState, useEffect } from 'react';
import { Navbar } from '../components/Navbar';
import { UploadPage } from './upload';
import { ProfilePage } from './profile';
import { VideoPage } from './video';
import { Video } from '../types';
import { VideoDashboard } from '../components/VideoDashboard';
import '../index.css';


// API base URL - adjust this to your backend URL
const API_BASE_URL = 'http://localhost:8000/api/videos';

const App: React.FC = () => {
  const [currentPage, setCurrentPage] = useState<string>('home');
  const [selectedVideo, setSelectedVideo] = useState<Video | null>(null);
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [currentUserId] = useState<number>(1); // Mock user ID - replace with auth

  // Fetch all videos
  const fetchVideos = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch(`${API_BASE_URL}/`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch videos');
      }
      
      const data = await response.json();
      setVideos(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
      console.error('Error fetching videos:', err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch user videos
  const fetchUserVideos = async (userId: number) => {
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE_URL}/?user_id=${userId}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch user videos');
      }
      
      const data = await response.json();
      return data;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
      console.error('Error fetching user videos:', err);
      return [];
    } finally {
      setLoading(false);
    }
  };

  // Upload video
  const uploadVideo = async (file: File, title: string, description?: string) => {
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('title', title);
      formData.append('user_id', currentUserId.toString());
      if (description) {
        formData.append('description', description);
      }

      const response = await fetch(`${API_BASE_URL}/upload`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Failed to upload video');
      }

      const newVideo = await response.json();
      setVideos(prev => [newVideo, ...prev]);
      return newVideo;
    } catch (err) {
      console.error('Error uploading video:', err);
      throw err;
    }
  };

  // Delete video
  const deleteVideo = async (videoId: number) => {
    try {
      const response = await fetch(`${API_BASE_URL}/${videoId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Failed to delete video');
      }

      setVideos(prev => prev.filter(v => v.id !== videoId));
      
      if (selectedVideo?.id === videoId) {
        setSelectedVideo(null);
        handleNavigate('home');
      }
    } catch (err) {
      console.error('Error deleting video:', err);
      throw err;
    }
  };

  // Update video
  const updateVideo = async (videoId: number, updates: { title?: string; description?: string }) => {
    try {
      const response = await fetch(`${API_BASE_URL}/${videoId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updates),
      });

      if (!response.ok) {
        throw new Error('Failed to update video');
      }

      const updatedVideo = await response.json();
      setVideos(prev => prev.map(v => v.id === videoId ? updatedVideo : v));
      
      if (selectedVideo?.id === videoId) {
        setSelectedVideo(updatedVideo);
      }
      
      return updatedVideo;
    } catch (err) {
      console.error('Error updating video:', err);
      throw err;
    }
  };

  // Get video stream URL
  const getVideoStreamUrl = (videoId: number): string => {
    return `${API_BASE_URL}/${videoId}/stream`;
  };

  // Load videos on mount
  useEffect(() => {
    fetchVideos();
  }, []);

  const handleVideoSelect = (video: Video) => {
    setSelectedVideo(video);
    setCurrentPage('video');
  };

  const handleNavigate = (page: string) => {
    setCurrentPage(page);
    if (page === 'home') {
      setSelectedVideo(null);
      fetchVideos(); // Refresh videos when going home
    }
  };

  if (loading && videos.length === 0) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading videos...</div>
      </div>
    );
  }

  function onVideoSelect(video: Video): void {
    throw new Error('Function not implemented.');
  }

  return (
    <div className="min-h-screen bg-gray-900">
      <Navbar currentPage={currentPage} onNavigate={handleNavigate} />
      
      {error && (
        <div className="bg-red-500 text-white px-4 py-3 text-center">
          {error}
        </div>
      )}
      
      {currentPage === 'home' && (
            <VideoDashboard videos={videos} onVideoSelect={onVideoSelect} />
      )}
      
      {currentPage === 'upload' && (
        <UploadPage 
        />
      )}
      
      {currentPage === 'profile' && (
        <ProfilePage 
        userVideos={videos}
        />
      )}
      
      {currentPage === 'video' && selectedVideo && (
        <VideoPage 
          video={selectedVideo}
          suggestedVideos={videos.filter(v => v.id !== selectedVideo.id)}
          onBack={() => handleNavigate('home')}
        />
      )}
    </div>
  );
};

export default App;