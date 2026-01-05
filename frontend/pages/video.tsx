import React from 'react';
import { VideoPlayer } from '../components/VideoPlayer';
import { Video } from '../types';

interface VideoPageProps {
  video: Video;
  suggestedVideos: Video[];
  onBack: () => void;
}

export const VideoPage: React.FC<VideoPageProps> = ({ video, suggestedVideos, onBack }) => {
  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      <button 
        onClick={onBack}
        className="text-gray-400 hover:text-white mb-4 transition"
      >
        ← Back to Home
      </button>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <VideoPlayer video={video} />
          <div className="mt-6 bg-gray-800 rounded-lg p-6">
            <h1 className="text-2xl font-bold text-white mb-4">{video.title}</h1>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-4">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full"></div>
                <div>
                  <p className="text-white font-semibold">{video.author}</p>
                  <p className="text-gray-400 text-sm">1.2M subscribers</p>
                </div>
                <button className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-full transition ml-4">
                  Subscribe
                </button>
              </div>
              <div className="flex space-x-2">
                <button className="bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-full transition">
                  👍 Like
                </button>
                <button className="bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-full transition">
                  Share
                </button>
              </div>
            </div>
            <div className="bg-gray-700 rounded-lg p-4">
              <p className="text-gray-300">
                {video.views} views • {video.uploadDate}
              </p>
              <p className="text-gray-300 mt-2">
                This is a sample video description. Learn about the latest web development 
                techniques and best practices.
              </p>
            </div>
          </div>
        </div>
        <div className="lg:col-span-1">
          <h3 className="text-white font-bold mb-4">Suggested Videos</h3>
          <div className="space-y-4">
            {suggestedVideos.map(v => (
              <div 
                key={v.id} 
                className="flex space-x-3 cursor-pointer hover:bg-gray-800 p-2 rounded-lg transition"
              >
                <img 
                  src={v.thumbnail} 
                  alt={v.title} 
                  className="w-40 aspect-video object-cover rounded" 
                />
                <div className="flex-1">
                  <h4 className="text-white text-sm font-semibold line-clamp-2 mb-1">
                    {v.title}
                  </h4>
                  <p className="text-gray-400 text-xs">{v.author}</p>
                  <p className="text-gray-500 text-xs">{v.views} views</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};