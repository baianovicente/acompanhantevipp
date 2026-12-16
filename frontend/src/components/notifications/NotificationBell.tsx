'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { FiBell, FiCheck, FiChevronRight, FiBellOff } from 'react-icons/fi';
import { useNotifications } from '@/hooks/useNotifications';
import Link from 'next/link';

interface NotificationBellProps {
  className?: string;
}

export function NotificationBell({ className = '' }: NotificationBellProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { unreadCount, getRecent, markAsRead, markAllAsRead, fetchNotifications } = useNotifications();
  const [recentNotifications, setRecentNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [localUnreadCount, setLocalUnreadCount] = useState(unreadCount);

  useEffect(() => {
    setLocalUnreadCount(unreadCount);
  }, [unreadCount]);

  useEffect(() => {
    if (isOpen) {
      loadRecent();
    }
  }, [isOpen]);

  const loadRecent = async () => {
    setLoading(true);
    const recent = await getRecent(5);
    setRecentNotifications(recent);
    setLoading(false);
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleNotificationClick = async (notification: any) => {
    
    
    // Marcar como lida
    if (notification.is_read === 0) {
      await markAsRead(notification.id);
      setLocalUnreadCount(prev => Math.max(0, prev - 1));
    }
    
    // Fechar dropdown
    setIsOpen(false);
    
    // ✅ FORÇAR REDIRECIONAMENTO PARA /notificacoes SEMPRE
    
    router.push('/notificacoes');
  };

  const handleMarkAllAsRead = async () => {
    await markAllAsRead();
    setLocalUnreadCount(0);
    setRecentNotifications(prev =>
      prev.map(n => ({ ...n, is_read: 1 }))
    );
    await fetchNotifications();
  };

  const getIcon = (icon?: string) => {
    return icon || '🔔';
  };

  const getTimeAgo = (date: string) => {
    const now = new Date();
    const past = new Date(date);
    const diffMs = now.getTime() - past.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Agora';
    if (diffMins < 60) return `${diffMins}m`;
    if (diffHours < 24) return `${diffHours}h`;
    if (diffDays < 7) return `${diffDays}d`;
    return past.toLocaleDateString('pt-BR');
  };

  const displayCount = localUnreadCount;

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-full hover:bg-white/10 transition-all duration-300 group"
        aria-label="Notificações"
      >
        <motion.div
          animate={displayCount > 0 ? {
            rotate: [0, -15, 15, -15, 15, 0],
          } : {}}
          transition={{ duration: 0.5, repeat: 0 }}
          className="relative"
        >
          <FiBell className={`w-5 h-5 transition-colors ${
            displayCount > 0 
              ? 'text-gold group-hover:text-yellow-400' 
              : 'text-gray-400 group-hover:text-white'
          }`} />
        </motion.div>
        
        {displayCount > 0 && (
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0 }}
            className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1 shadow-lg shadow-red-500/30"
          >
            {displayCount > 9 ? '9+' : displayCount}
          </motion.span>
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -5, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -5, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="absolute right-0 mt-2 w-80 sm:w-96 bg-dark/95 backdrop-blur-xl rounded-2xl border border-white/10 shadow-2xl shadow-black/50 overflow-hidden z-50"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-white/10 bg-white/5">
              <div className="flex items-center gap-2">
                <FiBell className={`w-4 h-4 ${displayCount > 0 ? 'text-gold' : 'text-gray-400'}`} />
                <h3 className="text-sm font-semibold text-white">Notificações</h3>
                {displayCount > 0 && (
                  <span className="text-xs px-2 py-0.5 bg-red-500/20 text-red-400 rounded-full">
                    {displayCount} novas
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3">
                {displayCount > 0 && (
                  <button
                    onClick={handleMarkAllAsRead}
                    className="text-xs text-gold hover:text-yellow-400 transition-colors flex items-center gap-1"
                  >
                    <FiCheck className="w-3 h-3" />
                    Marcar todas
                  </button>
                )}
                <Link
                  href="/notificacoes"
                  className="text-xs text-gray-400 hover:text-white transition-colors"
                  onClick={() => setIsOpen(false)}
                >
                  Ver todas
                </Link>
              </div>
            </div>

            {/* Lista */}
            <div className="max-h-80 overflow-y-auto scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-6 w-6 border-2 border-gold border-t-transparent"></div>
                </div>
              ) : recentNotifications.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-gray-400">
                  <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mb-3">
                    <FiBellOff className="w-8 h-8" />
                  </div>
                  <p className="text-sm font-medium">Tudo tranquilo!</p>
                  <p className="text-xs text-gray-500 mt-1">Nenhuma notificação nova</p>
                </div>
              ) : (
                recentNotifications.map((notification, index) => (
                  <motion.button
                    key={notification.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    onClick={() => handleNotificationClick(notification)}
                    className={`w-full text-left p-4 hover:bg-white/5 transition-colors border-b border-white/5 last:border-0 group ${
                      notification.is_read === 0 ? 'bg-gold/5' : ''
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center flex-shrink-0 text-xl group-hover:bg-white/10 transition-colors">
                        {getIcon(notification.icon)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className={`text-sm font-medium truncate ${
                            notification.is_read === 0 ? 'text-white' : 'text-gray-400'
                          }`}>
                            {notification.title}
                          </p>
                          {notification.is_read === 0 && (
                            <span className="w-1.5 h-1.5 bg-blue-500 rounded-full flex-shrink-0"></span>
                          )}
                        </div>
                        <p className="text-xs text-gray-500 line-clamp-2 mt-0.5">
                          {notification.message}
                        </p>
                        <p className="text-[10px] text-gray-600 mt-1.5 flex items-center gap-1">
                          <span className="w-1 h-1 bg-gray-600 rounded-full"></span>
                          {getTimeAgo(notification.created_at)}
                          {notification.type && (
                            <>
                              <span className="w-1 h-1 bg-gray-600 rounded-full"></span>
                              <span className="capitalize">{notification.type}</span>
                            </>
                          )}
                        </p>
                      </div>
                      {notification.is_read === 0 && (
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0 mt-2"
                        />
                      )}
                    </div>
                  </motion.button>
                ))
              )}
            </div>

            {/* Footer */}
            {recentNotifications.length > 0 && (
              <div className="p-2 border-t border-white/5 bg-white/5">
                <Link
                  href="/notificacoes"
                  className="flex items-center justify-center gap-2 text-xs text-gray-400 hover:text-gold transition-colors py-2 rounded-lg hover:bg-white/5"
                  onClick={() => setIsOpen(false)}
                >
                  Ver todas as notificações
                  <FiChevronRight className="w-3 h-3" />
                </Link>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}