import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, Volume2, VolumeX, Maximize, Settings, SkipBack, SkipForward } from 'lucide-react';
import { Video } from '../types';

interface VideoPlayerProps {
  video: Video;
}

export const VideoPlayer: React.FC<VideoPlayerProps> = ({ video }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [volume, setVolume] = useState(100);
  const [showControls, setShowControls] = useState(true);
  const controlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handlePlayPause = () => {
    setIsPlaying(!isPlaying);
  };

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const pos = (e.clientX - rect.left) / rect.width;
    setProgress(pos * 100);
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setVolume(Number(e.target.value));
  };

  const handleMouseMove = () => {
    setShowControls(true);
    if (controlsTimeoutRef.current) {
      clearTimeout(controlsTimeoutRef.current);
    }
    controlsTimeoutRef.current = setTimeout(() => {
      if (isPlaying) setShowControls(false);
    }, 3000);
  };

  useEffect(() => {
    const interval = setInterval(() => {
      if (isPlaying && progress < 100) {
        setProgress(prev => Math.min(prev + 0.1, 100));
      }
    }, 100);
    return () => clearInterval(interval);
  }, [isPlaying, progress]);

  return (
    <div className="relative bg-black rounded-lg overflow-hidden group" onMouseMove={handleMouseMove}>
      <div className="aspect-video bg-gradient-to-br from-gray-800 to-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="text-gray-400 mb-4">Video Preview</div>
          <div className="text-6xl text-gray-600 mb-2">▶</div>
          <div className="text-gray-500">{video?.title || "Sample Video"}</div>
        </div>
      </div>

      <div className={`absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 to-transparent p-6 transition-opacity ${
        showControls ? 'opacity-100' : 'opacity-0'
      }`}>
        <div 
          className="w-full h-1.5 bg-gray-600 rounded-full mb-4 cursor-pointer hover:h-2 transition-all"
          onClick={handleProgressClick}
        >
          <div 
            className="h-full bg-blue-600 rounded-full relative"
            style={{ width: `${progress}%` }}
          >
            <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 bg-blue-500 rounded-full"></div>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <button 
              onClick={handlePlayPause}
              className="text-white hover:text-blue-400 transition"
            >
              {isPlaying ? <Pause size={24} /> : <Play size={24} />}
            </button>
            <button className="text-white hover:text-blue-400 transition">
              <SkipBack size={20} />
            </button>
            <button className="text-white hover:text-blue-400 transition">
              <SkipForward size={20} />
            </button>
            <div className="flex items-center space-x-2">
              <button 
                onClick={() => setIsMuted(!isMuted)}
                className="text-white hover:text-blue-400 transition"
              >
                {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
              </button>
              <input 
                type="range" 
                min="0" 
                max="100" 
                value={isMuted ? 0 : volume}
                onChange={handleVolumeChange}
                className="w-20 h-1 accent-blue-600"
              />
            </div>
            <span className="text-white text-sm">
              {formatTime(progress * 7.54)} / {formatTime(754)}
            </span>
          </div>
          <div className="flex items-center space-x-4">
            <button className="text-white hover:text-blue-400 transition">
              <Settings size={20} />
            </button>
            <button className="text-white hover:text-blue-400 transition">
              <Maximize size={20} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};