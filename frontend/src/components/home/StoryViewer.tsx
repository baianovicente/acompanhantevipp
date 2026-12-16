'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiX, FiChevronLeft, FiChevronRight, FiHeart, FiSend, FiPlay, FiPause } from 'react-icons/fi';
import { FaHeart } from 'react-icons/fa';
import { useStories } from '@/hooks/useStories';

interface StoryViewerProps {
  stories: any[];
  initialIndex: number;
  onClose: () => void;
}

export default function StoryViewer({ stories, initialIndex, onClose }: StoryViewerProps) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [progress, setProgress] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isLiked, setIsLiked] = useState(false);
  const progressInterval = useRef<NodeJS.Timeout | null>(null);
  const { toggleLike } = useStories();

  const currentStory = stories[currentIndex];
  const isVideo = currentStory?.media_type === 'video';

  const formatDate = (dateString: string) => {
    if (!dateString) return 'Agora mesmo';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return 'Agora mesmo';
      return date.toLocaleTimeString('pt-BR', { 
        hour: '2-digit', 
        minute: '2-digit' 
      });
    } catch (error) {
      return 'Agora mesmo';
    }
  };

  useEffect(() => {
    setProgress(0);
    setIsLiked(false);
    startProgress();

    return () => {
      if (progressInterval.current) {
        clearInterval(progressInterval.current);
      }
    };
  }, [currentIndex]);

  const startProgress = () => {
    if (progressInterval.current) {
      clearInterval(progressInterval.current);
    }

    const duration = isVideo ? 10000 : 5000;
    const interval = 50;
    const step = (interval / duration) * 100;

    progressInterval.current = setInterval(() => {
      if (!isPaused) {
        setProgress((prev) => {
          if (prev >= 100) {
            clearInterval(progressInterval.current!);
            if (currentIndex < stories.length - 1) {
              setCurrentIndex(currentIndex + 1);
            } else {
              onClose();
            }
            return 100;
          }
          return prev + step;
        });
      }
    }, interval);
  };

  const handleNext = () => {
    if (currentIndex < stories.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      onClose();
    }
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  const handleLike = async () => {
    if (currentStory) {
      await toggleLike(currentStory.id);
      setIsLiked(!isLiked);
    }
  };

  const togglePause = () => {
    setIsPaused(!isPaused);
  };

  if (!currentStory) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-black/98 backdrop-blur-xl flex items-center justify-center"
      onClick={onClose}
    >
      <div className="relative w-full max-w-md h-full md:h-[90vh] mx-4" onClick={(e) => e.stopPropagation()}>
        {/* Progress Bar */}
        <div className="absolute top-4 left-4 right-4 z-10 flex gap-1">
          {stories.map((_, idx) => (
            <div key={idx} className="flex-1 h-1 bg-white/20 rounded-full overflow-hidden">
              <div
                className="h-full bg-white transition-all duration-100"
                style={{
                  width:
                    idx === currentIndex
                      ? `${progress}%`
                      : idx < currentIndex
                      ? '100%'
                      : '0%',
                }}
              />
            </div>
          ))}
        </div>

        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-white/70 hover:text-white z-10 bg-black/50 p-2 rounded-full backdrop-blur-sm border border-white/10"
        >
          <FiX size={20} />
        </button>

        {/* Story Content */}
        <div className="w-full h-full rounded-2xl overflow-hidden flex items-center justify-center bg-dark">
          {currentStory.media_type === 'video' ? (
            <video
              src={currentStory.media_url}
              className="w-full h-full object-contain"
              autoPlay
              playsInline
              loop={false}
              onClick={togglePause}
            />
          ) : (
            <img
              src={currentStory.media_url}
              alt="Story"
              className="w-full h-full object-contain"
              onError={(e) => {
                e.currentTarget.src = '/images/avatars/default-avatar.svg';
              }}
            />
          )}
        </div>

        {/* Profile Info */}
        <div className="absolute top-14 left-4 right-4 flex items-center gap-3 z-10">
          <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-white">
            <img
              src={currentStory.profile_avatar || currentStory.avatar || '/images/avatars/default-avatar.svg'}
              alt={currentStory.profile_name || currentStory.display_name || 'Usuário'}
              className="w-full h-full object-cover"
              onError={(e) => {
                e.currentTarget.src = '/images/avatars/default-avatar.svg';
              }}
            />
          </div>
          <div className="flex flex-col">
            <span className="text-white font-semibold text-sm">
              {currentStory.profile_name || currentStory.display_name || 'Usuário'}
            </span>
            <span className="text-white/60 text-xs">
              {formatDate(currentStory.created_at)}
            </span>
          </div>
        </div>

        {/* Caption */}
        {currentStory.caption && (
          <div className="absolute bottom-20 left-4 right-4 z-10">
            <p className="text-white/90 text-sm bg-black/30 backdrop-blur-sm p-3 rounded-lg">
              {currentStory.caption}
            </p>
          </div>
        )}

        {/* Actions */}
        <div className="absolute bottom-4 right-4 z-10 flex flex-col gap-4">
          <button
            onClick={handleLike}
            className="text-white hover:scale-110 transition-transform"
          >
            {isLiked ? (
              <FaHeart size={32} className="text-red-500" />
            ) : (
              <FiHeart size={32} />
            )}
          </button>
          <button className="text-white hover:scale-110 transition-transform">
            <FiSend size={28} />
          </button>
        </div>

        {/* Navigation */}
        <button
          className="absolute left-2 top-1/2 -translate-y-1/2 text-white/60 hover:text-white p-2 z-10"
          onClick={(e) => {
            e.stopPropagation();
            handlePrevious();
          }}
        >
          <FiChevronLeft size={32} />
        </button>

        <button
          className="absolute right-2 top-1/2 -translate-y-1/2 text-white/60 hover:text-white p-2 z-10"
          onClick={(e) => {
            e.stopPropagation();
            handleNext();
          }}
        >
          <FiChevronRight size={32} />
        </button>

        {/* Tap areas for navigation */}
        <div
          className="absolute left-0 top-0 w-1/3 h-full z-5"
          onClick={handlePrevious}
        />
        <div
          className="absolute right-0 top-0 w-1/3 h-full z-5"
          onClick={handleNext}
        />
        <div
          className="absolute left-1/3 top-0 w-1/3 h-full z-5"
          onClick={togglePause}
        />

        {/* Info */}
        <div className="absolute bottom-4 left-4 right-4 text-center z-10">
          <span className="text-white/40 text-xs">
            {currentIndex + 1} de {stories.length}
          </span>
        </div>
      </div>
    </motion.div>
  );
}