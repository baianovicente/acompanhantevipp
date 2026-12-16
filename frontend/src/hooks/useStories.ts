import { useState, useEffect, useCallback } from 'react';
import api from '@/lib/api'; // ✅ USANDO O api CONFIGURADO

export function useStories(profileId?: string) {
  const [stories, setStories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStories = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // ✅ CORRIGIDO: api já tem /api, então não duplicar
      const url = profileId
        ? `/stories/user/${profileId}`
        : `/stories/feed`;

      const response = await api.get(url);

      if (response.data.success) {
        const data = response.data.data || response.data.stories || [];
        
        const formattedStories = data.map((story: any) => ({
          ...story,
          profile_name: story.profile_name || story.display_name || 'Usuário',
          display_name: story.display_name || story.profile_name || 'Usuário',
          profile_avatar: story.profile_avatar || story.avatar || '/images/avatars/default-avatar.svg',
          avatar: story.avatar || story.profile_avatar || '/images/avatars/default-avatar.svg',
          is_viewed: story.is_viewed || false
        }));
        
        setStories(formattedStories);
      } else {
        setError(response.data.error || 'Erro ao carregar stories');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar stories');
      console.error('❌ [useStories] Erro:', err);
    } finally {
      setLoading(false);
    }
  }, [profileId]);

  const markAsViewed = useCallback(async (storyId: string) => {
    try {
      // ✅ CORRIGIDO: api já tem /api
      await api.post(`/stories/${storyId}/view`);

      setStories(prev =>
        prev.map(story =>
          story.id === storyId
            ? { ...story, is_viewed: true, views: (story.views || 0) + 1 }
            : story
        )
      );
    } catch (error) {
      console.error('❌ [useStories] Erro ao marcar como visto:', error);
    }
  }, []);

  const toggleLike = useCallback(async (storyId: string) => {
    try {
      // ✅ CORRIGIDO: api já tem /api
      const response = await api.post(`/stories/${storyId}/like`);

      if (response.data) {
        const data = response.data;
        setStories(prev =>
          prev.map(story =>
            story.id === storyId
              ? {
                  ...story,
                  likes: data.liked ? (story.likes || 0) + 1 : (story.likes || 0) - 1,
                }
              : story
          )
        );
      }
    } catch (error) {
      console.error('❌ [useStories] Erro ao curtir:', error);
    }
  }, []);

  const uploadStory = useCallback(async (formData: FormData) => {
    try {
      // ✅ CORRIGIDO: api já tem /api
      const response = await api.post('/stories/create', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      if (response.data.success) {
        await fetchStories();
        return response.data;
      } else {
        throw new Error(response.data.error || 'Erro ao publicar story');
      }
    } catch (error) {
      console.error('❌ [useStories] Erro ao fazer upload:', error);
      throw error;
    }
  }, [fetchStories]);

  useEffect(() => {
    fetchStories();
  }, [fetchStories]);

  return {
    stories,
    loading,
    error,
    fetchStories,
    markAsViewed,
    toggleLike,
    uploadStory,
  };
}