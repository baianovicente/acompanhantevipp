'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useChat } from '@/contexts/ChatContext';
import { X, Minimize2, Maximize2, HelpCircle, MessageCircle, Send } from 'lucide-react';
import toast from 'react-hot-toast';
import { getApiUrl } from '@/lib/config';

console.log('🔴🔴🔴 [SupportChatFloating] ARQUIVO CARREGADO!');

interface SupportChatFloatingProps {
  className?: string;
}

function formatTime(dateValue: any): string {
  if (!dateValue) return 'agora';
  try {
    const date = new Date(dateValue);
    if (isNaN(date.getTime())) return 'agora';
    return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return 'agora';
  }
}

export default function SupportChatFloating({ className = '' }: SupportChatFloatingProps) {
  console.log('🔵🔵🔵 [SupportChatFloating] COMPONENTE RENDERIZADO!');
  
  const { isSupportChatOpen, closeSupportChat, openSupportChat } = useChat();
  const [isMinimized, setIsMinimized] = useState(false);
  const [inputMessage, setInputMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasUser, setHasUser] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [conversationId, setConversationId] = useState<number | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isPolling, setIsPolling] = useState(false);
  const [userName, setUserName] = useState('');
  const initAttempted = useRef(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const pollingInterval = useRef<NodeJS.Timeout | null>(null);
  const lastMessageCount = useRef(0);

  // ✅ VERIFICA USUÁRIO
  useEffect(() => {
    console.log('🔥 [SupportChatFloating] useEffect executou');
    if (initAttempted.current) return;
    initAttempted.current = true;
    
    try {
      const userData = localStorage.getItem('user');
      console.log('📌 [SupportChatFloating] userData:', userData ? 'EXISTE' : 'NÃO EXISTE');
      
      if (userData) {
        const parsed = JSON.parse(userData);
        console.log('📌 [SupportChatFloating] parsed:', parsed);
        
        const isAdmin = parsed?.role === 'admin' || 
                       parsed?.role === 'super_admin' || 
                       parsed?.is_admin === 1 ||
                       parsed?.user_type === 'admin';
        
        if (!isAdmin && parsed?.id) {
          console.log('✅ [SupportChatFloating] Usuário normal encontrado! ID:', parsed.id);
          setHasUser(true);
          setIsReady(true);
          const name = parsed?.name || parsed?.display_name || parsed?.profile?.display_name || parsed?.email?.split('@')[0] || 'Usuário';
          setUserName(name);
          loadConversations();
          return;
        } else {
          console.log('⚠️ [SupportChatFloating] Usuário é admin, ignorando...');
        }
      }
    } catch (e) {
      console.error('❌ [SupportChatFloating] Erro:', e);
    }
    
    console.log('⚠️ [SupportChatFloating] Nenhum usuário normal encontrado');
    setHasUser(false);
    setIsReady(false);
  }, []);

  // ✅ CARREGAR CONVERSAS
  const loadConversations = async () => {
    try {
      const token = localStorage.getItem('userToken') || localStorage.getItem('token');
      if (!token) return;

      const response = await fetch(getApiUrl('/support/conversations'), {
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
      });

      const data = await response.json();
      console.log('📥 Conversas:', data);

      if (data.success) {
        const convs = data.conversations || [];
        const openConv = convs.find((c: any) => c.status === 'aberto' || c.status === 'open');
        if (openConv) {
          setConversationId(openConv.id);
          setUnreadCount(openConv.unread_count || 0);
          loadMessages(openConv.id);
        } else if (convs.length > 0) {
          setConversationId(convs[0].id);
          setUnreadCount(convs[0].unread_count || 0);
          loadMessages(convs[0].id);
        }
      }
    } catch (error) {
      console.error('Erro ao carregar conversas:', error);
    }
  };

  // ✅ CARREGAR MENSAGENS
  const loadMessages = async (convId: number) => {
    if (!convId) return;
    
    setIsLoading(true);
    try {
      const token = localStorage.getItem('userToken') || localStorage.getItem('token');
      if (!token) return;

      const response = await fetch(getApiUrl(`/support/conversations/${convId}/messages`), {
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
      });

      const data = await response.json();
      console.log('📥 Mensagens:', data);

      if (data.success) {
        const newMessages = data.messages || [];
        const prevCount = lastMessageCount.current;
        lastMessageCount.current = newMessages.length;
        
        setMessages(newMessages);
        
        if (newMessages.length > prevCount && prevCount > 0) {
          const lastMsg = newMessages[newMessages.length - 1];
          if (lastMsg.is_admin === 1 || lastMsg.is_admin === true) {
            setUnreadCount(prev => prev + 1);
            toast.success('📩 Nova mensagem do suporte!', {
              duration: 5000,
              position: 'top-right',
              icon: '💬',
            });
          }
        }
        
        const unread = newMessages.filter((m: any) => m.is_read === 0 && m.is_admin === 1).length;
        setUnreadCount(unread);
      }
    } catch (error) {
      console.error('Erro ao carregar mensagens:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // ✅ CRIAR CONVERSA
  const createConversation = async () => {
    try {
      const token = localStorage.getItem('userToken') || localStorage.getItem('token');
      if (!token) {
        toast.error('Token não encontrado');
        return null;
      }

      const response = await fetch(getApiUrl('/support/conversations'), {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ subject: 'Suporte' })
      });

      const data = await response.json();
      console.log('📥 Conversa criada:', data);

      if (data.success) {
        const newConv = data.conversation;
        toast.success('Conversa criada!');
        return newConv;
      } else {
        toast.error(data.error || 'Erro ao criar conversa');
        return null;
      }
    } catch (error) {
      console.error('Erro ao criar conversa:', error);
      toast.error('Erro ao criar conversa');
      return null;
    }
  };

  // ✅ ENVIAR MENSAGEM
  const sendMessage = async () => {
    const messageText = inputMessage.trim();
    if (!messageText) {
      toast.error('Digite uma mensagem');
      return;
    }

    if (sending) {
      toast.error('Aguarde o envio da mensagem anterior');
      return;
    }

    setSending(true);
    try {
      const token = localStorage.getItem('userToken') || localStorage.getItem('token');
      if (!token) {
        toast.error('Token não encontrado');
        return;
      }

      let convId = conversationId;

      if (!convId) {
        const newConv = await createConversation();
        if (!newConv) return;
        convId = newConv.id;
        setConversationId(convId);
      }

      const response = await fetch(getApiUrl(`/support/conversations/${convId}/messages`), {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: messageText })
      });

      const data = await response.json();
      console.log('📥 Mensagem enviada:', data);

      if (data.success) {
        setInputMessage('');
        toast.success('Mensagem enviada!');
        await loadMessages(convId);
      } else {
        toast.error(data.error || 'Erro ao enviar mensagem');
      }
    } catch (error) {
      console.error('Erro ao enviar mensagem:', error);
      toast.error('Erro ao enviar mensagem');
    } finally {
      setSending(false);
    }
  };

  // ✅ POLLING
  useEffect(() => {
    if (conversationId && isSupportChatOpen) {
      if (pollingInterval.current) clearInterval(pollingInterval.current);
      
      pollingInterval.current = setInterval(() => {
        if (conversationId) loadMessages(conversationId);
      }, 5000);
      
      setIsPolling(true);
    } else {
      if (pollingInterval.current) {
        clearInterval(pollingInterval.current);
        pollingInterval.current = null;
        setIsPolling(false);
      }
    }
    
    return () => {
      if (pollingInterval.current) {
        clearInterval(pollingInterval.current);
        pollingInterval.current = null;
      }
    };
  }, [conversationId, isSupportChatOpen]);

  // ✅ SCROLL
  useEffect(() => {
    if (messages.length > 0 && !isLoading) {
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    }
  }, [messages, isLoading]);

  // ✅ PERMISSÃO DE NOTIFICAÇÃO
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  const handleToggleMinimize = useCallback(() => {
    setIsMinimized(prev => !prev);
    if (isMinimized) setUnreadCount(0);
  }, [isMinimized]);

  const handleClose = useCallback(() => {
    closeSupportChat();
    setIsMinimized(false);
    setUnreadCount(0);
    if (pollingInterval.current) {
      clearInterval(pollingInterval.current);
      pollingInterval.current = null;
    }
  }, [closeSupportChat]);

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  // ✅ SE NÃO TIVER USUÁRIO, NÃO MOSTRA
  if (!hasUser || !isReady) {
    console.log('⚠️ [SupportChatFloating] Retornando null - sem usuário');
    return null;
  }

  // ✅ BOTÃO FLUTUANTE
  if (!isSupportChatOpen) {
    return (
      <div className={`fixed bottom-24 right-4 z-50 ${className}`}>
        <button
          onClick={openSupportChat}
          className="w-14 h-14 bg-gradient-to-r from-gold to-yellow-500 rounded-full shadow-2xl flex items-center justify-center hover:scale-110 transition-all duration-300 group relative"
          aria-label="Abrir chat de suporte"
        >
          <MessageCircle className="w-6 h-6 text-dark" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center animate-pulse">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>
      </div>
    );
  }

  // ✅ JANELA DO CHAT
  return (
    <div className={`fixed bottom-24 right-4 z-50 ${className}`}>
      <div className="bg-dark-light rounded-2xl shadow-2xl border border-gold/20 overflow-hidden" style={{ width: '380px', maxWidth: 'calc(100vw - 32px)' }}>
        {/* HEADER */}
        <div className="bg-gradient-to-r from-gold/90 to-gold px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <HelpCircle className="w-5 h-5 text-dark flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <h3 className="text-dark font-semibold text-sm truncate">Suporte</h3>
              <p className="text-dark/70 text-xs truncate flex items-center gap-2">
                <span className="truncate max-w-[80px]">{userName}</span>
                {isPolling && (
                  <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse inline-block" />
                )}
                {unreadCount > 0 && (
                  <span className="bg-red-500 text-white text-xs px-2 py-0.5 rounded-full">
                    {unreadCount} novas
                  </span>
                )}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button onClick={handleToggleMinimize} className="p-1 hover:bg-dark/10 rounded-lg transition-colors text-dark">
              {isMinimized ? <Maximize2 className="w-4 h-4" /> : <Minimize2 className="w-4 h-4" />}
            </button>
            <button onClick={handleClose} className="p-1 hover:bg-dark/10 rounded-lg transition-colors text-dark">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* MENSAGENS */}
        {!isMinimized && (
          <>
            <div className="h-96 overflow-y-auto px-4 py-3 bg-dark">
              {isLoading ? (
                <div className="flex items-center justify-center h-full">
                  <div className="animate-spin rounded-full h-8 w-8 border-4 border-gold border-t-transparent" />
                </div>
              ) : messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center">
                  <HelpCircle className="w-12 h-12 text-gold/30 mb-3" />
                  <p className="text-gray-400 text-sm">Nenhuma mensagem ainda</p>
                  <p className="text-gray-500 text-xs mt-1">Envie uma mensagem para começar</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {messages.map((msg) => {
                    const isOwn = msg.is_admin === 0 || msg.is_admin === false;
                    return (
                      <div key={msg.id} className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[80%] rounded-2xl px-3 py-2 shadow-sm ${
                          isOwn 
                            ? 'bg-gold text-dark' 
                            : 'bg-blue-900/30 text-blue-200 border border-blue-500/20'
                        }`}>
                          {!isOwn && (
                            <div className="text-xs font-medium text-blue-400 mb-1">👨‍💼 Suporte</div>
                          )}
                          <p className="text-sm whitespace-pre-wrap break-words">{msg.message}</p>
                          <div className={`text-[10px] mt-1 ${isOwn ? 'text-dark/60' : 'text-gray-500'}`}>
                            {formatTime(msg.created_at)}
                            {!isOwn && !msg.is_read && (
                              <span className="ml-2 text-blue-400 text-[8px]">● Novo</span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>
              )}
            </div>

            {/* INPUT */}
            <div className="border-t border-gold/10 px-4 py-3 bg-dark/50">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Digite sua mensagem..."
                  disabled={sending}
                  className="flex-1 rounded-lg bg-dark-light border border-gold/20 px-3 py-2 text-sm text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-gold/50 focus:border-transparent disabled:opacity-50"
                />
                <button
                  onClick={sendMessage}
                  disabled={!inputMessage.trim() || sending}
                  className="px-4 py-2 bg-gold text-dark rounded-lg hover:bg-gold/80 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {sending ? (
                    <div className="w-4 h-4 border-2 border-dark border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                </button>
              </div>
              {!conversationId && !isLoading && (
                <button 
                  onClick={sendMessage} 
                  className="w-full mt-2 text-xs text-gold hover:text-gold/80 font-medium"
                >
                  Iniciar novo chat de suporte →
                </button>
              )}
              <div className="text-center text-[10px] text-gray-500 mt-2">
                {isPolling ? '🟢 Conectado' : '🔴 Desconectado'} - Respostas em tempo real
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}