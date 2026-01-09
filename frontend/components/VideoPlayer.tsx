import React, { useState, useRef, useEffect } from "react";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Settings,
  SkipBack,
  SkipForward,
} from "lucide-react";
import { Video } from "../types";
import { getThumbnailUrl } from "../lib/api";

interface VideoPlayerProps {
  video: Video;
}

export const VideoPlayer: React.FC<VideoPlayerProps> = ({ video }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [volume, setVolume] = useState(100);
  const [showControls, setShowControls] = useState(true);
  const [videoError, setVideoError] = useState<string | null>(null);
  const controlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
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
        setProgress((prev) => Math.min(prev + 0.1, 100));
      }
    }, 100);
    return () => clearInterval(interval);
  }, [isPlaying, progress]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;

    const handleError = () => {
      const code = el.error?.code;
      if (code === 1) {
        // MEDIA_ERR_ABORTED: user-initiated seek/abort — ignore
        return;
      }
      setVideoError("Playback error. Please try again.");
    };

    const handlePlayPromise = () => {
      const p = el.play();
      if (p && typeof p.then === "function") {
        p.catch((err) => {
          if (err?.name === "AbortError") return; // benign
          // Do not surface autoplay-related NotAllowedError as fatal
          if (err?.name === "NotAllowedError") return;
          setVideoError("Playback error. Please click play to retry.");
        });
      }
    };

    el.addEventListener("error", handleError);
    el.addEventListener("canplay", handlePlayPromise, { once: true });
    return () => {
      el.removeEventListener("error", handleError);
      el.removeEventListener("canplay", handlePlayPromise);
    };
  }, [video.id]);

  // Suppress dev overlay for benign media AbortError from rapid seeking
  useEffect(() => {
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      const reason: any = event.reason;
      const msg = String(reason?.message || "");
      if (
        (reason?.name === "AbortError" || reason?.code === 20) &&
        msg.includes("media resource")
      ) {
        event.preventDefault();
      }
    };
    window.addEventListener("unhandledrejection", handleUnhandledRejection);
    return () =>
      window.removeEventListener(
        "unhandledrejection",
        handleUnhandledRejection,
      );
  }, []);

  const guessMimeType = (filename?: string) => {
    if (!filename) return undefined;
    const lower = filename.toLowerCase();
    if (lower.endsWith(".mp4")) return "video/mp4";
    if (lower.endsWith(".webm")) return "video/webm";
    if (lower.endsWith(".ogg") || lower.endsWith(".ogv")) return "video/ogg";
    if (lower.endsWith(".mov")) return "video/quicktime";
    return undefined;
  };

  return (
    <div
      className="relative bg-white rounded-lg shadow overflow-hidden group"
      onMouseMove={handleMouseMove}
    >
      <div className="aspect-video bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center relative">
        {video?.streamUrl ? (
          <video
            key={video.id}
            controls
            preload="metadata"
            playsInline
            crossOrigin="anonymous"
            poster={getThumbnailUrl(video.id)}
            className="w-full h-full object-contain bg-black"
            ref={videoRef}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onError={(e) => {
              const el = e.currentTarget as HTMLVideoElement;
              const code = el.error?.code;
              // 1 = MEDIA_ERR_ABORTED (user initiated) — ignore
              if (code === 1) return;
              setVideoError("Playback error. Please try again.");
            }}
            onAbort={() => {
              // Ignore user-initiated aborts during rapid seeking
              // Do not surface as an application error
            }}
          >
            <source
              src={video.streamUrl}
              type={guessMimeType(video.filename)}
              onError={(e) => {
                // Some browsers fire error on <source>; rely on <video> for details
                // Do not throw; let <video> onError handle non-abort errors
              }}
            />
          </video>
        ) : (
          <div className="text-center">
            <div className="text-gray-600 mb-4">Video Preview</div>
            <div className="text-6xl text-gray-400 mb-2">▶</div>
            <div className="text-gray-700">
              {video?.title || "Sample Video"}
            </div>
          </div>
        )}
        {videoError && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="bg-black/60 text-white px-4 py-2 rounded">
              {videoError}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
