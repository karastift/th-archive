export interface Video {
  id: number;
  title: string;
  thumbnail: string;
  duration?: string;
  views: number;
  uploadDate: string;
  author: string;
  streamUrl?: string;
  filename?: string;
}