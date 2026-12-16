import { useState, useEffect, useCallback } from 'react';
import api from '@/lib/api';
import { toast } from 'react-hot-toast';

console.log('🔴🔴🔴 [useNotifications] HOOK CARREGADO!');

interface Notification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string;
  link?: string;
  icon?: string;
  is_read: number;
  metadata?: any;
  formatted_date: string;
  time_only: string;
  status: 'unread' | 'read';
  created_at: string;
}

interface UseNotificationsReturn {
  notifications: Notification[];
  unreadCount: number;
  loading: boolean;
  error: string | null;
  fetchNotifications: () => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
  getRecent: (limit?: number) => Promise<Notification[]>;
  clearNotifications?: () => void;
  hasUnread: boolean;
  getUnreadCount: () => number;
}

export function useNotifications(): UseNotificationsReturn {
  console.log('🔵 [useNotifications] useNotifications() chamado');
  
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasUnread, setHasUnread] = useState(false);

  const fetchNotifications = useCallback(async () => {
    console.log('📡 [useNotifications] fetchNotifications chamado');
    try {
      setLoading(true);
      setError(null);
      
      console.log('📡 [useNotifications] Fazendo requisição GET /notifications/list?limit=50');
      const response = await api.get('/notifications/list?limit=50');
      console.log('📡 [useNotifications] Resposta recebida:', response.status);
      console.log('📡 [useNotifications] response.data:', response.data);
      
      // ✅ CORRIGIDO: Verifica se response.data.success e response.data.data existem
      if (response?.data?.success) {
        // ✅ CORRIGIDO: Acessa response.data.data.notifications com segurança
        const data = response.data.data || {};
        const notifs = data.notifications || [];
        const unread = data.unread_count || 0;
        
        console.log(`📡 [useNotifications] ${notifs.length} notificações, ${unread} não lidas`);
        
        const formattedNotifs = notifs.map((n: any) => ({
          ...n,
          status: n.is_read === 1 ? 'read' : 'unread',
          formatted_date: n.formatted_date || new Date(n.created_at).toLocaleDateString('pt-BR'),
          time_only: n.time_only || new Date(n.created_at).toLocaleTimeString('pt-BR', {
            hour: '2-digit',
            minute: '2-digit'
          })
        }));
        
        setNotifications(formattedNotifs);
        setUnreadCount(unread);
        setHasUnread(unread > 0);
        console.log('✅ [useNotifications] Notificações atualizadas com sucesso');
      } else {
        console.warn('⚠️ [useNotifications] Resposta sem sucesso:', response?.data);
        setNotifications([]);
        setUnreadCount(0);
        setHasUnread(false);
      }
    } catch (err: any) {
      console.error('❌ [useNotifications] Erro ao buscar notificações:', err);
      setError(err?.response?.data?.message || 'Erro ao carregar notificações');
      setNotifications([]);
      setUnreadCount(0);
      setHasUnread(false);
    } finally {
      setLoading(false);
      console.log('📡 [useNotifications] fetchNotifications finalizado');
    }
  }, []);

  const getRecent = useCallback(async (limit = 5) => {
    console.log(`📡 [useNotifications] getRecent chamado com limit=${limit}`);
    try {
      const response = await api.get(`/notifications/recent?limit=${limit}`);
      console.log('📡 [useNotifications] getRecent resposta:', response.status);
      
      if (response?.data?.success) {
        // ✅ CORRIGIDO: Acessa com segurança
        const data = response.data.data || {};
        const recent = data.notifications || [];
        const unread = data.unread_count || 0;
        
        console.log(`📡 [useNotifications] ${recent.length} notificações recentes`);
        
        const formattedRecent = recent.map((n: any) => ({
          ...n,
          status: n.is_read === 1 ? 'read' : 'unread',
          formatted_date: n.formatted_date || new Date(n.created_at).toLocaleDateString('pt-BR'),
          time_only: n.time_only || new Date(n.created_at).toLocaleTimeString('pt-BR', {
            hour: '2-digit',
            minute: '2-digit'
          })
        }));
        
        setUnreadCount(unread);
        setHasUnread(unread > 0);
        return formattedRecent;
      }
      return [];
    } catch (err) {
      console.error('❌ [useNotifications] Erro ao buscar notificações recentes:', err);
      return [];
    }
  }, []);

  const markAsRead = useCallback(async (id: string) => {
    console.log(`📌 [useNotifications] markAsRead: ${id}`);
    try {
      await api.put(`/notifications/${id}/read`);
      
      setNotifications(prev =>
        prev.map(n =>
          n.id === id ? { ...n, is_read: 1, status: 'read' as const } : n
        )
      );
      
      const newUnreadCount = Math.max(0, unreadCount - 1);
      setUnreadCount(newUnreadCount);
      setHasUnread(newUnreadCount > 0);
      
      console.log(`✅ [useNotifications] Notificação ${id} marcada como lida`);
    } catch (err) {
      console.error('❌ [useNotifications] Erro ao marcar como lida:', err);
    }
  }, [unreadCount]);

  const markAllAsRead = useCallback(async () => {
    console.log('📌 [useNotifications] markAllAsRead');
    try {
      await api.put('/notifications/read-all');
      
      setNotifications(prev =>
        prev.map(n => ({ ...n, is_read: 1, status: 'read' as const }))
      );
      setUnreadCount(0);
      setHasUnread(false);
      
      toast.success('Todas as notificações marcadas como lidas');
      console.log('✅ [useNotifications] Todas marcadas como lidas');
    } catch (err) {
      console.error('❌ [useNotifications] Erro ao marcar todas como lidas:', err);
      toast.error('Erro ao marcar notificações como lidas');
    }
  }, []);

  const deleteNotification = useCallback(async (id: string) => {
    console.log(`🗑️ [useNotifications] deleteNotification: ${id}`);
    try {
      await api.delete(`/notifications/${id}`);
      
      const deleted = notifications.find(n => n.id === id);
      setNotifications(prev => prev.filter(n => n.id !== id));
      
      if (deleted && deleted.is_read === 0) {
        const newUnreadCount = Math.max(0, unreadCount - 1);
        setUnreadCount(newUnreadCount);
        setHasUnread(newUnreadCount > 0);
      }
      
      toast.success('Notificação removida');
      console.log(`✅ [useNotifications] Notificação ${id} deletada`);
    } catch (err) {
      console.error('❌ [useNotifications] Erro ao deletar notificação:', err);
      toast.error('Erro ao remover notificação');
    }
  }, [notifications, unreadCount]);

  const clearNotifications = useCallback(() => {
    console.log('🧹 [useNotifications] clearNotifications');
    setNotifications([]);
    setUnreadCount(0);
    setHasUnread(false);
    setError(null);
    console.log('🧹 [useNotifications] Notificações limpas localmente');
  }, []);

  const getUnreadCount = useCallback(() => {
    return unreadCount;
  }, [unreadCount]);

  // ✅ CARREGA APENAS UMA VEZ AO MONTAR
  useEffect(() => {
    console.log('🔄 [useNotifications] useEffect - carregando notificações...');
    fetchNotifications();
    
    return () => {
      console.log('🧹 [useNotifications] Cleanup do useEffect');
    };
  }, [fetchNotifications]);

  console.log('✅ [useNotifications] Hook retornando valores');
  
  return {
    notifications,
    unreadCount,
    loading,
    error,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    getRecent,
    clearNotifications,
    hasUnread,
    getUnreadCount,
  };
}