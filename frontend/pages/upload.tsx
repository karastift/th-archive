import React, { useState } from 'react';
import { Upload } from 'lucide-react';

export const UploadPage: React.FC = () => {
  const [dragActive, setDragActive] = useState(false);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <div className="max-w-4xl mx-auto px-6 py-8">
      <h2 className="text-3xl font-bold text-white mb-8">Upload Video</h2>
      <div 
        className={`border-2 border-dashed rounded-lg p-12 text-center transition ${
          dragActive ? 'border-blue-500 bg-blue-500/10' : 'border-gray-600 hover:border-gray-500'
        }`}
        onDragEnter={() => setDragActive(true)}
        onDragLeave={() => setDragActive(false)}
        onDragOver={handleDrag}
        onDrop={(e) => { handleDrag(e); setDragActive(false); }}
      >
        <Upload className="mx-auto text-gray-400 mb-4" size={48} />
        <p className="text-white text-lg mb-2">Drag and drop video files to upload</p>
        <p className="text-gray-400 mb-4">Your videos will be private until you publish them</p>
        <button className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg transition">
          Select Files
        </button>
      </div>
      <div className="mt-8 bg-gray-800 rounded-lg p-6">
        <h3 className="text-white font-semibold mb-4">Video Details</h3>
        <div className="space-y-4">
          <div>
            <label className="text-gray-300 block mb-2">Title</label>
            <input 
              type="text" 
              className="w-full bg-gray-700 text-white rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" 
            />
          </div>
          <div>
            <label className="text-gray-300 block mb-2">Description</label>
            <textarea 
              className="w-full bg-gray-700 text-white rounded-lg px-4 py-2 h-32 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>
    </div>
  );
};