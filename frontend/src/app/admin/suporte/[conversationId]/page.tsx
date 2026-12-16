'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { 
    ArrowLeft,
    Send,
    MessageCircle,
    Clock,
    CheckCircle,
    AlertCircle,
    XCircle,
    Check,
    User
} from 'lucide-react';
import toast from 'react-hot-toast';

function formatDate(dateValue: any): string {
    if (!dateValue) return 'agora mesmo';
    try {
        const date = new Date(dateValue);
        if (!isNaN(date.getTime())) {
            return formatDistanceToNow(date, { addSuffix: true, locale: ptBR });
        }
        return 'agora mesmo';
    } catch (error) {
        return 'agora mesmo';
    }
}

export default function AdminSupportChatPage() {
    const params = useParams();
    const router = useRouter();
    const conversationId = params?.conversationId as string;
    
    const [messages, setMessages] = useState<any[]>([]);
    const [conversation, setConversation] = useState<any>(null);
    const [inputMessage, setInputMessage] = useState('');
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [isAdmin, setIsAdmin] = useState(false);
    const [adminUser, setAdminUser] = useState<any>(null);
    const [showStatusMenu, setShowStatusMenu] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLTextAreaElement>(null);

    // ✅ VERIFICA ADMIN - PRIORIZA adminUser
    useEffect(() => {
        try {
            // ✅ PRIMEIRO: TENTA adminUser
            const adminToken = localStorage.getItem('adminToken');
            const adminUserData = localStorage.getItem('adminUser');
            
            if (adminToken && adminUserData) {
                const parsed = JSON.parse(adminUserData);
                setAdminUser(parsed);
                const isAdminUser = parsed?.role === 'admin' || 
                                   parsed?.role === 'super_admin' || 
                                   parsed?.is_admin === 1 ||
                                   parsed?.user_type === 'admin';
                setIsAdmin(isAdminUser);
                console.log('📌 Admin logado:', parsed?.email);
                return;
            }
            
            // ✅ FALLBACK: user normal
            const userData = localStorage.getItem('user');
            if (userData) {
                const parsed = JSON.parse(userData);
                const isAdminUser = parsed?.role === 'admin' || 
                                   parsed?.role === 'super_admin' || 
                                   parsed?.is_admin === 1 ||
                                   parsed?.user_type === 'admin';
                if (isAdminUser) {
                    setAdminUser(parsed);
                    setIsAdmin(true);
                    console.log('📌 Admin logado via fallback:', parsed?.email);
                }
            }
        } catch (error) {
            console.error('Erro ao verificar admin:', error);
        }
    }, []);

    // ✅ CARREGAR MENSAGENS
    const loadMessages = async () => {
        if (!conversationId || !isAdmin) return;
        
        setLoading(true);
        try {
            const token = localStorage.getItem('adminToken') || localStorage.getItem('token');
            if (!token) {
                console.log('⚠️ Sem token');
                return;
            }
            
            const response = await fetch(`https://acompanhantevipp.com/api/support/admin/conversations/${conversationId}/messages`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
            
            const data = await response.json();
            console.log('📥 Mensagens:', data);
            
            if (data.success) {
                setMessages(data.messages || []);
            }
        } catch (error) {
            console.error('❌ Erro ao carregar mensagens:', error);
            toast.error('Erro ao carregar mensagens');
        } finally {
            setLoading(false);
        }
    };

    // ✅ CARREGAR CONVERSA
    const loadConversation = async () => {
        if (!conversationId || !isAdmin) return;
        
        try {
            const token = localStorage.getItem('adminToken') || localStorage.getItem('token');
            if (!token) return;
            
            const response = await fetch(`https://acompanhantevipp.com/api/support/admin/conversations`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
            
            const data = await response.json();
            console.log('📥 Lista de conversas:', data);
            
            if (data.success) {
                const found = data.conversations?.find((c: any) => String(c.id) === String(conversationId));
                if (found) {
                    setConversation(found);
                    console.log('✅ Conversa encontrada:', found);
                }
            }
        } catch (error) {
            console.error('❌ Erro ao carregar conversa:', error);
        }
    };

    // ✅ ATUALIZAR STATUS
    const updateStatus = async (status: string) => {
        if (!conversationId || !isAdmin) return;
        
        try {
            const token = localStorage.getItem('adminToken') || localStorage.getItem('token');
            if (!token) return;
            
            const response = await fetch(`https://acompanhantevipp.com/api/support/admin/conversations/${conversationId}/status`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ status })
            });
            
            const data = await response.json();
            console.log('📥 Status atualizado:', data);
            
            if (data.success) {
                toast.success('Status atualizado!');
                setShowStatusMenu(false);
                setConversation((prev: any) => ({ ...prev, status }));
            } else {
                toast.error('Erro ao atualizar status');
            }
        } catch (error) {
            console.error('❌ Erro ao atualizar status:', error);
            toast.error('Erro ao atualizar status');
        }
    };

    // ✅ CARREGAR DADOS
    useEffect(() => {
        if (conversationId && isAdmin) {
            loadMessages();
            loadConversation();
        }
    }, [conversationId, isAdmin]);

    // ✅ SCROLL
    useEffect(() => {
        if (messages.length > 0 && !loading) {
            setTimeout(() => {
                messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
            }, 100);
        }
    }, [messages, loading]);

    // ✅ ENVIAR MENSAGEM COMO ADMIN
    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        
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
            const token = localStorage.getItem('adminToken') || localStorage.getItem('token');
            if (!token) {
                toast.error('Token não encontrado');
                return;
            }
            
            const response = await fetch(`https://acompanhantevipp.com/api/support/admin/conversations/${conversationId}/messages`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ message: messageText })
            });
            
            const data = await response.json();
            
            if (data.success) {
                setInputMessage('');
                toast.success('Mensagem enviada!');
                await loadMessages();
                await loadConversation();
            } else {
                toast.error('Erro ao enviar mensagem');
            }
        } catch (error) {
            console.error('❌ Erro ao enviar mensagem:', error);
            toast.error('Erro ao enviar mensagem');
        } finally {
            setSending(false);
        }
    };

    const getStatusBadge = (status: string) => {
        const statusMap: Record<string, { color: string; icon: any; label: string }> = {
            'aberto': { color: 'bg-yellow-900/30 text-yellow-400 border-yellow-500/30', icon: AlertCircle, label: 'Aberto' },
            'em_atendimento': { color: 'bg-blue-900/30 text-blue-400 border-blue-500/30', icon: Clock, label: 'Em atendimento' },
            'resolvido': { color: 'bg-green-900/30 text-green-400 border-green-500/30', icon: CheckCircle, label: 'Resolvido' },
            'fechado': { color: 'bg-gray-700/30 text-gray-400 border-gray-500/30', icon: XCircle, label: 'Fechado' }
        };
        return statusMap[status] || statusMap['aberto'];
    };

    // ✅ SE NÃO FOR ADMIN
    if (!adminUser || !isAdmin) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-dark">
                <div className="text-center">
                    <div className="w-20 h-20 bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-4 border border-red-500/30">
                        <XCircle className="w-10 h-10 text-red-500" />
                    </div>
                    <h2 className="text-2xl font-bold text-red-500">Acesso negado</h2>
                    <p className="text-gray-400 mt-2">Você não tem permissão para acessar esta página.</p>
                    <Link 
                        href="/admin/suporte"
                        className="mt-4 inline-block px-6 py-2 bg-gold/10 hover:bg-gold/20 text-gold border border-gold/30 rounded-lg transition-colors"
                    >
                        Voltar ao painel
                    </Link>
                </div>
            </div>
        );
    }

    const status = conversation ? getStatusBadge(conversation.status) : null;

    return (
        <div className="min-h-screen bg-dark flex flex-col">
            {/* Header */}
            <div className="bg-dark-light/80 backdrop-blur-sm border-b border-gold/10 sticky top-0 z-10">
                <div className="max-w-4xl mx-auto px-4">
                    <div className="flex items-center justify-between h-16">
                        <div className="flex items-center gap-3 min-w-0">
                            <Link 
                                href="/admin/suporte"
                                className="p-2 hover:bg-gold/10 rounded-lg transition-colors text-gray-400 hover:text-gold flex-shrink-0"
                            >
                                <ArrowLeft className="w-5 h-5" />
                            </Link>
                            <div className="min-w-0">
                                <h2 className="font-semibold text-gray-200 truncate flex items-center gap-2">
                                    <User className="w-4 h-4 text-gold/60" />
                                    {conversation?.user_name || 'Usuário'}
                                </h2>
                                <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-xs text-gray-500 truncate max-w-[150px]">
                                        {conversation?.user_email || 'Sem email'}
                                    </span>
                                    {status && (
                                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${status.color} flex-shrink-0`}>
                                            <status.icon className="w-3 h-3" />
                                            {status.label}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                            <div className="relative">
                                <button
                                    onClick={() => setShowStatusMenu(!showStatusMenu)}
                                    className="px-3 py-1.5 text-sm bg-gold/10 hover:bg-gold/20 text-gold border border-gold/30 rounded-lg transition-colors flex items-center gap-2"
                                >
                                    <Check className="w-4 h-4" />
                                    <span className="hidden sm:inline">Status</span>
                                </button>
                                {showStatusMenu && (
                                    <>
                                        <div 
                                            className="fixed inset-0 z-10"
                                            onClick={() => setShowStatusMenu(false)}
                                        />
                                        <div className="absolute right-0 mt-2 w-48 bg-dark-light border border-gold/10 rounded-lg shadow-xl py-1 z-20 backdrop-blur-sm">
                                            {['aberto', 'em_atendimento', 'resolvido', 'fechado'].map((statusOption) => {
                                                const s = getStatusBadge(statusOption);
                                                const StatusIconOption = s.icon;
                                                return (
                                                    <button
                                                        key={statusOption}
                                                        onClick={() => updateStatus(statusOption)}
                                                        className="w-full px-4 py-2 text-sm text-gray-300 hover:bg-gold/10 hover:text-gold flex items-center gap-2 transition-colors"
                                                    >
                                                        <span className={s.color}>
                                                            <StatusIconOption className="w-4 h-4" />
                                                        </span>
                                                        {s.label}
                                                        {conversation?.status === statusOption && (
                                                            <Check className="w-4 h-4 text-gold ml-auto" />
                                                        )}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </>
                                )}
                            </div>
                            <MessageCircle className="w-5 h-5 text-gold/60 hidden sm:block" />
                        </div>
                    </div>
                </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-4 py-4 max-w-4xl mx-auto w-full">
                <div className="space-y-4">
                    {loading && messages.length === 0 ? (
                        <div className="text-center py-8">
                            <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-gold border-t-transparent"></div>
                            <p className="mt-2 text-gray-400">Carregando mensagens...</p>
                        </div>
                    ) : messages.length === 0 ? (
                        <div className="text-center py-12">
                            <div className="w-16 h-16 bg-gold/5 rounded-full flex items-center justify-center mx-auto mb-4 border border-gold/20">
                                <MessageCircle className="w-8 h-8 text-gold/40" />
                            </div>
                            <h3 className="text-lg font-medium text-gold/80 mb-2">
                                Nenhuma mensagem ainda
                            </h3>
                            <p className="text-gray-400 text-sm">
                                Aguardando o usuário enviar uma mensagem
                            </p>
                        </div>
                    ) : (
                        <>
                            {messages.map((msg: any) => {
                                // ✅ CORRIGIDO: IDENTIFICA CORRETAMENTE QUEM ENVIOU
                                const isAdminMsg = msg.is_admin === 1 || msg.is_admin === true;
                                const isUserMsg = !isAdminMsg;
                                
                                return (
                                    <div
                                        key={msg.id}
                                        className={`flex ${isAdminMsg ? 'justify-end' : 'justify-start'}`}
                                    >
                                        <div
                                            className={`max-w-[70%] ${
                                                isAdminMsg
                                                    ? 'bg-gold text-dark'
                                                    : 'bg-dark-light text-gray-200 border border-gold/10'
                                            } rounded-2xl px-4 py-3 shadow-sm`}
                                        >
                                            {!isAdminMsg && (
                                                <div className="flex items-center gap-2 mb-1">
                                                    <User className="w-3 h-3 text-gray-400" />
                                                    <span className="text-xs font-medium text-gray-400">
                                                        {msg.sender_name || conversation?.user_name || 'Usuário'}
                                                    </span>
                                                </div>
                                            )}
                                            {isAdminMsg && (
                                                <div className="flex items-center gap-2 mb-1">
                                                    <span className="text-xs font-medium text-dark/60">👨‍💼 Suporte</span>
                                                </div>
                                            )}
                                            <p className="text-sm whitespace-pre-wrap break-words">
                                                {msg.message}
                                            </p>
                                            <div className={`text-[10px] mt-1.5 ${
                                                isAdminMsg ? 'text-dark/60' : 'text-gray-500'
                                            }`}>
                                                {formatDate(msg.created_at)}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                            <div ref={messagesEndRef} />
                        </>
                    )}
                </div>
            </div>

            {/* Input */}
            <div className="bg-dark-light/80 backdrop-blur-sm border-t border-gold/10 sticky bottom-0">
                <div className="max-w-4xl mx-auto px-4 py-3">
                    <form onSubmit={handleSendMessage} className="flex gap-2">
                        <textarea
                            ref={inputRef}
                            value={inputMessage}
                            onChange={(e) => setInputMessage(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                    handleSendMessage(e);
                                }
                            }}
                            placeholder="Digite sua resposta como admin..."
                            rows={1}
                            className="flex-1 resize-none rounded-lg bg-dark border border-gold/20 px-4 py-2 text-sm text-gray-300 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-gold/50 focus:border-transparent"
                            style={{ minHeight: '44px', maxHeight: '120px' }}
                            disabled={loading || sending}
                        />
                        <button
                            type="submit"
                            disabled={!inputMessage.trim() || loading || sending}
                            className="px-4 py-2 bg-gold hover:bg-gold/80 text-dark font-medium rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 flex-shrink-0"
                        >
                            {sending ? (
                                <div className="w-4 h-4 border-2 border-dark border-t-transparent rounded-full animate-spin" />
                            ) : (
                                <Send className="w-4 h-4" />
                            )}
                            <span className="hidden sm:inline">Enviar</span>
                        </button>
                    </form>
                    <div className="text-center text-xs text-gray-500 mt-1">
                        Você está respondendo como <span className="text-gold">Administrador</span>
                    </div>
                </div>
            </div>
        </div>
    );
}