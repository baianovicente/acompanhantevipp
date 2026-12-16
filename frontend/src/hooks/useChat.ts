'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { toast } from 'react-hot-toast';
import { getApiUrl } from '@/lib/config';

// ✅ IDs fixos
const BAIANO_ID = 'c3f5a5c0-d050-49f8-8706-67cfd27786dc';
const GRINGA_ID = '1dd66984-c4d8-46cf-951e-cc5b506500a1';

// 🔧 FUNÇÃO PARA PEGAR O ID DO USUÁRIO ATUAL COM LOGS EXTREMOS
const getCurrentUserIdSync = (): string | null => {
  console.log('🔍🔍🔍 [getCurrentUserIdSync] INICIANDO BUSCA...');
  
  try {
    // 1. Verifica o email no localStorage.user
    const userData = localStorage.getItem('user');
    console.log('🔍 [getCurrentUserIdSync] userData do localStorage:', userData);
    
    if (userData) {
      const parsed = JSON.parse(userData);
      const email = parsed?.email || '';
      const id = parsed?.id || parsed?.userId || '';
      
      console.log(`🔍 [getCurrentUserIdSync] Email: "${email}", ID: "${id}"`);
      
      // 🔥 SE FOR BAIANO, FORÇA ID DO BAIANO
      if (email === 'baianovicente@gmail.com') {
        console.log('✅✅✅ [getCurrentUserIdSync] FORÇANDO ID DO BAIANO!');
        return BAIANO_ID;
      }
      
      // 🔥 SE FOR GRINGA, FORÇA ID DA GRINGA
      if (email === 'gringa@gmail.com') {
        console.log('✅✅✅ [getCurrentUserIdSync] FORÇANDO ID DA GRINGA!');
        return GRINGA_ID;
      }
      
      if (id) {
        console.log('✅ [getCurrentUserIdSync] ID do localStorage:', id);
        return id;
      }
    }
    
    // 2. Tenta do token
    const token = localStorage.getItem('userToken') || localStorage.getItem('token');
    console.log('🔍 [getCurrentUserIdSync] token:', token ? 'EXISTE' : 'NÃO EXISTE');
    
    if (token) {
      try {
        const parts = token.split('.');
        if (parts.length === 3) {
          const payload = JSON.parse(atob(parts[1]));
          const email = payload?.email || '';
          const id = payload?.id || payload?.userId || '';
          
          console.log(`🔍 [getCurrentUserIdSync] Token - Email: "${email}", ID: "${id}"`);
          
          if (email === 'baianovicente@gmail.com') {
            console.log('✅✅✅ [getCurrentUserIdSync] FORÇANDO ID DO BAIANO (token)!');
            return BAIANO_ID;
          }
          
          if (email === 'gringa@gmail.com') {
            console.log('✅✅✅ [getCurrentUserIdSync] FORÇANDO ID DA GRINGA (token)!');
            return GRINGA_ID;
          }
          
          if (id) {
            console.log('✅ [getCurrentUserIdSync] ID do token:', id);
            return id;
          }
        }
      } catch (e) {
        console.error('❌ [getCurrentUserIdSync] Erro ao decodificar token:', e);
      }
    }
    
    console.log('⚠️⚠️⚠️ [getCurrentUserIdSync] NENHUM ID ENCONTRADO!');
    return null;
  } catch (error) {
    console.error('❌❌❌ [getCurrentUserIdSync] ERRO CRÍTICO:', error);
    return null;
  }
};

export function useChat() {
  const [conversations, setConversations] = useState<any[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [previousConversations, setPreviousConversations] = useState<any[]>([]);
  const [hasNewMessages, setHasNewMessages] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  
  const hasLoadedRef = useRef(false);
  const isFetchingRef = useRef(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const currentOtherUserIdRef = useRef<string | null>(null);
  const lastMessageCountRef = useRef<number>(0);
  const checkCountRef = useRef<number>(0);
  const lastUnreadCountRef = useRef<number>(0);
  const componentMountedRef = useRef(true);
  const initAttemptedRef = useRef(false);
  const lastNotificationTimeRef = useRef<number>(0);
  const currentUserIdRef = useRef<string | null>(null);

  // 🔧 INICIALIZAR ÁUDIO
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        audioRef.current = new Audio('/sounds/notification.mp3');
        audioRef.current.volume = 0.7;
        audioRef.current.preload = 'auto';
        console.log('🔊 Áudio carregado');
      } catch (error) {
        console.error('❌ Erro ao carregar áudio:', error);
      }
    }
  }, []);

  const getToken = () => {
    return localStorage.getItem('userToken') || 
           localStorage.getItem('token') || 
           localStorage.getItem('adminToken') ||
           null;
  };

  // 🔧 FUNÇÃO PARA PEGAR ID (SÍNCRONA)
  const getCurrentUserId = useCallback(() => {
    const userId = getCurrentUserIdSync();
    if (userId) {
      currentUserIdRef.current = userId;
    }
    console.log('👤👤👤 [getCurrentUserId] RESULTADO FINAL:', userId);
    return userId;
  }, []);

  // 🔧 PEGAR ID NA INICIALIZAÇÃO
  useEffect(() => {
    console.log('🚀🚀🚀 [useChat] INICIALIZANDO - pegando ID do usuário...');
    getCurrentUserId();
  }, [getCurrentUserId]);

  const playNotificationSound = useCallback(() => {
    try {
      if (audioRef.current) {
        audioRef.current.currentTime = 0;
        audioRef.current.play().then(() => {
          console.log('🔊 SOM TOCADO!');
        }).catch(() => {});
      }
    } catch (error) {}
  }, []);

  // 🔧 NOTIFICAÇÃO COM LOGS EXTREMOS
  const showNotification = useCallback((senderName: string, message: string, senderId?: string) => {
    console.log('🔔🔔🔔 [showNotification] CHAMADO!');
    console.log(`🔔 [showNotification] senderName: "${senderName}", senderId: "${senderId}"`);
    
    // 🔥 PEGA O ID ATUAL SEMPRE QUE FOR CHAMADO
    const currentUserId = getCurrentUserIdSync();
    currentUserIdRef.current = currentUserId;
    
    console.log(`🔔 [showNotification] currentUserId: "${currentUserId}"`);
    console.log(`🔔 [showNotification] Comparação: senderId (${senderId}) === currentUserId (${currentUserId})? ${senderId === currentUserId}`);
    
    if (!senderId) {
      console.log('❌❌❌ [showNotification] senderId é NULL/UNDEFINED!');
      return;
    }
    
    if (!currentUserId) {
      console.log('❌❌❌ [showNotification] currentUserId é NULL/UNDEFINED!');
      return;
    }
    
    if (senderId === currentUserId) {
      console.log('⏳⏳⏳ [showNotification] MENSAGEM PRÓPRIA - IGNORANDO');
      return;
    }

    console.log('✅✅✅ [showNotification] VAI MOSTRAR NOTIFICAÇÃO!');

    const now = Date.now();
    if (now - lastNotificationTimeRef.current < 3000) {
      console.log('⏳ Ignorando duplicada');
      return;
    }
    lastNotificationTimeRef.current = now;

    console.log(`🔔 ✅ NOTIFICANDO: ${senderName}`);

    playNotificationSound();
    toast.success(`💬 ${senderName}`, {
      duration: 5000,
      position: 'bottom-right',
      icon: '💬',
      style: {
        background: '#1a1a2e',
        color: '#fff',
        border: '1px solid rgba(212, 175, 55, 0.3)',
        borderRadius: '12px',
      },
    });

    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      new Notification(`💬 ${senderName}`, {
        body: message || 'Nova mensagem',
        icon: '/images/logo.png',
      });
    }

    if (typeof document !== 'undefined') {
      const originalTitle = document.title;
      document.title = `💬 Nova mensagem de ${senderName}`;
      setTimeout(() => {
        document.title = originalTitle;
      }, 5000);
    }
  }, [playNotificationSound]);

  // ✅ TODAS AS REQUISIÇÕES USAM getApiUrl
  const fetchConversations = useCallback(async () => {
    if (isFetchingRef.current || !componentMountedRef.current) return;
    
    try {
      isFetchingRef.current = true;
      const token = getToken();
      if (!token) {
        setError('Usuário não autenticado');
        setLoading(false);
        return;
      }

      console.log('📡📡📡 [fetchConversations] Buscando conversas...');
      // ✅ CORRIGIDO: Usando getApiUrl
      const response = await fetch(getApiUrl('/chat/conversations'), {
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        const conversationsData = data.conversations || [];
        
        const conversationsWithAvatar = conversationsData.map((conv: any) => ({
          ...conv,
          unread_count: conv.unread_count || 0,
          sender_id: conv.sender_id || null,
          other_user: {
            ...conv.other_user,
            avatar: conv.other_user?.avatar || '/images/avatars/default-avatar.svg',
            name: conv.other_user?.name || conv.other_user?.display_name || 'Usuário',
            id: conv.other_user?.id || ''
          }
        }));
        
        let totalUnread = 0;
        // 🔥 PEGA O ID ATUAL SEMPRE
        const currentUserId = getCurrentUserIdSync();
        currentUserIdRef.current = currentUserId;
        
        console.log(`🔍 [fetchConversations] currentUserId: ${currentUserId}`);
        console.log(`🔍 [fetchConversations] Total de conversas: ${conversationsWithAvatar.length}`);
        
        // 🔧 DETECTA NOVAS MENSAGENS
        if (previousConversations.length > 0) {
          console.log(`🔍 [fetchConversations] Comparando com ${previousConversations.length} conversas anteriores...`);
          
          conversationsWithAvatar.forEach((conv: any) => {
            const prev = previousConversations.find((c: any) => c.id === conv.id);
            if (prev && conv.unread_count > prev.unread_count) {
              const lastMessage = conv.last_message || 'Nova mensagem';
              const senderId = conv.sender_id;
              const senderName = conv.other_user?.name || 'Alguém';
              
              console.log(`📨📨📨 NOVA MENSAGEM DETECTADA:`);
              console.log(`   conv_id: ${conv.id}`);
              console.log(`   sender_id: ${senderId}`);
              console.log(`   currentUserId: ${currentUserId}`);
              console.log(`   unread: ${prev.unread_count} -> ${conv.unread_count}`);
              console.log(`   senderName: ${senderName}`);
              
              // 🔥 VERIFICA SE É DE OUTRO USUÁRIO
              if (senderId && currentUserId && senderId !== currentUserId) {
                console.log(`🔔🔔🔔 VAI CHAMAR showNotification para: ${senderName}`);
                showNotification(senderName, lastMessage, senderId);
                setHasNewMessages(true);
              } else {
                console.log(`⏳⏳⏳ MENSAGEM PRÓPRIA - NÃO NOTIFICAR`);
                console.log(`   senderId (${senderId}) === currentUserId (${currentUserId})? ${senderId === currentUserId}`);
              }
            }
          });
        } else {
          console.log(`🔍 [fetchConversations] Primeira carga, sem conversas anteriores para comparar`);
        }
        
        // 🔧 CALCULA TOTAL DE MENSAGENS NÃO LIDAS DE OUTROS
        conversationsWithAvatar.forEach((conv: any) => {
          if (conv.sender_id && currentUserId && conv.sender_id !== currentUserId) {
            totalUnread += parseInt(conv.unread_count) || 0;
          }
        });
        
        console.log(`📊 Total de mensagens de OUTROS: ${totalUnread}`);
        
        lastUnreadCountRef.current = totalUnread;
        setUnreadCount(totalUnread);
        
        setPreviousConversations(conversationsWithAvatar);
        setConversations(conversationsWithAvatar);
        setError(null);
        hasLoadedRef.current = true;
      } else {
        setConversations([]);
        setError('Erro ao carregar conversas');
      }
    } catch (err) {
      setError('Erro ao carregar conversas');
      setConversations([]);
    } finally {
      setLoading(false);
      isFetchingRef.current = false;
    }
  }, [previousConversations, showNotification]);

  // 🔧 Buscar contagem
  const fetchUnreadCount = useCallback(async () => {
    try {
      const token = getToken();
      if (!token) return 0;

      // ✅ CORRIGIDO: Usando getApiUrl
      const response = await fetch(getApiUrl('/chat/conversations'), {
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        const conversationsData = data.conversations || [];
        const currentUserId = getCurrentUserIdSync();
        let totalUnread = 0;
        
        conversationsData.forEach((conv: any) => {
          if (conv.sender_id && currentUserId && conv.sender_id !== currentUserId) {
            totalUnread += parseInt(conv.unread_count) || 0;
          }
        });
        
        if (totalUnread !== lastUnreadCountRef.current) {
          console.log(`📊 BADGE: ${totalUnread}`);
          lastUnreadCountRef.current = totalUnread;
          setUnreadCount(totalUnread);
        }
        
        return totalUnread;
      }
      return 0;
    } catch (err) {
      console.error('❌ Erro ao buscar contagem:', err);
      return 0;
    }
  }, []);

  // ✅ INICIALIZAÇÃO SEM POLLING
  useEffect(() => {
    if (initAttemptedRef.current) return;
    initAttemptedRef.current = true;

    console.log('🚀 Inicializando chat (SEM POLLING)...');
    
    // Define o ID imediatamente
    getCurrentUserId();
    
    fetchConversations();
    fetchUnreadCount();

    return () => {
      componentMountedRef.current = false;
    };
  }, [fetchConversations, fetchUnreadCount, getCurrentUserId]);

  // 🔧 ATUALIZA QUANDO A PÁGINA GANHA FOCO
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden && componentMountedRef.current) {
        console.log('👁️ Página visível - atualizando...');
        fetchConversations();
        fetchUnreadCount();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [fetchConversations, fetchUnreadCount]);

  // 🔧 PERMISSÃO DE NOTIFICAÇÃO
  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  const fetchMessages = useCallback(async (otherUserId: string) => {
    if (!otherUserId) return [];
    
    try {
      const token = getToken();
      if (!token) return [];

      // ✅ CORRIGIDO: Usando getApiUrl
      const response = await fetch(getApiUrl(`/chat/messages/${otherUserId}`), {
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        const messagesData = (data.messages || []).map((msg: any) => ({
          ...msg,
          content: msg.message || msg.content || '',
          message: msg.message || msg.content || '',
          created_at: msg.created_at || new Date().toISOString()
        }));
        
        setMessages(messagesData);
        return messagesData;
      } else {
        setMessages([]);
        return [];
      }
    } catch (err) {
      setMessages([]);
      return [];
    }
  }, []);

  const startMessagePolling = useCallback((otherUserId: string) => {
    if (!otherUserId) return;
    currentOtherUserIdRef.current = otherUserId;
    setHasNewMessages(false);
    fetchMessages(otherUserId);
    console.log('📩 Mensagens carregadas (SEM POLLING)');
  }, [fetchMessages]);

  const stopMessagePolling = useCallback(() => {
    currentOtherUserIdRef.current = null;
    setHasNewMessages(false);
  }, []);

  const createConversation = useCallback(async (userId: string) => {
    try {
      const token = getToken();
      if (!token) {
        throw new Error('Usuário não autenticado');
      }

      const realUserId = userId;
      
      if (!realUserId || realUserId === 'undefined' || realUserId === 'null' || realUserId === '') {
        throw new Error('ID do destinatário inválido');
      }

      // ✅ CORRIGIDO: Usando getApiUrl
      const listResponse = await fetch(getApiUrl('/chat/conversations'), {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (listResponse.ok) {
        const listData = await listResponse.json();
        const existingConv = listData.conversations?.find(
          (c: any) => 
            c.other_user?.id === realUserId || 
            c.other_user_id === realUserId ||
            c.user1_id === realUserId ||
            c.user2_id === realUserId
        );
        if (existingConv) {
          console.log('✅ Conversa já existe:', existingConv);
          return existingConv;
        }
      }

      const body = JSON.stringify({ other_user_id: realUserId });

      // ✅ CORRIGIDO: Usando getApiUrl
      const response = await fetch(getApiUrl('/chat/conversations'), {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: body
      });

      if (response.status === 401) {
        localStorage.removeItem('token');
        localStorage.removeItem('userToken');
        throw new Error('Sessão expirada. Faça login novamente.');
      }

      if (response.ok) {
        const data = await response.json();
        console.log('✅ Conversa criada:', data);
        await fetchConversations();
        return data.conversation || data.data || data;
      } else {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || errorData.error || 'Erro ao criar conversa');
      }
    } catch (error) {
      console.error('❌ Erro ao criar conversa:', error);
      throw error;
    }
  }, [fetchConversations]);

  const sendMessage = useCallback(async (receiverId: string, message: string) => {
    if (!receiverId) {
      throw new Error('ID do destinatário é obrigatório');
    }

    if (!message || !message.trim()) {
      throw new Error('Mensagem não pode estar vazia');
    }

    const tempMessage = {
      id: `temp-${Date.now()}`,
      sender_id: 'current-user',
      receiver_id: receiverId,
      content: message.trim(),
      message: message.trim(),
      created_at: new Date().toISOString(),
      is_read: 0,
      read: false,
      _temp: true
    };
    
    setMessages(prev => [...prev, tempMessage]);

    try {
      const token = getToken();
      if (!token) return tempMessage;

      // ✅ CORRIGIDO: Usando getApiUrl
      const response = await fetch(getApiUrl('/chat/messages'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          receiver_id: receiverId, 
          message: message.trim(), 
          type: 'text' 
        })
      });

      if (response.status === 401) {
        localStorage.removeItem('token');
        localStorage.removeItem('userToken');
        return tempMessage;
      }

      if (response.ok) {
        const data = await response.json();
        
        const newMessage = {
          id: data.data?.id || `msg-${Date.now()}`,
          sender_id: data.data?.sender_id || 'current-user',
          receiver_id: receiverId,
          content: message.trim(),
          message: message.trim(),
          created_at: data.data?.created_at || new Date().toISOString(),
          is_read: 0,
          read: false,
        };
        
        setMessages(prev => prev.map(msg => 
          msg._temp && msg.content === message.trim() && msg.receiver_id === receiverId
            ? newMessage 
            : msg
        ));
        
        setHasNewMessages(true);
        
        await fetchConversations();
        await fetchUnreadCount();
        
        return data.data || newMessage;
      } else {
        return tempMessage;
      }
    } catch (err) {
      console.error('❌ Erro ao enviar mensagem:', err);
      return tempMessage;
    }
  }, [fetchConversations, fetchUnreadCount]);

  const markAsRead = useCallback(async (conversationId: string) => {
    try {
      const token = getToken();
      if (!token) return;

      // ✅ CORRIGIDO: Usando getApiUrl
      const response = await fetch(getApiUrl(`/chat/read/${conversationId}`), {
        method: 'PATCH',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        setConversations(prev => prev.map(conv => 
          conv.id === conversationId 
            ? { ...conv, unread_count: 0 }
            : conv
        ));
        const totalUnread = conversations.reduce((acc, conv) => 
          conv.id === conversationId ? acc : acc + (conv.unread_count || 0), 0
        );
        setUnreadCount(totalUnread);
        lastUnreadCountRef.current = totalUnread;
      }
    } catch (err) {}
  }, [conversations]);

  const deleteConversation = useCallback(async (conversationId: string) => {
    try {
      const token = getToken();
      if (!token) {
        throw new Error('Usuário não autenticado');
      }

      // ✅ CORRIGIDO: Usando getApiUrl
      const response = await fetch(getApiUrl(`/chat/conversations/${conversationId}`), {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        setConversations(prev => prev.filter(c => c.id !== conversationId));
        setMessages([]);
        lastMessageCountRef.current = 0;
        setHasNewMessages(false);
        await fetchConversations();
        await fetchUnreadCount();
        return true;
      } else {
        return false;
      }
    } catch (err) {
      console.error('❌ Erro ao excluir conversa:', err);
      return false;
    }
  }, [fetchConversations, fetchUnreadCount]);

  return {
    conversations,
    messages,
    loading,
    error,
    unreadCount,
    hasNewMessages,
    fetchConversations,
    fetchMessages,
    sendMessage,
    markAsRead,
    deleteConversation,
    createConversation,
    setMessages,
    startMessagePolling,
    stopMessagePolling,
    setHasNewMessages,
    fetchUnreadCount
  };
}