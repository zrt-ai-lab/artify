export interface NewsItem {
  id: number;
  title: string;
  summary: string;
  company?: string;
  tags: string[];
  detail_type: string;
  key_points: string[];
}

export interface Template {
  id: string;
  name: string;
  description: string;
  thumbnail_url: string;
  style_config: any;
}

export interface GeneratedImage {
  url: string;
  type: 'overview' | 'detail';
  news_id?: number;
}
