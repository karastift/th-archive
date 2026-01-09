export interface Video {
  id: number;
  title: string;
  description?: string;
  views: number;
  uploadDate: string;
  authorName: string;
  streamUrl?: string;
  filename: string;
  duration: string;
}
