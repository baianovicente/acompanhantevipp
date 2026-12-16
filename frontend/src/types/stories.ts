export interface Story {
  id: string;
  profile_id: string;
  media_url: string;
  media_type: 'image' | 'video' | 'gif';
  caption: string | null;
  views: number;
  likes: number;
  status: 'active' | 'expired' | 'deleted';
  created_at: string;
  expires_at: string;
  profile_name?: string;
  profile_avatar?: string;
  is_viewed?: boolean;
  is_owner?: boolean;
}

export interface StoryUploadData {
  media: File;
  caption?: string;
}

export interface StoryResponse {
  success: boolean;
  stories?: Story[];
  error?: string;
}

export interface StoriesBarProps {
  profileId?: string;
  refreshTrigger?: number;
}
