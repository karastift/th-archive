import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/router";
import { Navbar } from "../../components/Navbar";
import { VideoList } from "../../components/VideoList";
import {
  fetchCourseVideos,
  fetchCourseById,
  type CourseResponse,
  incrementVideoViews,
} from "../../lib/api";
import Link from "next/link";
import { Video } from "../../types";
import { ArrowLeftIcon } from "lucide-react";

export default function CoursePage() {
  const router = useRouter();
  const { id } = router.query;
  const courseId = useMemo(() => {
    const raw = Array.isArray(id) ? id[0] : id;
    return raw ? Number(raw) : undefined;
  }, [id]);

  const [course, setCourse] = useState<CourseResponse | null>(null);
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!courseId) return;
    const load = async () => {
      try {
        setLoading(true);
        setError(null);
        const [courseResp, videosResp] = await Promise.all([
          fetchCourseById(courseId),
          fetchCourseVideos(courseId),
        ]);
        setCourse(courseResp);
        const mapped = videosResp.map((v: any) => {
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
        setVideos(mapped);
      } catch (err) {
        setError(err instanceof Error ? err.message : "An error occurred");
        console.error("Error loading course/videos:", err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [courseId]);

  const handleVideoSelect = (video: Video) => {
    incrementVideoViews({ video_id: video.id });
    router.push(`/${video.id}`);
  };

  if (!courseId) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex items-center justify-center mt-20">
          <div className="text-gray-700 text-xl">Invalid course id</div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex items-center justify-center mt-20">
          <div className="text-gray-700 text-xl">Loading course...</div>
        </div>
      </div>
    );
  }
  console.log(videos);

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="flex mb-6">
          <Link
            href="/"
            className="bg-gray-100 hover:bg-gray-200 text-gray-900 p-2 rounded-lg transition"
          >
            <ArrowLeftIcon className="h-5 w-5" />
          </Link>
          <h2 className="text-2xl font-bold text-gray-900 ml-4">
            {course ? course.name : `Course #${courseId}`}
          </h2>
        </div>
        {error && (
          <div className="bg-red-500 text-white px-4 py-3 text-center mb-4">
            {error}
          </div>
        )}
        {videos.length === 0 ? (
          <div className="flex mt-2">
            <div className="text-gray-700 text-xl">
              Es sind noch keine Videos in diesem Kurs vorhanden
            </div>
          </div>
        ) : (
          <VideoList videos={videos} onVideoSelect={handleVideoSelect} />
        )}
      </div>
    </div>
  );
}
