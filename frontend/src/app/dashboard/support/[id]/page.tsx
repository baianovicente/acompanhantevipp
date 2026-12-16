'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { FiArrowLeft, FiClock, FiUser, FiCheckCircle, FiAlertCircle } from 'react-icons/fi';
import { useSupport } from '@/hooks/useSupport';
import { Ticket, TicketMessage } from '@/types/chat';

const STATUS_COLORS = {
  open: 'text-yellow-400',
  in_progress: 'text-blue-400',
  resolved: 'text-green-400',
  closed: 'text-gray-400'
};

const STATUS_LABELS = {
  open: '🟡 Aberto',
  in_progress: '🔵 Em andamento',
  resolved: '🟢 Resolvido',
  closed: '⚫ Fechado'
};

export default function TicketDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { messages, fetchTicketMessages, sendTicketMessage } = useSupport();
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const ticketId = params.id as string;
  
  // ✅ CONTROLE PARA EVITAR MÚLTIPLOS CARREGAMENTOS
  const hasLoaded = useRef(false);
  const isMounted = useRef(true);
  const isLoadingRef = useRef(false);

  // ✅ CARREGAR TICKET APENAS UMA VEZ - SEM POLLING
  const loadTicket = useCallback(async () => {
    // Evita múltiplas chamadas simultâneas
    if (isLoadingRef.current || !isMounted.current) return;
    
    try {
      isLoadingRef.current = true;
      setLoading(true);
      
      // Buscar mensagens do ticket
      await fetchTicketMessages(ticketId);
      
      // Buscar detalhes do ticket
      const token = localStorage.getItem('token');
      if (!token) {
        console.warn('⚠️ Token não encontrado');
        return;
      }
      
      const response = await fetch(`/api/support/tickets/${ticketId}`, {
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok && isMounted.current) {
        const data = await response.json();
        setTicket(data.ticket);
      } else if (response.status === 404) {
        console.error('❌ Ticket não encontrado');
        if (isMounted.current) {
          setTicket(null);
        }
      }
    } catch (error) {
      console.error('❌ Erro ao carregar ticket:', error);
    } finally {
      if (isMounted.current) {
        setLoading(false);
        isLoadingRef.current = false;
      }
    }
  }, [ticketId, fetchTicketMessages]);

  // ✅ CARREGAR APENAS UMA VEZ - SEM POLLING
  useEffect(() => {
    if (!hasLoaded.current && ticketId) {
      hasLoaded.current = true;
      console.log('📩 [TicketDetail] Carregando ticket pela primeira vez');
      loadTicket();
    }

    return () => {
      isMounted.current = false;
    };
  }, [ticketId, loadTicket]);

  // ✅ SCROLL PARA ÚLTIMA MENSAGEM
  useEffect(() => {
    if (messages.length > 0 && !loading) {
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    }
  }, [messages, loading]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || sending) return;

    setSending(true);
    try {
      const result = await sendTicketMessage(ticketId, newMessage);
      if (result) {
        setNewMessage('');
        // ✅ RECARREGAR APENAS UMA VEZ APÓS ENVIAR
        await loadTicket();
      }
    } catch (error) {
      console.error('❌ Erro ao enviar mensagem:', error);
    } finally {
      setSending(false);
    }
  };

  // ✅ RECARREGAR MANUALMENTE (quando o usuário clicar em atualizar)
  const handleRefresh = useCallback(() => {
    if (!isLoadingRef.current) {
      console.log('🔄 [TicketDetail] Recarregando manualmente');
      loadTicket();
    }
  }, [loadTicket]);

  if (loading && !ticket) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-gold border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gold text-lg">Carregando ticket...</p>
        </div>
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="text-center py-16">
        <p className="text-gray-400">Ticket não encontrado</p>
        <button
          onClick={() => router.push('/dashboard/support')}
          className="mt-4 text-gold hover:underline"
        >
          Voltar para suporte
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto p-4">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <button
          onClick={() => router.push('/dashboard/support')}
          className="p-2 hover:bg-white/10 rounded-lg transition-colors"
        >
          <FiArrowLeft size={20} className="text-gray-400" />
        </button>
        <div className="flex-1">
          <h1 className="text-xl font-bold text-white">{ticket.subject}</h1>
          <div className="flex items-center gap-3 text-sm flex-wrap">
            <span className={`font-medium ${STATUS_COLORS[ticket.status as keyof typeof STATUS_COLORS]}`}>
              {STATUS_LABELS[ticket.status as keyof typeof STATUS_LABELS]}
            </span>
            <span className="text-gray-400">•</span>
            <span className="text-gray-400 flex items-center gap-1">
              <FiClock size={14} />
              {new Date(ticket.created_at).toLocaleDateString('pt-BR')}
            </span>
            <span className="text-gray-400">•</span>
            <span className="text-gray-400">Prioridade: {ticket.priority || 'Normal'}</span>
            
            {/* ✅ Botão de atualizar manual */}
            <button
              onClick={handleRefresh}
              disabled={isLoadingRef.current}
              className="ml-auto text-xs text-gold hover:text-yellow-400 transition-colors disabled:opacity-50"
            >
              {isLoadingRef.current ? 'Atualizando...' : '↻ Atualizar'}
            </button>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="bg-dark/30 border border-gold/10 rounded-xl p-4 h-[400px] overflow-y-auto">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-gray-400 text-sm">Nenhuma mensagem ainda</p>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((msg: TicketMessage) => {
              const isOwn = msg.sender_type !== 'admin';
              return (
                <div key={msg.id} className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[75%] ${isOwn ? '' : ''}`}>
                    {!isOwn && (
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-medium text-gold">👑 Suporte</span>
                        <span className="text-[10px] text-gray-500">
                          {new Date(msg.created_at).toLocaleTimeString('pt-BR', { 
                            hour: '2-digit', 
                            minute: '2-digit' 
                          })}
                        </span>
                      </div>
                    )}
                    <div className={`rounded-xl px-4 py-2.5 ${
                      isOwn
                        ? 'bg-gradient-to-r from-gold to-yellow-500 text-dark'
                        : 'bg-white/10 text-white'
                    }`}>
                      <p className="text-sm whitespace-pre-wrap">{msg.message}</p>
                      {isOwn && (
                        <span className="text-[10px] text-dark/60 mt-1 block">
                          {new Date(msg.created_at).toLocaleTimeString('pt-BR', { 
                            hour: '2-digit', 
                            minute: '2-digit' 
                          })}
                        </span>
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

      {/* Input */}
      <form onSubmit={handleSend} className="mt-4 flex gap-3">
        <input
          type="text"
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          placeholder={ticket.status === 'closed' ? 'Este ticket está fechado' : 'Digite sua mensagem...'}
          disabled={ticket.status === 'closed' || sending}
          className="flex-1 px-4 py-3 bg-dark/50 border border-gold/20 rounded-xl text-white placeholder-gray-400 focus:border-gold focus:outline-none disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={!newMessage.trim() || sending || ticket.status === 'closed'}
          className="px-6 py-3 bg-gold text-dark rounded-xl font-medium hover:bg-yellow-400 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {sending ? 'Enviando...' : 'Enviar'}
        </button>
      </form>
      
      {ticket.status === 'closed' && (
        <p className="text-center text-sm text-gray-500 mt-2">
          Este ticket está fechado. Abra um novo ticket para mais suporte.
        </p>
      )}
      
      {/* ✅ INDICADOR DE ÚLTIMA ATUALIZAÇÃO */}
      <div className="text-center text-xs text-gray-500 mt-3">
        Última atualização: {new Date(ticket.updated_at).toLocaleString('pt-BR')}
        <button
          onClick={handleRefresh}
          className="ml-2 text-gold hover:text-yellow-400 transition-colors"
        >
          (atualizar)
        </button>
      </div>
    </div>
  );
}