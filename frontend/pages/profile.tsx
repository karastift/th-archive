import React, { useState, useEffect, useMemo } from "react";
import { Video } from "../types";
import { Navbar } from "../components/Navbar";
import { useRouter } from "next/router";
import {
  fetchUserVideos,
  getThumbnailUrl,
  fetchCourses,
  VIDEOS_BASE,
} from "../lib/api";
import { useUserSession } from "../lib/session";
import Link from "next/link";

export default function ProfilePage() {
  const [userVideos, setUserVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const { user } = useUserSession();
  const [coursesCount, setCoursesCount] = useState<number | null>(null);

  const userInitials = useMemo(() => {
    if (!user?.username) return "";
    const parts = user.username.trim().split(/\s+/);
    const first = parts[0]?.[0] ?? "";
    const second = parts.length > 1 ? (parts[1]?.[0] ?? "") : "";
    return (
      (first + second).toUpperCase() || user.username.slice(0, 2).toUpperCase()
    );
  }, [user?.username]);

  useEffect(() => {
    const getUserVideos = async () => {
      try {
        if (!user?.id) return;
        const data = await fetchUserVideos(user.id);
        const mapped = data.map((v: any) => {
          const authorName =
            typeof v.author === "string"
              ? v.author
              : (v.author?.username ?? v.author?.name ?? `User ${v.user_id}`);
          return {
            id: v.id,
            title: v.title,
            thumbnail: `${VIDEOS_BASE}/${v.id}/stream`,
            description: v.description,
            views: v.views ?? 0,
            uploadDate: v.created_at
              ? new Date(v.created_at).toLocaleDateString()
              : "",
            authorName,
            streamUrl: `${VIDEOS_BASE}/${v.id}/stream`,
            filename: v.filename,
            duration: v.duration,
            courseId: v.course_id,
          };
        });
        setUserVideos(mapped);
      } catch (err) {
        console.error("Error fetching user videos:", err);
      } finally {
        setLoading(false);
      }
    };
    getUserVideos();
  }, [user?.id]);

  useEffect(() => {
    const loadCourses = async () => {
      if (user?.role !== "professor" || !user?.id) {
        setCoursesCount(null);
        return;
      }
      try {
        const courses = await fetchCourses(user.id);
        setCoursesCount(courses.length);
      } catch {
        setCoursesCount(null);
      }
    };
    loadCourses();
  }, [user?.id, user?.role]);

  const handleVideoClick = (videoId: number) => {
    router.push(`/${videoId}`);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-5xl mx-auto px-6 py-8">
        <div className="bg-white rounded-lg p-8 mb-8 shadow">
          <div className="flex items-start space-x-6">
            <div className="w-24 h-24 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white text-3xl font-bold">
              {userInitials}
            </div>
            <div className="flex-1">
              <h2 className="text-3xl font-bold text-gray-900 mb-1">
                {user?.username ?? "Unknown User"}
              </h2>
              <div className="flex items-center gap-3 text-gray-600 mb-3">
                <span>@{user?.username ?? "unknown"}</span>
                <span>•</span>
                <span className="inline-flex items-center px-2 py-0.5 rounded bg-gray-100 text-gray-800 text-sm">
                  {user?.role ?? "role"}
                </span>
                {typeof coursesCount === "number" && (
                  <>
                    <span>•</span>
                    <span>
                      {coursesCount} Kurs{coursesCount === 1 ? "" : "e"}
                    </span>
                  </>
                )}
                {userVideos.length >= 0 && (
                  <>
                    <span>•</span>
                    <span>
                      {userVideos.length} Video
                      {userVideos.length === 1 ? "" : "s"}
                    </span>
                  </>
                )}
              </div>
              <p className="text-gray-700">{user?.description}</p>
            </div>
            <Link
              href="/users/edit"
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg transition"
              title="Create user"
            >
              <span>Profil bearbeiten</span>
            </Link>
          </div>
        </div>
        <div className="bg-white rounded-lg p-6 shadow">
          <h3 className="text-xl font-bold text-gray-900 mb-4">Deine Videos</h3>
          {loading ? (
            <div className="text-gray-600">Videos laden...</div>
          ) : !user?.id ? (
            <div className="text-gray-600">
              Bitte wähle oben rechts einen Nutzer aus um deine Videos zu sehen.
            </div>
          ) : userVideos.length === 0 ? (
            <div className="text-gray-600">Keine Videos vorhanden.</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {userVideos.map((video) => (
                <button
                  key={video.id}
                  onClick={() => handleVideoClick(video.id)}
                  className="bg-white rounded-lg overflow-hidden shadow hover:shadow-lg transition text-left"
                >
                  <img
                    src={getThumbnailUrl(video.id)}
                    alt={video.title}
                    className="w-full aspect-video object-cover"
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
                  <div className="p-4">
                    <h4 className="text-gray-900 font-semibold mb-2">
                      {video.title}
                    </h4>
                    <p className="text-gray-600 text-sm">
                      {video.views} Aufruf{video.views === 1 ? "" : "e"} •{" "}
                      {video.uploadDate}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
