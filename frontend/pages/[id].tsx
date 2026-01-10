import React, { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { VideoPlayer } from "../components/VideoPlayer";
import { Reaction, Video } from "../types";
import { Navbar } from "../components/Navbar";
import {
  fetchVideoById,
  fetchAllVideos,
  getThumbnailUrl,
  likeVideo,
  getUserVideoReaction,
  unlikeVideo,
  incrementVideoViews,
} from "../lib/api";
import toast from "react-hot-toast";
import { useUserSession } from "../lib/session";

export default function VideoPage() {
  const router = useRouter();
  const { id } = router.query;
  const [video, setVideo] = useState<Video | null>(null);
  const [videoReaction, setVideoReaction] = useState<Reaction | null>(null);
  const [suggestedVideos, setSuggestedVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { user } = useUserSession();

  useEffect(() => {
    if (!id) return;

    const fetchVideo = async () => {
      try {
        setLoading(true);
        setError(null);
        // Fetch the specific video
        const videoData = await fetchVideoById(id as string);

        // ----- Fetch Reaction for THIS USER + VIDEO -----
        const videoReactionData = await getUserVideoReaction({
          user_id: user.id,
          video_id: videoData.id,
        });

        if (videoReactionData) {
          const mappedReaction: Reaction = {
            id: videoReactionData.id,
            userId: videoReactionData.userId,
            videoId: videoReactionData.videoId,
            reaction: Boolean(videoReactionData.reaction),
            createdAt: new Date(videoReactionData.createdAt),
          };

          setVideoReaction(mappedReaction);
        } else {
          setVideoReaction(null); // user hasn’t reacted yet
        }

        // Fetch all videos for suggested videos
        const allVideosData = await fetchAllVideos();
        const currentVideoData = allVideosData.find(
          (v: any) => v.id === videoData.id,
        );

        // Get current video
        const authorName =
          typeof currentVideoData.author === "string"
            ? currentVideoData.author
            : (currentVideoData.author?.username ??
              currentVideoData.author?.name ??
              `User ${currentVideoData.user_id}`);
        const mappedVideo: Video = {
          id: currentVideoData.id,
          title: currentVideoData.title,
          courseId: currentVideoData.course_id,
          description: currentVideoData.description,
          views: currentVideoData.views ?? 0,
          uploadDate: currentVideoData.created_at
            ? new Date(currentVideoData.created_at).toLocaleDateString()
            : "",
          authorName,
          streamUrl: `http://localhost:8000/api/videos/${currentVideoData.id}/stream`,
          filename: currentVideoData.filename,
          duration: currentVideoData.duration,
        };
        setVideo(mappedVideo);

        const getTime = (d?: string | null) => (d ? new Date(d).getTime() : 0);
        const mappedSuggested = allVideosData
          .filter((v: any) => v.course_id === videoData.course_id)
          .sort(
            (a: any, b: any) => getTime(b.created_at) - getTime(a.created_at),
          )
          .slice(0, 5)
          .map((v: any) => {
            const authorName =
              typeof v.author === "string"
                ? v.author
                : (v.author?.username ?? v.author?.name ?? `User ${v.user_id}`);
            return {
              id: v.id,
              title: v.title,
              courseId: v.course_id,
              description: v.description,
              views: v.views ?? 0,
              uploadDate: v.created_at
                ? new Date(v.created_at).toLocaleDateString()
                : "",
              authorName,
              streamUrl: `http://localhost:8000/api/videos/${v.id}/stream`,
              filename: v.filename,
              duration: v.duration,
            };
          });
        setSuggestedVideos(mappedSuggested);
      } catch (err) {
        setError(err instanceof Error ? err.message : "An error occurred");
        console.error("Error fetching video:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchVideo();
  }, [id, user?.id]);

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
          <div className="text-red-600 text-xl mb-4">
            {error || "Video not found"}
          </div>
          <button
            onClick={() => router.push("/")}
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
              <h1 className="text-2xl font-bold text-gray-900 mb-4">
                {video.title}
              </h1>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-4">
                  <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full"></div>
                  <div>
                    <p className="text-gray-900 font-semibold">
                      {video.authorName}
                    </p>
                  </div>
                </div>
                <div className="flex space-x-2">
                  {videoReaction && videoReaction.reaction ? (
                    <button
                      className="bg-blue-100 hover:bg-blue-200 text-gray-900 px-4 py-2 rounded-full transition"
                      onClick={async () => {
                        if (!user?.id) {
                          toast.error("Please sign in to unlike");
                          return;
                        }
                        try {
                          await unlikeVideo({ reaction_id: videoReaction.id });
                          setVideoReaction(null);
                        } catch (err) {
                          toast.error("Failed to unlike video");
                        }
                      }}
                    >
                      ♥️ Like
                    </button>
                  ) : (
                    <button
                      className="bg-gray-100 hover:bg-gray-200 text-gray-900 px-4 py-2 rounded-full transition"
                      onClick={async () => {
                        if (!user?.id) {
                          toast.error("Please sign in to like");
                          return;
                        }
                        try {
                          const videoReactionData = await likeVideo({
                            user_id: user.id,
                            video_id: video.id,
                          });
                          if (videoReactionData) {
                            const mappedReaction: Reaction = {
                              id: videoReactionData.id,
                              userId: videoReactionData.userId,
                              videoId: videoReactionData.videoId,
                              reaction: Boolean(videoReactionData.reaction),
                              createdAt: new Date(videoReactionData.createdAt),
                            };
                            setVideoReaction(mappedReaction);
                          }
                        } catch (err) {
                          toast.error("Failed to like video");
                        }
                      }}
                    >
                      ♥️ Like
                    </button>
                  )}
                  <button
                    className="bg-gray-100 hover:bg-gray-200 text-gray-900 px-4 py-2 rounded-full transition"
                    onClick={() => {
                      navigator.clipboard
                        .writeText(window.location.href)
                        .then(() => toast.success("URL kopiert!"))
                        .catch(() =>
                          toast.error("URL kopieren fehlgeschlagen"),
                        );
                    }}
                  >
                    Teilen
                  </button>
                </div>
              </div>
              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-gray-700">
                  {video.views} Aufruf{video.views === 1 ? "" : "e"} •{" "}
                  {video.uploadDate}
                </p>
                <p className="text-gray-700 mt-2">{video.description}</p>
              </div>
            </div>
          </div>
          <div className="lg:col-span-1">
            <h3 className="text-lg font-bold text-gray-900 mb-4">
              Suggested Videos
            </h3>
            <div className="space-y-4">
              {suggestedVideos.map((suggVideo) => {
                const isCurrent = video?.id === suggVideo.id;
                return isCurrent ? (
                  <div
                    key={suggVideo.id}
                    aria-current="true"
                    className="w-full text-left group bg-gray-100 cursor-default transition"
                  >
                    <div className="flex gap-3 opacity-90">
                      <img
                        src={getThumbnailUrl(suggVideo.id)}
                        alt={suggVideo.title}
                        className="w-24 h-16 rounded object-cover"
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = "/thumbnail-placeholder.svg";
                          e.currentTarget.classList.remove("object-cover");
                          e.currentTarget.classList.add(
                            "object-contain",
                            "bg-gray-100",
                          );
                        }}
                      />
                      <div className="flex-1 min-w-0 mt-1">
                        <h4 className="text-gray-900 font-semibold text-sm transition line-clamp-2">
                          {suggVideo.title}
                        </h4>
                        <p className="text-gray-600 text-xs">
                          {suggVideo.authorName}
                        </p>
                        <p className="text-gray-600 text-xs">
                          {suggVideo.views} Aufruf
                          {suggVideo.views === 1 ? "" : "e"} •{" "}
                          {suggVideo.uploadDate}
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <button
                    key={suggVideo.id}
                    onClick={() => {
                      router.push(`/${suggVideo.id}`);
                      incrementVideoViews({ video_id: suggVideo.id });
                    }}
                    className="w-full text-left group cursor-pointer hover:opacity-80 transition"
                  >
                    <div className="flex gap-3">
                      <img
                        src={getThumbnailUrl(suggVideo.id)}
                        alt={suggVideo.title}
                        className="w-24 h-16 rounded object-cover"
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = "/thumbnail-placeholder.svg";
                          e.currentTarget.classList.remove("object-cover");
                          e.currentTarget.classList.add(
                            "object-contain",
                            "bg-gray-100",
                          );
                        }}
                      />
                      <div className="flex-1 min-w-0 mt-1">
                        <h4 className="text-gray-900 font-semibold text-sm group-hover:text-blue-600 transition line-clamp-2">
                          {suggVideo.title}
                        </h4>
                        <p className="text-gray-600 text-xs">
                          {suggVideo.authorName}
                        </p>
                        <p className="text-gray-600 text-xs">
                          {suggVideo.views} Aufruf
                          {suggVideo.views === 1 ? "" : "e"} •{" "}
                          {suggVideo.uploadDate}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
