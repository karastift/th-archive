import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, Volume2, VolumeX, Maximize, Settings, SkipBack, SkipForward } from 'lucide-react';
import { Video } from '../types';
import { getThumbnailUrl } from '../lib/api';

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

  const guessMimeType = (filename?: string) => {
    if (!filename) return undefined;
    const lower = filename.toLowerCase();
    if (lower.endsWith('.mp4')) return 'video/mp4';
    if (lower.endsWith('.webm')) return 'video/webm';
    if (lower.endsWith('.ogg') || lower.endsWith('.ogv')) return 'video/ogg';
    if (lower.endsWith('.mov')) return 'video/quicktime';
    return undefined;
  };

  return (
    <div className="relative bg-white rounded-lg shadow overflow-hidden group" onMouseMove={handleMouseMove}>
      <div className="aspect-video bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center">
        {video?.streamUrl ? (
          <video
            key={video.id}
            controls
            preload="metadata"
            playsInline
            crossOrigin="anonymous"
            poster={getThumbnailUrl(video.id)}
            className="w-full h-full object-contain bg-black"
          >
            <source src={video.streamUrl} type={guessMimeType(video.filename)} />
          </video>
        ) : (
          <div className="text-center">
            <div className="text-gray-600 mb-4">Video Preview</div>
            <div className="text-6xl text-gray-400 mb-2">▶</div>
            <div className="text-gray-700">{video?.title || "Sample Video"}</div>
          </div>
        )}
      </div>



    </div>
  );
};