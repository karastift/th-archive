import React, { useState, useRef } from 'react';
import { Upload } from 'lucide-react';
import { Navbar } from '../components/Navbar';

export default function UploadPage() {
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [title, setTitle] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [uploading, setUploading] = useState<boolean>(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-4xl mx-auto px-6 py-8">
      <h2 className="text-3xl font-bold text-gray-900 mb-8">Upload Video</h2>
      <div 
        className={`border-2 border-dashed rounded-lg p-12 text-center transition ${
          dragActive ? 'border-blue-500 bg-blue-500/10' : 'border-gray-300 hover:border-gray-400'
        }`}
        onDragEnter={() => setDragActive(true)}
        onDragLeave={() => setDragActive(false)}
        onDragOver={handleDrag}
        onDrop={(e) => { handleDrag(e); setDragActive(false); }}
      >
        <Upload className="mx-auto text-gray-400 mb-4" size={48} />
        <p className="text-gray-700 text-lg mb-2">Drag and drop video files to upload</p>
        <p className="text-gray-600 mb-4">Your videos will be private until you publish them</p>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg transition"
        >
          Dateien Auswählen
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
            setUploading(true);
            setMessage(null);

            const API_BASE = 'http://localhost:8000/api/videos';
            const userId = 1; // TODO: replace with real auth user id

            try {
              for (let i = 0; i < files.length; i++) {
                const file = files[i];
                const formData = new FormData();
                formData.append('file', file);
                formData.append('title', title || file.name);
                formData.append('description', description || '');
                formData.append('user_id', userId.toString());

                const res = await fetch(`${API_BASE}/upload/`, {
                  method: 'POST',
                  body: formData,
                });

                if (!res.ok) {
                  const errText = await res.text();
                  throw new Error(errText || 'Upload failed');
                }

                const data = await res.json();
                console.log('Uploaded video:', data);
              }

              setMessage('Upload successful');
            } catch (err) {
              console.error('Upload error:', err);
              setMessage('Upload failed');
            } finally {
              setUploading(false);
            }
          }}
        />
      </div>
      <div className="mt-8 bg-white rounded-lg p-6 shadow">
        <h3 className="text-gray-900 font-semibold mb-4">Video Details</h3>
        <div className="space-y-4">
          <div>
            <label className="text-gray-700 block mb-2">Title</label>
            <input 
              type="text" 
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-gray-100 text-gray-900 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" 
            />
          </div>
          <div>
            <label className="text-gray-700 block mb-2">Description</label>
            <textarea 
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-gray-100 text-gray-900 rounded-lg px-4 py-2 h-32 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          {message && (
            <div className="text-sm text-gray-700">{message}</div>
          )}
          {uploading && (
            <div className="text-sm text-blue-600">Uploading...</div>
          )}
        </div>
      </div>
    </div>
    </div>
  );
}