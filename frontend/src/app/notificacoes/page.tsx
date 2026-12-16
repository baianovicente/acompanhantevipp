'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FiArrowLeft, FiCheck, FiX, FiTrash2, FiBell,
  FiBellOff, FiFilter, FiClock, FiInbox, FiRefreshCw
} from 'react-icons/fi';
import Header from '@/components/common/Header';
import Footer from '@/components/common/Footer';
import { useNotifications } from '@/hooks/useNotifications';

export default function NotificacoesPage() {
  const router = useRouter();
  const { 
    notifications, 
    unreadCount, 
    loading, 
    error,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    fetchNotifications
  } = useNotifications();
  
  const [filter, setFilter] = useState<string>('all');
  const [selectedType, setSelectedType] = useState<string>('all');

  useEffect(() => {
    const token = localStorage.getItem('token') || localStorage.getItem('userToken');
    if (!token) {
      router.push('/login');
      return;
    }
  }, [router]);

  const handleNotificationClick = (notification: any) => {
    // Marcar como lida se não estiver
    if (notification.is_read === 0) {
      markAsRead(notification.id);
    }
    
    // Redirecionar se tiver link
    if (notification.link && notification.link !== '/') {
      router.push(notification.link);
    }
  };

  const getFilteredNotifications = () => {
    let filtered = notifications;
    
    if (filter === 'unread') {
      filtered = filtered.filter(n => n.is_read === 0);
    } else if (filter === 'read') {
      filtered = filtered.filter(n => n.is_read === 1);
    }
    
    if (selectedType !== 'all') {
      filtered = filtered.filter(n => n.type === selectedType);
    }
    
    return filtered;
  };

  const getIcon = (icon?: string) => {
    const icons: Record<string, string> = {
      welcome: '👋',
      referral: '👤',
      goal: '🏆',
      progress: '📊',
      bonus: '💰',
      follower: '👥',
      story: '📸',
      message: '💬',
      test: '🔔'
    };
    return icon || icons[icon as string] || '🔔';
  };

  const getTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      welcome: 'Boas-vindas',
      referral: 'Indicação',
      goal: 'Meta',
      progress: 'Progresso',
      bonus: 'Bônus',
      follower: 'Seguidor',
      story: 'Story',
      message: 'Mensagem',
      test: 'Teste'
    };
    return labels[type] || type;
  };

  const getTypeColor = (type: string) => {
    const colors: Record<string, string> = {
      welcome: 'border-green-500/30 bg-green-500/10 text-green-400',
      referral: 'border-blue-500/30 bg-blue-500/10 text-blue-400',
      goal: 'border-yellow-500/30 bg-yellow-500/10 text-yellow-400',
      progress: 'border-purple-500/30 bg-purple-500/10 text-purple-400',
      bonus: 'border-gold/30 bg-gold/10 text-gold',
      follower: 'border-pink-500/30 bg-pink-500/10 text-pink-400',
      story: 'border-orange-500/30 bg-orange-500/10 text-orange-400',
      message: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-400',
      test: 'border-gray-500/30 bg-gray-500/10 text-gray-400'
    };
    return colors[type] || 'border-white/10 bg-white/5 text-gray-400';
  };

  const formatDate = (date: string) => {
    const d = new Date(date);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    
    if (diff < 60000) return 'Agora pouco';
    if (diff < 3600000) return `${Math.floor(diff / 60000)} min`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)} h`;
    if (diff < 604800000) return `${Math.floor(diff / 86400000)} d`;
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  const types = ['all', 'welcome', 'referral', 'goal', 'progress', 'bonus', 'follower', 'story', 'message'];

  if (loading && notifications.length === 0) {
    return (
      <div className="min-h-screen bg-dark">
        <Header />
        <div className="flex items-center justify-center h-[70vh] pt-20">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gold mx-auto"></div>
            <p className="mt-4 text-gray-400">Carregando notificações...</p>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  const filtered = getFilteredNotifications();

  return (
    <div className="min-h-screen bg-dark">
      <Header />
      
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pt-24 md:pt-28">
        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <button
            onClick={() => router.push('/')}
            className="p-2 bg-dark-light/50 rounded-xl hover:bg-dark-light transition-colors border border-white/5 group"
          >
            <FiArrowLeft className="w-5 h-5 text-gray-400 group-hover:text-gold transition-colors" />
          </button>
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-white">Notificações</h1>
            <p className="text-sm text-gray-400">
              {unreadCount > 0 
                ? `${unreadCount} não ${unreadCount === 1 ? 'lida' : 'lidas'}`
                : 'Todas as notificações lidas ✅'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={fetchNotifications}
              className="p-2 bg-dark-light/50 rounded-xl hover:bg-dark-light transition-colors border border-white/5"
              title="Atualizar"
            >
              <FiRefreshCw className="w-4 h-4 text-gray-400 hover:text-gold transition-colors" />
            </button>
            {unreadCount > 0 && (
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={markAllAsRead}
                className="px-4 py-2 text-sm bg-gold/20 text-gold rounded-xl hover:bg-gold/30 transition-all flex items-center gap-2"
              >
                <FiCheck className="w-4 h-4" />
                Marcar todas
              </motion.button>
            )}
          </div>
        </div>

        {/* Filtros */}
        <div className="flex flex-wrap gap-2 mb-6">
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-1.5 text-sm rounded-full transition-all ${
              filter === 'all'
                ? 'bg-gold text-dark font-medium shadow-lg shadow-gold/20'
                : 'bg-dark-light/50 text-gray-400 hover:text-white hover:bg-dark-light'
            }`}
          >
            Todas
          </button>
          <button
            onClick={() => setFilter('unread')}
            className={`px-4 py-1.5 text-sm rounded-full transition-all flex items-center gap-1.5 ${
              filter === 'unread'
                ? 'bg-blue-500 text-white font-medium shadow-lg shadow-blue-500/20'
                : 'bg-dark-light/50 text-gray-400 hover:text-white hover:bg-dark-light'
            }`}
          >
            <FiBell className="w-3 h-3" />
            Não lidas ({unreadCount})
          </button>
          <button
            onClick={() => setFilter('read')}
            className={`px-4 py-1.5 text-sm rounded-full transition-all flex items-center gap-1.5 ${
              filter === 'read'
                ? 'bg-gray-600 text-white font-medium'
                : 'bg-dark-light/50 text-gray-400 hover:text-white hover:bg-dark-light'
            }`}
          >
            <FiCheck className="w-3 h-3" />
            Lidas
          </button>
          
          <div className="w-px h-8 bg-white/10 mx-1" />
          
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="px-4 py-1.5 text-sm bg-dark-light/50 text-gray-400 rounded-full border border-white/10 hover:border-white/20 focus:border-gold focus:outline-none transition-all"
          >
            <option value="all">Todos os tipos</option>
            <option value="welcome">Boas-vindas</option>
            <option value="referral">Indicações</option>
            <option value="goal">Metas</option>
            <option value="progress">Progresso</option>
            <option value="bonus">Bônus</option>
            <option value="follower">Seguidores</option>
            <option value="story">Stories</option>
            <option value="message">Mensagens</option>
          </select>
        </div>

        {/* Lista */}
        <AnimatePresence>
          {filtered.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="bg-dark-light/50 rounded-2xl p-16 text-center border border-white/5"
            >
              <div className="w-24 h-24 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4">
                <FiInbox className="w-12 h-12 text-gray-600" />
              </div>
              <p className="text-gray-400 text-lg font-medium">Nenhuma notificação</p>
              <p className="text-sm text-gray-500 mt-1">
                {filter === 'all' 
                  ? 'Você não tem notificações ainda' 
                  : filter === 'unread' 
                    ? '🎉 Todas as notificações foram lidas!'
                    : 'Nenhuma notificação lida'}
              </p>
            </motion.div>
          ) : (
            <motion.div className="space-y-2">
              {filtered.map((notification, index) => (
                <motion.div
                  key={notification.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.03 }}
                  className={`bg-dark-light/50 rounded-xl p-4 border transition-all cursor-pointer ${
                    notification.is_read === 0 
                      ? 'border-blue-500/30 bg-blue-900/10 hover:bg-blue-900/20' 
                      : 'border-white/5 hover:border-white/10 hover:bg-dark-light'
                  }`}
                  onClick={() => handleNotificationClick(notification)}
                >
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center text-2xl flex-shrink-0">
                      {getIcon(notification.icon)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className={`font-medium ${
                          notification.is_read === 0 ? 'text-white' : 'text-gray-300'
                        }`}>
                          {notification.title}
                        </p>
                        <span className={`text-xs px-2 py-0.5 rounded-full border ${getTypeColor(notification.type)}`}>
                          {getTypeLabel(notification.type)}
                        </span>
                        {notification.is_read === 0 && (
                          <span className="text-xs px-2 py-0.5 bg-blue-500/20 text-blue-400 rounded-full">
                            Nova
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-400 mt-1 leading-relaxed">
                        {notification.message}
                      </p>
                      <div className="flex items-center gap-4 mt-2.5">
                        <span className="text-xs text-gray-500 flex items-center gap-1">
                          <FiClock className="w-3 h-3" />
                          {formatDate(notification.created_at)}
                        </span>
                        {notification.link && notification.link !== '/' && (
                          <span className="text-xs text-gold flex items-center gap-1">
                            Ver mais →
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col gap-1.5 flex-shrink-0">
                      {notification.is_read === 0 && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            markAsRead(notification.id);
                          }}
                          className="p-1.5 hover:bg-blue-500/20 rounded-lg transition-colors text-blue-400"
                          title="Marcar como lida"
                        >
                          <FiCheck className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteNotification(notification.id);
                        }}
                        className="p-1.5 hover:bg-red-500/20 rounded-lg transition-colors text-red-400"
                        title="Deletar"
                      >
                        <FiTrash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Contador */}
        {filtered.length > 0 && (
          <div className="mt-4 text-center">
            <p className="text-xs text-gray-500">
              Mostrando {filtered.length} {filtered.length === 1 ? 'notificação' : 'notificações'}
            </p>
          </div>
        )}
      </div>

      <Footer />
    </div>
  );
}