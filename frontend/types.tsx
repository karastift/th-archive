export interface Video {
  id: number;
  title: string;
  courseId: number;
  description: string;
  views: number;
  uploadDate: string;
  authorName: string;
  streamUrl?: string;
  filename: string;
  duration: string;
}

export interface Reaction {
  id: number;
  userId: number;
  videoId: number;
  reaction: boolean;
  createdAt: Date;
}
