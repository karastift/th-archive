export interface Video {
  id: number;
  title: string;
  duration?: string;
  views: number;
  uploadDate: string;
  authorName: string;
  streamUrl?: string;
  filename: string;
}