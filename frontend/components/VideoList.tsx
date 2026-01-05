import React from 'react';
import { Video } from '../types';

interface VideoListProps {
  videos: Video[];
  onVideoSelect: (video: Video) => void;
}

export const VideoList: React.FC<VideoListProps> = ({ videos, onVideoSelect }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
      {videos.map(video => (
        <div 
          key={video.id}
          onClick={() => onVideoSelect(video)}
          className="bg-gray-800 rounded-lg overflow-hidden hover:bg-gray-750 transition cursor-pointer group"
        >
          <div className="relative">
            <img 
              src={video.thumbnail} 
              alt={video.title}
              className="w-full aspect-video object-cover group-hover:opacity-80 transition"
            />
            <div className="absolute bottom-2 right-2 bg-black/80 text-white text-xs px-2 py-1 rounded">
              {video.duration}
            </div>
          </div>
          <div className="p-4">
            <h3 className="text-white font-semibold mb-2 line-clamp-2">{video.title}</h3>
            <p className="text-gray-400 text-sm">{video.author}</p>
            <div className="flex items-center text-gray-500 text-xs mt-2 space-x-2">
              <span>{video.views} views</span>
              <span>•</span>
              <span>{video.uploadDate}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};