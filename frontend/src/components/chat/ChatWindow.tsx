'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { FiArrowLeft, FiMapPin, FiMoreVertical, FiPhone, FiCircle, FiTrash2 } from 'react-icons/fi';
import ChatMessage from './ChatMessage';
import ChatInput from './ChatInput';
import { useChat } from '@/hooks/useChat';
import toast from 'react-hot-toast';

interface ChatWindowProps {
  otherUserId: string;
  otherUser: {
    id: string;
    name: string;
    avatar: string | null;
    type?: string;
    online?: boolean;
    city?: string;
    state?: string;
  };
  onBack?: () => void;
  showHeader?: boolean;
  initialScrollToBottom?: boolean;
  onMessageSent?: () => void;
}

export default function ChatWindow({ 
  otherUserId, 
  otherUser, 
  onBack, 
  showHeader = true,
  initialScrollToBottom = false,
  onMessageSent
}: ChatWindowProps) {
  const { messages, fetchMessages, sendMessage, markAsRead, fetchConversations, conversations } = useChat();
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const [isFirstLoad, setIsFirstLoad] = useState(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const prevMessagesLengthRef = useRef<number>(0);
  const isUserScrollingRef = useRef<boolean>(false);

  const userId = otherUser?.id || otherUserId;
  const userName = otherUser?.name || 'Usuário';

  const conversation = conversations.find(c => c.other_user?.id === userId);
  const conversationId = conversation?.id;

  // ✅ CORRIGIDO: Função melhorada para pegar o ID do usuário atual
  const getCurrentUserId = () => {
    if (typeof window === 'undefined') return null;
    
    // 1. Tenta pegar do localStorage (user)
    const userData = localStorage.getItem('user');
    if (userData) {
      try {
        const parsed = JSON.parse(userData);
        const userId = parsed?.id || parsed?.userId || parsed?.sub || parsed?.user_id;
        if (userId) {
          console.log('✅ [ChatWindow] userId do localStorage:', userId);
          return userId;
        }
      } catch (e) {
        console.error('❌ Erro ao parsear user:', e);
      }
    }
    
    // 2. Tenta do token JWT
    const token = localStorage.getItem('userToken') || localStorage.getItem('token');
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        const userId = payload.id || payload.userId || payload.sub || payload.user_id;
        if (userId) {
          console.log('✅ [ChatWindow] userId do token:', userId);
          return userId;
        }
      } catch (e) {
        console.error('❌ Erro ao decodificar token:', e);
      }
    }
    
    // 3. Fallback
    const fallback = localStorage.getItem('userId');
    console.log('⚠️ [ChatWindow] userId fallback:', fallback);
    return fallback || null;
  };

  const currentUserId = getCurrentUserId();

  // ✅ LOG PARA DEBUG
  console.log('🔍 [ChatWindow] ===== DEBUG CHAT =====');
  console.log('🔍 [ChatWindow] currentUserId:', currentUserId);
  console.log('🔍 [ChatWindow] userId (other):', userId);
  console.log('🔍 [ChatWindow] messages count:', messages.length);

  const loadMessages = useCallback(async () => {
    if (isLoadingMessages || !userId) return;
    
    setIsLoadingMessages(true);
    try {
      setError(null);
      await fetchMessages(userId);
    } catch (error) {
      console.error('Erro ao carregar mensagens:', error);
      setError('Erro ao carregar mensagens');
    } finally {
      setLoading(false);
      setIsLoadingMessages(false);
    }
  }, [userId, fetchMessages, isLoadingMessages]);

  useEffect(() => {
    if (userId) {
      loadMessages();
    }
  }, [userId]);

  // ✅ POLLING A CADA 3 SEGUNDOS PARA ATUALIZAR MENSAGENS
  useEffect(() => {
    if (!userId) return;
    
    const interval = setInterval(() => {
      console.log('🔄 [ChatWindow] Recarregando mensagens...');
      loadMessages();
    }, 3000);
    
    return () => clearInterval(interval);
  }, [userId, loadMessages]);

  useEffect(() => {
    if (messages.length > 0 && conversationId && currentUserId) {
      // ✅ CORRIGIDO: Verifica se há mensagens não lidas de OUTRO usuário
      const hasUnreadFromOther = messages.some((msg: any) => {
        return msg.sender_id !== currentUserId && msg.is_read === 0;
      });
      
      if (hasUnreadFromOther) {
        console.log(`📖 Marcando conversa ${conversationId} como lida...`);
        markAsRead(conversationId);
        fetchConversations();
      }
    }
  }, [messages, conversationId, markAsRead, fetchConversations, currentUserId]);

  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) return;

    const handleScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = container;
      const isAtBottom = scrollHeight - scrollTop - clientHeight < 50;
      isUserScrollingRef.current = !isAtBottom;
    };

    container.addEventListener('scroll', handleScroll);
    return () => container.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!loading && messages.length > 0) {
      const currentLength = messages.length;
      const hasNewMessage = currentLength > prevMessagesLengthRef.current;
      
      if (isFirstLoad) {
        setTimeout(() => {
          if (messagesContainerRef.current) {
            messagesContainerRef.current.scrollTop = 0;
          }
        }, 100);
        setIsFirstLoad(false);
        prevMessagesLengthRef.current = currentLength;
        return;
      }
      
      if (hasNewMessage && !isUserScrollingRef.current) {
        setTimeout(() => {
          if (messagesEndRef.current) {
            messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
          }
        }, 150);
        prevMessagesLengthRef.current = currentLength;
      } else if (hasNewMessage) {
        prevMessagesLengthRef.current = currentLength;
      } else {
        prevMessagesLengthRef.current = currentLength;
      }
    }
  }, [messages, loading, isFirstLoad]);

  const scrollToBottom = useCallback(() => {
    isUserScrollingRef.current = false;
    setTimeout(() => {
      if (messagesEndRef.current) {
        messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
      }
    }, 100);
  }, []);

  useEffect(() => {
    if (userId && !loading) {
      setTimeout(() => {
        if (messagesContainerRef.current) {
          messagesContainerRef.current.scrollTop = 0;
        }
      }, 200);
    }
  }, [userId, loading]);

  const clearMessages = async () => {
    if (!conversationId) {
      toast.error('Conversa não encontrada');
      return;
    }
    
    if (!confirm('Tem certeza que deseja apagar todas as mensagens desta conversa?')) return;
    
    try {
      const token = localStorage.getItem('token') || localStorage.getItem('userToken');
      
      if (!token) {
        toast.error('Usuário não autenticado');
        return;
      }

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'https://acompanhantevipp.com/api'}/api/chat/messages/clear/${conversationId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        toast.success('Todas as mensagens foram apagadas!');
        await loadMessages();
        await fetchConversations();
        setTimeout(() => {
          if (messagesContainerRef.current) {
            messagesContainerRef.current.scrollTop = 0;
          }
        }, 300);
      } else if (response.status === 401) {
        toast.error('Sessão expirada. Faça login novamente.');
        window.location.href = '/login';
      } else {
        const errorData = await response.json();
        toast.error(errorData.error || 'Erro ao apagar mensagens');
      }
    } catch (error) {
      console.error('Erro ao apagar mensagens:', error);
      toast.error('Erro ao apagar mensagens');
    }
  };

  const handleSend = async (message: string) => {
    if (sending || !message.trim()) return;
    
    setSending(true);
    setError(null);
    
    try {
      console.log('📤 [ChatWindow] Enviando mensagem para:', userId);
      await sendMessage(userId, message);
      toast.success('Mensagem enviada!');
      
      // ✅ RECARREGA AS MENSAGENS IMEDIATAMENTE
      await loadMessages();
      
      if (onMessageSent) onMessageSent();
      await fetchConversations();
      
      scrollToBottom();
    } catch (error: any) {
      console.error('❌ Erro ao enviar mensagem:', error);
      setError(error.message || 'Erro ao enviar mensagem');
      toast.error(error.message || 'Erro ao enviar mensagem');
    } finally {
      setSending(false);
    }
  };

  const handleFileUpload = async (file: File) => {
    try {
      toast.success(`Arquivo ${file.name} selecionado`);
    } catch (error) {
      toast.error('Erro ao fazer upload do arquivo');
    }
  };

  const getMessageGroups = useCallback(() => {
    const groups: { date: string; messages: any[] }[] = [];
    let currentDate = '';

    messages.forEach((msg) => {
      if (!msg.created_at) return;
      try {
        const date = new Date(msg.created_at).toDateString();
        if (date !== currentDate) {
          currentDate = date;
          groups.push({ date: currentDate, messages: [] });
        }
        groups[groups.length - 1].messages.push(msg);
      } catch (e) {}
    });

    return groups;
  }, [messages]);

  const handleCallClick = () => {
    toast.success('Função de chamada em breve!');
  };

  const handleMoreOptionsClick = () => {
    toast.success('Mais opções em breve!');
  };

  const avatarUrl = otherUser?.avatar || '/images/avatars/default-avatar.svg';

  if (!otherUserId) {
    return (
      <div className="flex items-center justify-center h-full bg-dark/30">
        <div className="text-center">
          <div className="text-4xl mb-3">💬</div>
          <p className="text-gray-400 text-sm">Selecione uma conversa</p>
        </div>
      </div>
    );
  }

  if (loading && messages.length === 0) {
    return (
      <div className="flex items-center justify-center h-full bg-dark/30">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-gold border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-gray-400 text-sm">Carregando mensagens...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-dark/30">
      {showHeader && (
        <div className="flex items-center justify-between p-3 border-b border-gold/10 bg-dark/50 flex-shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {onBack && (
              <button
                onClick={onBack}
                className="p-1.5 hover:bg-gold/10 rounded-lg transition-colors flex-shrink-0"
                aria-label="Voltar"
              >
                <FiArrowLeft size={20} className="text-gray-400 hover:text-gold transition-colors" />
              </button>
            )}
            <div className="w-10 h-10 rounded-full bg-gold/20 flex items-center justify-center overflow-hidden flex-shrink-0">
              <img 
                src={avatarUrl} 
                alt={userName}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.src = '/images/avatars/default-avatar.svg';
                }}
              />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="text-white font-medium truncate">
                {userName || 'Usuário'}
              </h3>
              <div className="flex items-center gap-3 text-xs">
                {otherUser?.online ? (
                  <span className="text-green-400 flex items-center gap-1">
                    <FiCircle className="fill-current" size={8} />
                    Online
                  </span>
                ) : (
                  <span className="text-gray-400 flex items-center gap-1">
                    <FiCircle className="fill-current" size={8} />
                    Offline
                  </span>
                )}
                {otherUser?.city && (
                  <span className="text-gray-400 flex items-center gap-1 truncate">
                    <FiMapPin size={10} className="flex-shrink-0" />
                    <span className="truncate">{otherUser.city}</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 flex-shrink-0">
            <button 
              className="p-2 hover:bg-red-500/10 rounded-lg transition-colors text-gray-400 hover:text-red-500"
              aria-label="Limpar mensagens"
              onClick={clearMessages}
              title="Apagar todas as mensagens"
            >
              <FiTrash2 size={18} />
            </button>
            <button 
              className="p-2 hover:bg-gold/10 rounded-lg transition-colors text-gray-400 hover:text-gold"
              aria-label="Ligar"
              onClick={handleCallClick}
            >
              <FiPhone size={18} />
            </button>
            <button 
              className="p-2 hover:bg-gold/10 rounded-lg transition-colors text-gray-400 hover:text-gold"
              aria-label="Mais opções"
              onClick={handleMoreOptionsClick}
            >
              <FiMoreVertical size={18} />
            </button>
          </div>
        </div>
      )}

      <div 
        ref={messagesContainerRef}
        className="flex-1 overflow-y-auto p-4 space-y-1 bg-dark"
        style={{ scrollBehavior: 'smooth' }}
      >
        {error && (
          <div className="bg-red-500/20 border border-red-500/30 text-red-400 p-3 rounded-xl text-sm">
            {error}
          </div>
        )}
        
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <div className="text-4xl mb-3">💬</div>
              <p className="text-gray-400 text-sm">Nenhuma mensagem ainda</p>
              <p className="text-gray-500 text-xs">Envie uma mensagem para começar</p>
            </div>
          </div>
        ) : (
          getMessageGroups().map((group, idx) => (
            <div key={idx}>
              {group.messages.map((msg: any, msgIdx: number) => {
                // ✅ CORRIGIDO: Comparação correta com currentUserId
                const isOwn = msg.sender_id === currentUserId;
                const showDate = msgIdx === 0;
                
                // ✅ LOG PARA DEBUG
                if (msgIdx === 0) {
                  console.log('🔍 [ChatWindow] Mensagem sample:', {
                    id: msg.id,
                    sender_id: msg.sender_id,
                    currentUserId: currentUserId,
                    isOwn: isOwn
                  });
                }
                
                return (
                  <ChatMessage
                    key={msg.id}
                    message={msg}
                    isOwn={isOwn}
                    showDate={showDate}
                  />
                );
              })}
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="flex-shrink-0 border-t border-gold/10 bg-dark/50">
        <ChatInput 
          onSend={handleSend} 
          onFileUpload={handleFileUpload} 
          disabled={sending}
          placeholder={`Digite uma mensagem para ${userName}...`}
        />
      </div>
    </div>
  );
}