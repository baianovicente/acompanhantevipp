'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { FiMessageCircle, FiUser, FiX, FiSend, FiArrowLeft } from 'react-icons/fi';
import { useChat } from '@/hooks/useChat';
import { toast } from 'react-hot-toast';

let chatInitialized = false;
let chatInitPromise: Promise<void> | null = null;

export function FacebookMessageIcon() {
  const router = useRouter();
  const { 
    conversations, 
    messages, // ✅ USANDO O ESTADO DO HOOK
    fetchConversations, 
    fetchMessages, 
    sendMessage, 
    markAsRead, 
    fetchUnreadCount
  } = useChat();
  
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedConversation, setSelectedConversation] = useState<any>(null);
  const [newMessage, setNewMessage] = useState('');
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const forceIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const lastUnreadCountRef = useRef<number>(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const componentMountedRef = useRef(true);
  const initAttemptedRef = useRef(false);
  const currentUserIdRef = useRef<string | null>(null);
  const lastMessageCountRef = useRef<number>(0);

  // 🔧 PEGAR USER ID DO TOKEN
  useEffect(() => {
    try {
      const token = localStorage.getItem('userToken') || localStorage.getItem('token');
      if (token) {
        try {
          const payload = JSON.parse(atob(token.split('.')[1]));
          const userId = payload.userId || payload.id || payload.sub || payload.user_id;
          if (userId) {
            currentUserIdRef.current = userId;
            console.log('👤 Current User ID:', userId);
          }
        } catch (e) {}
      }
    } catch (e) {}
  }, []);

  // Detecta mobile
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Inicializar áudio
  useEffect(() => {
    if (typeof window !== 'undefined') {
      audioRef.current = new Audio('/sounds/notification.mp3');
      audioRef.current.preload = 'auto';
      audioRef.current.volume = 0.5;
    }
  }, []);

  // 🔧 INICIALIZAÇÃO
  useEffect(() => {
    if (initAttemptedRef.current) return;
    initAttemptedRef.current = true;

    const initializeChat = async () => {
      if (chatInitialized) {
        setIsInitialized(true);
        return;
      }

      if (chatInitPromise) {
        await chatInitPromise;
        setIsInitialized(true);
        return;
      }

      chatInitPromise = (async () => {
        try {
          console.log('🚀 Inicializando chat...');
          await fetchConversations();
          chatInitialized = true;
          setIsInitialized(true);
          console.log('✅ Chat inicializado');
        } catch (error) {
          console.error('❌ Erro:', error);
          chatInitialized = false;
        } finally {
          chatInitPromise = null;
        }
      })();

      await chatInitPromise;
    };

    initializeChat();

    return () => {
      componentMountedRef.current = false;
    };
  }, [fetchConversations]);

  // ✅ ATUALIZA MENSAGENS QUANDO O HOOK ATUALIZA
  useEffect(() => {
    if (isChatOpen && selectedConversation) {
      const currentLength = messages.length;
      if (currentLength !== lastMessageCountRef.current) {
        console.log('🔄 Mensagens atualizadas no hook:', currentLength);
        lastMessageCountRef.current = currentLength;
        // Scroll para o final
        setTimeout(() => {
          if (messagesEndRef.current) {
            messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
          }
        }, 100);
      }
    }
  }, [messages, isChatOpen, selectedConversation]);

  // 🔧 POLLING
  useEffect(() => {
    if (!isInitialized) return;

    intervalRef.current = setInterval(() => {
      if (!componentMountedRef.current) {
        clearInterval(intervalRef.current!);
        intervalRef.current = null;
        return;
      }
      fetchConversations();
      // ✅ SE TIVER CONVERSA ABERTA, RECARREGA AS MENSAGENS
      if (isChatOpen && selectedConversation) {
        fetchMessages(selectedConversation.other_user.id);
      }
    }, 3000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [isInitialized, fetchConversations, fetchMessages, isChatOpen, selectedConversation]);

  // 🔧 FUNÇÃO PARA CALCULAR MENSAGENS DE OUTROS USUÁRIOS
  const calculateUnreadFromOthers = useCallback(() => {
    const currentUserId = currentUserIdRef.current;
    let count = 0;
    
    conversations.forEach((conv: any) => {
      if (conv.sender_id && currentUserId && conv.sender_id !== currentUserId) {
        const unread = parseInt(conv.unread_count) || 0;
        count += unread;
        if (unread > 0) {
          console.log(`📊 Mensagem de OUTRO: ${conv.other_user.name}, sender_id: ${conv.sender_id}, unread: ${unread}`);
        }
      }
    });
    
    return count;
  }, [conversations]);

  // 🔧 ATUALIZA BADGE
  useEffect(() => {
    if (!isInitialized) return;

    const count = calculateUnreadFromOthers();
    
    console.log(`📊 [BADGE] Total de mensagens de OUTROS: ${count}`);
    
    if (lastUnreadCountRef.current !== count) {
      console.log(`🔴 BADGE ATUALIZADO: ${count}`);
      lastUnreadCountRef.current = count;
      setUnreadCount(count);
    }
  }, [conversations, isInitialized, calculateUnreadFromOthers]);

  // 🔧 FORÇA ATUALIZAÇÃO DO BADGE
  useEffect(() => {
    if (!isInitialized) return;

    forceIntervalRef.current = setInterval(() => {
      const count = calculateUnreadFromOthers();
      
      if (count !== unreadCount) {
        console.log(`🔄 FORÇANDO BADGE: ${count}`);
        setUnreadCount(count);
        lastUnreadCountRef.current = count;
      }
    }, 2000);

    return () => {
      if (forceIntervalRef.current) {
        clearInterval(forceIntervalRef.current);
        forceIntervalRef.current = null;
      }
    };
  }, [isInitialized, unreadCount, calculateUnreadFromOthers]);

  const loadMessages = async (userId: string) => {
    if (loading) return;
    setLoading(true);
    try {
      console.log('📩 Carregando mensagens para:', userId);
      await fetchMessages(userId);
      lastMessageCountRef.current = messages.length;
      // Scroll para o final
      setTimeout(() => {
        if (messagesEndRef.current) {
          messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
        }
      }, 200);
    } catch (error) {
      console.error('Erro ao carregar mensagens:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenConversation = async (conv: any) => {
    setSelectedConversation(conv);
    setIsChatOpen(true);
    lastMessageCountRef.current = 0;
    await loadMessages(conv.other_user.id);
    
    // 🔧 SÓ MARCA COMO LIDA SE HOUVER MENSAGENS NÃO LIDAS DE OUTRO USUÁRIO
    const currentUserId = currentUserIdRef.current;
    const isFromOther = conv.sender_id && currentUserId && conv.sender_id !== currentUserId;
    
    if (conv.unread_count > 0 && isFromOther) {
      console.log(`📖 Marcando conversa ${conv.id} como lida...`);
      await markAsRead(conv.id);
      await fetchConversations();
      await fetchUnreadCount();
      
      // 🔧 RECALCULA O BADGE
      const count = calculateUnreadFromOthers();
      setUnreadCount(count);
      lastUnreadCountRef.current = count;
      console.log(`✅ Badge resetado para: ${count}`);
    }
  };

  const handleBackToList = () => {
    setIsChatOpen(false);
    setSelectedConversation(null);
    setNewMessage('');
    lastMessageCountRef.current = 0;
    fetchConversations();
    fetchUnreadCount();
  };

  const handleSendMessage = async () => {
    const trimmedMessage = newMessage.trim();
    if (!trimmedMessage || !selectedConversation || isSending) return;

    setIsSending(true);
    try {
      await sendMessage(selectedConversation.other_user.id, trimmedMessage);
      setNewMessage('');
      await loadMessages(selectedConversation.other_user.id);
      await fetchConversations();
      await fetchUnreadCount();
      if (inputRef.current) {
        inputRef.current.focus();
      }
    } catch (error) {
      console.error('❌ Erro ao enviar mensagem:', error);
      toast.error('Erro ao enviar mensagem');
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !isSending) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNewMessage(e.target.value);
  };

  const formatTime = (date: string | null | undefined) => {
    if (!date) return '';
    try {
      const parsedDate = new Date(date);
      if (isNaN(parsedDate.getTime())) return '';

      const now = new Date();
      const diffMs = now.getTime() - parsedDate.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMs / 3600000);
      const diffDays = Math.floor(diffMs / 86400000);

      if (diffMins < 1) return 'agora';
      if (diffMins < 60) return `${diffMins}min`;
      if (diffHours < 24) return `${diffHours}h`;
      if (diffDays < 7) return `${diffDays}d`;
      return parsedDate.toLocaleDateString('pt-BR');
    } catch {
      return '';
    }
  };

  const formatTimeFull = (date: string) => {
    if (!date) return '';
    try {
      const d = new Date(date);
      if (isNaN(d.getTime())) return '';
      return d.toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return '';
    }
  };

  const getLastMessage = (conv: any) => {
    if (conv.last_message && conv.last_message.trim() !== '') {
      return conv.last_message;
    }
    return 'Nenhuma mensagem ainda';
  };

  const closePopup = () => {
    setIsOpen(false);
    setIsChatOpen(false);
    setSelectedConversation(null);
    setNewMessage('');
    lastMessageCountRef.current = 0;
  };

  const togglePopup = () => {
    if (isChatOpen) {
      setIsChatOpen(false);
      setSelectedConversation(null);
      setNewMessage('');
      lastMessageCountRef.current = 0;
    }
    setIsOpen(!isOpen);
    if (!isOpen) {
      fetchConversations();
      fetchUnreadCount();
    }
  };

  if (!isInitialized) {
    return (
      <div className="relative">
        <button className="relative p-2 hover:bg-white/10 rounded-full transition-colors" aria-label="Mensagens">
          <FiMessageCircle size={24} className="text-gray-300" />
        </button>
      </div>
    );
  }

  const hasMessage = newMessage.trim().length > 0;

  return (
    <div className="relative" ref={popupRef}>
      <button
        onClick={togglePopup}
        className="relative p-2 hover:bg-white/10 rounded-full transition-colors active:scale-95"
        aria-label="Mensagens"
        type="button"
      >
        <FiMessageCircle size={24} className="text-gray-300 hover:text-white" />

        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full min-w-[20px] h-5 flex items-center justify-center px-1.5 animate-pulse shadow-lg shadow-red-500/30">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <>
          {isMobile && (
            <div
              className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm"
              onClick={closePopup}
            />
          )}

          <div
            className={`
              ${isMobile
                ? 'fixed inset-x-0 bottom-0 top-[60px] z-50 rounded-t-2xl'
                : 'absolute right-0 mt-2 z-50 rounded-2xl'
              }
              bg-[#1a1a2e] border border-gold/10 shadow-2xl overflow-hidden
              ${isMobile ? 'w-full' : 'w-[380px]'}
            `}
            style={isMobile ? { height: 'calc(100vh - 60px)' } : {}}
          >
            <div className="flex items-center justify-between p-4 border-b border-gold/10 bg-[#1a1a2e]/50">
              {isChatOpen ? (
                <div className="flex items-center gap-3 w-full">
                  <button
                    onClick={handleBackToList}
                    className="p-1 hover:bg-white/10 rounded-lg transition-colors"
                    type="button"
                  >
                    <FiArrowLeft size={20} className="text-gray-400" />
                  </button>
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <div className="w-8 h-8 rounded-full bg-gold/20 flex items-center justify-center overflow-hidden flex-shrink-0">
                      {selectedConversation?.other_user.avatar ? (
                        <img
                          src={selectedConversation.other_user.avatar}
                          alt={selectedConversation.other_user.name}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.currentTarget.src = '/images/avatars/default-avatar.svg';
                          }}
                        />
                      ) : (
                        <FiUser className="text-gold" size={16} />
                      )}
                    </div>
                    <span className="text-white font-medium text-sm truncate">
                      {selectedConversation?.other_user.name || 'Usuário'}
                    </span>
                  </div>
                  <button
                    onClick={closePopup}
                    className="ml-auto p-1 hover:bg-white/10 rounded-lg transition-colors flex-shrink-0"
                    type="button"
                  >
                    <FiX size={20} className="text-gray-400" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-between w-full">
                  <h3 className="text-white font-semibold flex items-center gap-2">
                    <FiMessageCircle className="text-gold" size={18} />
                    Conversas
                    {unreadCount > 0 && (
                      <span className="bg-red-500 text-white text-xs font-bold rounded-full px-2 py-0.5">
                        {unreadCount}
                      </span>
                    )}
                  </h3>
                  <button
                    onClick={() => {
                      closePopup();
                      router.push('/dashboard/chat');
                    }}
                    className="text-xs text-gold hover:text-gold/80 transition-colors"
                    type="button"
                  >
                    Ver todas
                  </button>
                </div>
              )}
            </div>

            {isChatOpen ? (
              <div className="flex flex-col" style={{ height: isMobile ? 'calc(100vh - 120px)' : '400px' }}>
                <div className="flex-1 overflow-y-auto p-4 space-y-2">
                  {loading && messages.length === 0 ? (
                    <div className="flex items-center justify-center h-full">
                      <div className="w-6 h-6 border-2 border-gold border-t-transparent rounded-full animate-spin" />
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="flex items-center justify-center h-full">
                      <div className="text-center">
                        <div className="text-4xl mb-2">💬</div>
                        <p className="text-gray-400 text-sm">Nenhuma mensagem</p>
                        <p className="text-gray-500 text-xs">Envie uma mensagem para começar</p>
                      </div>
                    </div>
                  ) : (
                    messages.map((msg) => {
                      const messageContent = msg.content || msg.message || '';
                      const isOwn = msg.sender_id === currentUserIdRef.current;
                      return (
                        <div
                          key={msg.id}
                          className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`max-w-[80%] px-4 py-2 rounded-2xl ${
                              isOwn
                                ? 'bg-gold text-dark'
                                : 'bg-white/10 text-white'
                            }`}
                          >
                            {!isOwn && msg.sender_name && (
                              <div className="text-xs text-gold/70 mb-1">
                                {msg.sender_name}
                              </div>
                            )}
                            <p className="text-sm break-words">{messageContent || 'Mensagem vazia'}</p>
                            <span className={`text-[10px] ${isOwn ? 'text-dark/60' : 'text-gray-400'} mt-1 block`}>
                              {formatTimeFull(msg.created_at)}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                <div className="p-3 border-t border-gold/10 bg-[#1a1a2e]/30">
                  <div className="flex items-center gap-2 bg-[#1a1a2e]/50 rounded-xl px-3 py-1 border border-gold/20">
                    <input
                      ref={inputRef}
                      type="text"
                      value={newMessage}
                      onChange={handleInputChange}
                      onKeyDown={handleKeyDown}
                      placeholder="Digite uma mensagem..."
                      disabled={isSending}
                      className="flex-1 bg-transparent text-white placeholder-gray-400 focus:outline-none py-2 text-sm disabled:opacity-50"
                      autoFocus
                    />
                    <button
                      onClick={handleSendMessage}
                      disabled={!hasMessage || isSending}
                      className={`p-2 rounded-lg transition-colors ${
                        hasMessage && !isSending
                          ? 'text-gold hover:bg-gold/10 cursor-pointer'
                          : 'text-gray-500 cursor-not-allowed opacity-50'
                      }`}
                      type="button"
                    >
                      {isSending ? (
                        <div className="w-4 h-4 border-2 border-gold border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <FiSend size={18} />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="max-h-[400px] overflow-y-auto">
                {conversations.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="text-4xl mb-3">💬</div>
                    <p className="text-gray-400 text-sm">Nenhuma conversa</p>
                    <p className="text-gray-500 text-xs">Suas conversas aparecerão aqui</p>
                  </div>
                ) : (
                  <div>
                    {conversations.map((conv) => {
                      const currentUserId = currentUserIdRef.current;
                      const isOwnMessage = conv.sender_id === currentUserId;
                      const showUnreadBadge = !isOwnMessage && conv.unread_count > 0;
                      
                      return (
                        <button
                          key={conv.id}
                          onClick={() => handleOpenConversation(conv)}
                          className={`w-full flex items-center gap-3 p-3 hover:bg-white/5 transition-colors text-left border-b border-gold/5 ${
                            showUnreadBadge ? 'bg-gold/5' : ''
                          }`}
                          type="button"
                        >
                          <div className="relative flex-shrink-0">
                            <div className="w-12 h-12 rounded-full bg-gold/20 flex items-center justify-center overflow-hidden">
                              {conv.other_user.avatar ? (
                                <img
                                  src={conv.other_user.avatar}
                                  alt={conv.other_user.name}
                                  className="w-full h-full object-cover"
                                  onError={(e) => {
                                    e.currentTarget.src = '/images/avatars/default-avatar.svg';
                                  }}
                                />
                              ) : (
                                <FiUser className="text-gold" size={20} />
                              )}
                            </div>
                            {conv.other_user.online && (
                              <span className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-green-400 rounded-full border-2 border-[#1a1a2e]" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                              <span className={`text-sm truncate ${showUnreadBadge ? 'text-white font-semibold' : 'text-gray-300'}`}>
                                {conv.other_user.name || 'Usuário'}
                              </span>
                              <span className="text-[10px] text-gray-400 flex-shrink-0 ml-2">
                                {formatTime(conv.last_message_at)}
                              </span>
                            </div>
                            <p className={`text-xs truncate ${showUnreadBadge ? 'text-white' : 'text-gray-400'}`}>
                              {getLastMessage(conv)}
                            </p>
                          </div>
                          {showUnreadBadge && (
                            <span className="min-w-[20px] h-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1.5 flex-shrink-0">
                              {conv.unread_count > 99 ? '99+' : conv.unread_count}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}