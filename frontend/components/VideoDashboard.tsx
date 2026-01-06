import React from 'react';
import { VideoList } from './VideoList';
import { Video } from '../types';

interface VideoDashboardProps {
  videos: Video[];
  onVideoSelect: (video: Video) => void;
}

export const VideoDashboard: React.FC<VideoDashboardProps> = ({ videos, onVideoSelect }) => {
  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      <h2 className="text-2xl font-bold text-gray-900 mb-6">Recommended Videos</h2>
      <VideoList videos={videos} onVideoSelect={onVideoSelect} />
    </div>
  );
};