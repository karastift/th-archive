import React, { useState } from "react";
import { useRouter } from "next/router";
import toast from "react-hot-toast";
import { Navbar } from "../../components/Navbar";
import { createCourse } from "../../lib/api";
import { useUserSession } from "../../lib/session";

export default function NewCoursePage() {
  const router = useRouter();
  const { user } = useUserSession();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id || user.role !== "professor") {
      toast.error("Only professors can create courses");
      return;
    }
    if (!name.trim()) {
      toast.error("Course name is required");
      return;
    }
    try {
      setSubmitting(true);
      const created = await createCourse({
        name: name.trim(),
        description: description.trim() || null,
        professor_id: user.id,
      });
      toast.success("Course created");
      // After creating, go back to upload page where the dropdown will refresh
      router.push("/upload");
    } catch (err) {
      console.error(err);
      toast.error("Failed to create course");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-md mx-auto px-6 py-10">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Create Course</h1>
        <form
          onSubmit={onSubmit}
          className="bg-white rounded-lg shadow p-6 space-y-4"
        >
          <div>
            <label className="block text-gray-700 mb-2">Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-gray-100 text-gray-900 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Enter course name"
            />
          </div>
          <div>
            <label className="block text-gray-700 mb-2">
              Description (optional)
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-gray-100 text-gray-900 rounded-lg px-4 py-2 h-28 focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Enter description"
            />
          </div>
          <div className="flex items-center justify-end space-x-3">
            <button
              type="button"
              className="px-4 py-2 rounded-lg bg-gray-200 text-gray-900 hover:bg-gray-300 transition"
              onClick={() => router.back()}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 transition"
            >
              {submitting ? "Creating..." : "Create"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
