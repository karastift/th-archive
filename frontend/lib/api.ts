// Centralized API functions for video-related endpoints

export interface VideoResponse {
  id: number;
  user_id: number;
  title: string;
  description?: string | null;
  filename: string;
  preview_filename?: string | null;
  created_at: string; // ISO string from backend
  views: number;
  author: any; // UserPublic shape (unknown fields here)
}
const API_BASE_URL = 'http://localhost:8000';
const VIDEOS_BASE = `${API_BASE_URL}/api/videos`;

export async function fetchAllVideos(): Promise<VideoResponse[]> {
  const response = await fetch(`${VIDEOS_BASE}/`);
  if (!response.ok) throw new Error('Failed to fetch videos');
  return response.json();
}

export async function fetchVideoById(id: string | number): Promise<VideoResponse> {
  const response = await fetch(`${VIDEOS_BASE}/${id}`);
  if (!response.ok) throw new Error('Failed to fetch video');
  return response.json();
}

export async function fetchUserVideos(userId: string | number): Promise<VideoResponse[]> {
  const response = await fetch(`${VIDEOS_BASE}/?user_id=${userId}`);
  if (!response.ok) throw new Error('Failed to fetch user videos');
  return response.json();
}

export async function uploadVideo(formData: FormData): Promise<VideoResponse> {
  const response = await fetch(`${VIDEOS_BASE}/upload`, {
    method: 'POST',
    body: formData,
  });
  if (!response.ok) throw new Error('Failed to upload video');
  return response.json();
}

export function getThumbnailUrl(videoId: number) {
  return `${VIDEOS_BASE}/${videoId}/thumbnail`;
}