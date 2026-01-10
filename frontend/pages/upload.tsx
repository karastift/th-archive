import React, { useState, useRef, useEffect } from "react";
import { Upload } from "lucide-react";
import { useRouter } from "next/router";
import toast from "react-hot-toast";
import { Navbar } from "../components/Navbar";
import { uploadVideo, fetchCourses, type CourseResponse } from "../lib/api";
import { useUserSession } from "../lib/session";

export default function UploadPage() {
  const router = useRouter();
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewInputRef = useRef<HTMLInputElement | null>(null);
  const [title, setTitle] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [previewFile, setPreviewFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState<boolean>(false);
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<number | "">("");
  const { user } = useUserSession();

  useEffect(() => {
    // Reset course selection when user changes
    setSelectedCourseId("");
    // If a user is selected, filter courses by that professor; otherwise fetch all
    fetchCourses(user?.id)
      .then((cs) =>
        setCourses(
          [...cs].sort((a, b) => {
            // sort by semester ascending
            return (a.semester ?? 0) - (b.semester ?? 0);
          }),
        ),
      )
      .catch((err) => {
        console.error("Failed to load courses", err);
        toast.error("Failed to load courses");
      });
  }, [user?.id]);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-4xl mx-auto px-6 py-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-8">
          Video hochladen
        </h2>
        <div className="mt-4 bg-white rounded-lg p-6 shadow">
          <div className="space-y-4">
            <div>
              <label className="text-gray-700 block mb-2">Kurs</label>
              <select
                value={selectedCourseId}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === "__create__") {
                    setSelectedCourseId("");
                    router.push("/courses/new");
                    return;
                  }
                  setSelectedCourseId(val ? Number(val) : "");
                }}
                className="w-full bg-gray-100 text-gray-900 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Wähle einen Kurs aus</option>
                {user?.role === "professor" && (
                  <option value="__create__">+ Neuen Kurs erstellen…</option>
                )}
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-gray-700 block mb-2">Titel</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-gray-100 text-gray-900 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="text-gray-700 block mb-2">Beschreibung</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-gray-100 text-gray-900 rounded-lg px-4 py-2 h-32 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="text-gray-700 block mb-2">
                Thumbnail (optional)
              </label>
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => previewInputRef.current?.click()}
                  className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg transition"
                >
                  Thumbnail auswählen
                </button>
                <span className="text-gray-600">
                  {previewFile ? previewFile.name : "Kein Thumbnail ausgewählt"}
                </span>
              </div>
              <input
                ref={previewInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setPreviewFile(file);
                  }
                }}
              />
            </div>
            {uploading && (
              <div className="text-sm text-blue-600">Hochladen...</div>
            )}
          </div>
        </div>
        <div
          className={`mt-8 border-2 border-dashed rounded-lg p-12 text-center transition ${
            dragActive
              ? "border-blue-500 bg-blue-500/10"
              : "border-gray-300 hover:border-gray-400"
          }`}
          onDragEnter={() => setDragActive(true)}
          onDragLeave={() => setDragActive(false)}
          onDragOver={handleDrag}
          onDrop={(e) => {
            handleDrag(e);
            setDragActive(false);
          }}
        >
          <Upload className="mx-auto text-gray-400 mb-4" size={48} />
          <p className="text-gray-700 text-lg mb-2">
            Videodatei per Drag and Drop hochladen
          </p>
          <p className="text-gray-600 mb-4">
            Deine Videos sind nur für Kursteilnehmer einsehbar
          </p>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg transition"
          >
            Datei Auswählen
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="video/*"
            multiple
            className="hidden"
            onChange={async (e) => {
              const files = e.target.files;
              if (!files || files.length === 0) return;
              if (!selectedCourseId) {
                toast.error("Bitte wähle erstmal einen Kurs aus");
                return;
              }
              if (!user?.id) {
                toast.error(
                  "Bitte wähle einen Nutzer aus um etwas hochzuladen",
                );
                return;
              }
              setUploading(true);

              try {
                for (let i = 0; i < files.length; i++) {
                  const file = files[i];
                  const formData = new FormData();
                  formData.append("file", file);
                  formData.append("title", title || file.name);
                  formData.append("description", description || "");
                  formData.append("user_id", user.id.toString());
                  formData.append("course_id", selectedCourseId.toString());
                  if (previewFile) {
                    formData.append("preview", previewFile);
                  }
                  await uploadVideo(formData);
                }
                toast.success("Upload successful");
                setTimeout(() => router.push("/"), 2000);
              } catch (err) {
                console.error("Upload error:", err);
                toast.error("Upload failed");
              } finally {
                setUploading(false);
              }
            }}
          />
        </div>
      </div>
    </div>
  );
}
