
import React, { useState, useEffect } from 'react';
import { Navbar } from '../components/Navbar';
import { VideoDashboard } from '../components/VideoDashboard';
import { Video } from '../types';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { fetchCourses, fetchCourseVideos, type CourseResponse } from '../lib/api';
import { useUserSession } from '../lib/session';

export default function Home() {
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const { user } = useUserSession();

  const loadCourses = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await fetchCourses(user?.role === 'professor' ? user.id : undefined);
      setCourses(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
      console.error('Error fetching courses:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCourses();
  }, [user?.id, user?.role]);

  const handleVideoSelect = (video: Video) => {
    router.push(`/${video.id}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex items-center justify-center mt-20">
          <div className="text-gray-700 text-xl">Loading courses...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      {error && (
        <div className="bg-red-500 text-white px-4 py-3 text-center">
          {error}
        </div>
      )}
      
      <div className="max-w-7xl mx-auto px-6 py-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Courses</h2>
        {courses.length === 0 ? (
          <div className="text-gray-600">No courses available</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {courses.map(c => (
              <Link
                key={c.id}
                className="bg-white rounded-lg p-5 shadow hover:shadow-lg transition text-left border border-gray-200"
                href={`/courses/${c.id}`}
              >
                <div className="text-lg font-semibold text-gray-900">{c.name}</div>
                <div className="text-sm text-gray-600 mt-1">Professor: {c.professor.username}</div>
                {c.description && (
                  <div className="text-gray-700 mt-2 line-clamp-3">{c.description}</div>
                )}
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
