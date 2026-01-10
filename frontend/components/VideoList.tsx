import React from "react";
import { Video } from "../types";
import { getThumbnailUrl } from "../lib/api";

interface VideoListProps {
  videos: Video[];
  onVideoSelect: (video: Video) => void;
}

export const VideoList: React.FC<VideoListProps> = ({
  videos,
  onVideoSelect,
}) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
      {videos.map((video) => (
        <div
          key={video.id}
          onClick={() => onVideoSelect(video)}
          className="bg-white rounded-lg overflow-hidden hover:shadow-lg transition cursor-pointer group"
        >
          <div className="relative">
            <img
              src={getThumbnailUrl(video.id)}
              alt={video.title}
              className="w-full aspect-video object-cover group-hover:opacity-80 transition"
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = "/thumbnail-placeholder.svg";
                e.currentTarget.classList.remove("object-cover");
                e.currentTarget.classList.add("object-contain", "bg-gray-100");
              }}
            />
            <div className="absolute bottom-2 right-2 bg-black/60 text-white text-xs px-2 py-1 rounded">
              {video.duration}
            </div>
          </div>
          <div className="p-4">
            <h3 className="text-gray-900 font-semibold mb-2 line-clamp-2">
              {video.title}
            </h3>
            <p className="text-gray-600 text-sm">@{video.authorName}</p>
            <div className="flex items-center text-gray-500 text-xs mt-2 space-x-2">
              <span>
                {video.views} Aufruf{video.views === 1 ? "" : "e"}
              </span>
              <span>•</span>
              <span>{video.uploadDate}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};
