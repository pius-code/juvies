export interface VideoItem {
  id: number;
  channel_label: string;
  title: string;
  description: string;
  file_name: string;
  file_size: number;
  mime_type: string;
  duration: number;
  width: number;
  height: number;
  poster_url: string | null;
  backdrop_url: string | null;
  tmdb_id: number | null;
  genres: string;
  release_year: number | null;
  is_personal: boolean;
  series_key?: string | null;
  season?: number | null;
  episode?: number | null;
  episode_count?: number;
  episodes?: VideoItem[];
  created_at: string;
  is_web_native: boolean;
  stream_url: string;
  download_url: string;
  thumb_url: string;
}

export interface CatalogResponse {
  items: VideoItem[];
  total: number;
  channels: string[];
}
