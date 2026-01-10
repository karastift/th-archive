export interface VideoResponse {
  id: number;
  user_id: number;
  course_id: number;
  title: string;
  description: string;
  filename: string;
  preview_filename?: string | null;
  created_at: string; // ISO string from backend
  views: number;
  author: any; // UserPublic shape (unknown fields here)
  duration: string;
}
const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE!;

export const VIDEOS_BASE = `${API_BASE_URL}/videos`;
const COURSES_BASE = `${API_BASE_URL}/courses`;
const USERS_BASE = `${API_BASE_URL}/users`;
const REACTIONS_BASE = `${API_BASE_URL}/reactions`;

export interface CourseResponse {
  id: number;
  name: string;
  description: string;
  professor: {
    id: number;
    username: string;
  };
  semester: number;
}

export async function fetchAllVideos(): Promise<VideoResponse[]> {
  const response = await fetch(`${VIDEOS_BASE}/`);
  if (!response.ok) throw new Error("Failed to fetch videos");
  return response.json();
}

export async function fetchVideoById(
  id: string | number,
): Promise<VideoResponse> {
  const response = await fetch(`${VIDEOS_BASE}/${id}`);
  if (!response.ok) throw new Error("Failed to fetch video");
  return response.json();
}

export async function incrementVideoViews(input: { video_id: number }) {
  const response = await fetch(`${VIDEOS_BASE}/${input.video_id}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
  });
  if (!response.ok) throw new Error("Failed to increment video view count");
  return null;
}

export async function fetchUserVideos(
  userId: string | number,
): Promise<VideoResponse[]> {
  const response = await fetch(`${VIDEOS_BASE}/?user_id=${userId}`);
  if (!response.ok) throw new Error("Failed to fetch user videos");
  return response.json();
}

export async function fetchCourseVideos(
  courseId: string | number,
): Promise<VideoResponse[]> {
  const response = await fetch(`${VIDEOS_BASE}/?course_id=${courseId}`);
  if (!response.ok) throw new Error("Failed to fetch course videos");
  return response.json();
}

export async function uploadVideo(formData: FormData): Promise<VideoResponse> {
  const response = await fetch(`${VIDEOS_BASE}/upload`, {
    method: "POST",
    body: formData,
  });
  if (!response.ok) throw new Error("Failed to upload video");
  return response.json();
}

export function getThumbnailUrl(videoId: number) {
  return `${VIDEOS_BASE}/${videoId}/thumbnail`;
}

export async function fetchCourses(
  professorId?: number,
): Promise<CourseResponse[]> {
  const url = professorId
    ? `${COURSES_BASE}/?professor_id=${encodeURIComponent(professorId)}`
    : `${COURSES_BASE}/`;
  const response = await fetch(url);
  if (!response.ok) throw new Error("Failed to fetch courses");
  return response.json();
}

export async function createCourse(input: {
  name: string;
  description: string;
  professor_id: number;
  semester: number;
}): Promise<CourseResponse> {
  console.log(input);
  const response = await fetch(`${COURSES_BASE}/create`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw new Error("Failed to create course");
  return response.json();
}

export async function fetchCourseById(
  courseId: number,
): Promise<CourseResponse | null> {
  // Try direct endpoint first, fallback to listing
  try {
    const direct = await fetch(`${COURSES_BASE}/${courseId}`);
    if (direct.ok) {
      return direct.json();
    }
  } catch {}
  try {
    const list = await fetchCourses();
    return list.find((c) => c.id === courseId) ?? null;
  } catch {
    return null;
  }
}

export interface UserResponse {
  id: number;
  username: string;
  role: "student" | "professor";
  description: string;
}

export async function fetchUsers(): Promise<UserResponse[]> {
  const response = await fetch(`${USERS_BASE}/`);
  if (!response.ok) throw new Error("Failed to fetch users");
  return response.json();
}

export async function createUser(input: {
  username: string;
  role: "student" | "professor";
  description: string;
}): Promise<UserResponse> {
  const response = await fetch(`${USERS_BASE}/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw new Error("Failed to create user");
  return response.json();
}

export async function editUser(input: {
  id: number;
  username: string;
  role: "student" | "professor";
  description: string;
}): Promise<UserResponse> {
  const response = await fetch(`${USERS_BASE}/${input.id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw new Error("Failed to edit user");
  return response.json();
}

interface ReactionResponse {
  id: number;
  userId: number;
  videoId: number;
  reaction: boolean;
  createdAt: Date;
}
export async function likeVideo(input: {
  user_id: number;
  video_id: number;
}): Promise<ReactionResponse> {
  const content = {
    user_id: input.user_id,
    video_id: input.video_id,
    reaction: true,
  };
  const response = await fetch(`${REACTIONS_BASE}/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(content),
  });
  if (!response.ok) throw new Error("Failed to like video");
  return response.json();
}

export async function getUserVideoReaction(input: {
  user_id: number;
  video_id: number;
}): Promise<ReactionResponse> {
  const response = await fetch(
    `${REACTIONS_BASE}/user/${input.user_id}/video/${input.video_id}`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    },
  );
  if (!response.ok) throw new Error("Failed to get user reaction to video");
  return response.json();
}

export async function unlikeVideo(input: {
  reaction_id: number;
}): Promise<ReactionResponse> {
  const response = await fetch(`${REACTIONS_BASE}/${input.reaction_id}`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
    },
  });
  if (!response.ok) throw new Error("Failed to unlike video");
  return response.json();
}
