'use client';

import { useState } from 'react';
import { FiPlus } from 'react-icons/fi';
import { useStories } from '@/hooks/useStories';
import { Story } from '@/types/stories';
import StoryViewer from './StoryViewer';
import StoryUploadModal from './StoryUploadModal';

interface StoriesBarProps {
  profileId?: string;
  isOwner?: boolean;
}

export default function StoriesBar({ profileId, isOwner = false }: StoriesBarProps) {
  const { stories, loading } = useStories(profileId);
  const [selectedStoryIndex, setSelectedStoryIndex] = useState<number | null>(null);
  const [showUploadModal, setShowUploadModal] = useState(false);

  const handleStoryClick = (index: number) => {
    setSelectedStoryIndex(index);
    document.body.style.overflow = 'hidden';
  };

  const handleCloseViewer = () => {
    setSelectedStoryIndex(null);
    document.body.style.overflow = 'auto';
  };

  const handleUploadSuccess = () => {
    setShowUploadModal(false);
    // O hook useStories já vai recarregar
  };

  if (loading) {
    return (
      <div className="flex gap-4 p-4 overflow-x-auto">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="flex-shrink-0 w-16 h-16 rounded-full bg-gray-700 animate-pulse" />
        ))}
      </div>
    );
  }

  if (stories.length === 0 && !isOwner) {
    return null;
  }

  // Agrupar stories por perfil (para mostrar múltiplos do mesmo usuário)
  const groupedStories = stories.reduce((acc: Record<string, { stories: Story[]; profile_name: string; profile_avatar: string }>, story) => {
    if (!acc[story.profile_id]) {
      acc[story.profile_id] = {
        profile_name: story.profile_name || 'Usuário',
        profile_avatar: story.profile_avatar || '/images/avatars/default-avatar.svg',
        stories: [],
      };
    }
    acc[story.profile_id].stories.push(story);
    return acc;
  }, {});

  const storyGroups = Object.entries(groupedStories);

  return (
    <>
      <div className="bg-dark/80 backdrop-blur-sm border-b border-white/10 py-3">
        <div className="container mx-auto px-4">
          <div className="flex gap-4 overflow-x-auto scrollbar-thin scrollbar-thumb-gold/20 scrollbar-track-transparent pb-2">
            {/* Botão de upload (apenas para o dono do perfil) */}
            {isOwner && (
              <button
                onClick={() => setShowUploadModal(true)}
                className="flex-shrink-0 flex flex-col items-center gap-1 group"
              >
                <div className="relative w-16 h-16 rounded-full border-2 border-gold hover:border-gold/70 transition-colors">
                  <div className="w-full h-full rounded-full overflow-hidden bg-gradient-to-br from-gold/20 to-dark">
                    <img
                      src={localStorage.getItem('avatar') || '/images/avatars/default-avatar.svg'}
                      alt="Seu story"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="absolute -bottom-1 -right-1 bg-gold rounded-full p-0.5">
                    <div className="bg-dark rounded-full p-1">
                      <FiPlus size={12} className="text-gold" />
                    </div>
                  </div>
                </div>
                <span className="text-[10px] text-gray-400">Adicionar</span>
              </button>
            )}

            {/* Stories dos perfis */}
            {storyGroups.map(([profileId, group]) => {
              const hasUnviewed = group.stories.some(s => !s.is_viewed);
              const firstStory = group.stories[0];

              return (
                <button
                  key={profileId}
                  onClick={() => {
                    const index = stories.findIndex(s => s.profile_id === profileId);
                    if (index !== -1) handleStoryClick(index);
                  }}
                  className="flex-shrink-0 flex flex-col items-center gap-1 group"
                >
                  <div
                    className={`relative w-16 h-16 rounded-full p-[2px] ${
                      hasUnviewed
                        ? 'bg-gradient-to-tr from-purple-500 via-pink-500 to-orange-500'
                        : 'bg-gray-700'
                    }`}
                  >
                    <div className="w-full h-full rounded-full overflow-hidden border-2 border-dark">
                      <img
                        src={group.profile_avatar || '/images/avatars/default-avatar.svg'}
                        alt={group.profile_name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    {hasUnviewed && (
                      <div className="absolute -top-1 -right-1 w-4 h-4 bg-blue-500 rounded-full border-2 border-dark animate-pulse" />
                    )}
                  </div>
                  <span className="text-xs text-gray-400 truncate max-w-[64px]">
                    {group.profile_name.split(' ')[0]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Story Viewer Modal */}
      {selectedStoryIndex !== null && (
        <StoryViewer
          stories={stories}
          initialIndex={selectedStoryIndex}
          onClose={handleCloseViewer}
        />
      )}

      {/* Upload Modal */}
      <StoryUploadModal
        isOpen={showUploadModal}
        onClose={() => setShowUploadModal(false)}
        onSuccess={handleUploadSuccess}
      />
    </>
  );
}
