'use client';

import { useState, useEffect } from 'react';
import { MessageCircle, RefreshCw, Trash2, Clock, CheckCircle, AlertCircle, XCircle, Search, Filter, Users, ChevronRight, Calendar } from 'lucide-react';
import Link from 'next/link';
import { formatDistanceToNow, format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import toast from 'react-hot-toast';
import { useRouter } from 'next/navigation';

console.log('🔴🔴🔴 [ADMIN-SUPPORT-PAGE] ARQUIVO CARREGADO!');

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

function formatDateFull(dateValue: any): string {
    if (!dateValue) return '-';
    try {
        const date = new Date(dateValue);
        if (!isNaN(date.getTime())) {
            return format(date, "dd/MM/yyyy HH:mm:ss", { locale: ptBR });
        }
        return '-';
    } catch (error) {
        return '-';
    }
}

export default function AdminSupportPage() {
    console.log('🔵 [ADMIN-SUPPORT-PAGE] Renderizando');
    const router = useRouter();

    const [isAdmin, setIsAdmin] = useState(false);
    const [user, setUser] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [conversations, setConversations] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('todos');
    const [dateFilter, setDateFilter] = useState('');
    const [deletingId, setDeletingId] = useState<number | null>(null);
    const [stats, setStats] = useState({
        total: 0,
        abertos: 0,
        em_atendimento: 0,
        resolvidos: 0,
        fechados: 0,
        total_unread: 0
    });

    // ✅ VERIFICA ADMIN - PRIORIDADE: adminUser > user
    useEffect(() => {
        console.log('🔥 VERIFICANDO ADMIN');
        
        // ✅ PRIMEIRO: TENTA adminUser (admin)
        let adminData = localStorage.getItem('adminUser');
        let token = localStorage.getItem('adminToken');
        
        if (adminData && token) {
            try {
                const parsed = JSON.parse(adminData);
                console.log('📌 Admin encontrado via adminUser:', parsed.email);
                console.log('📌 role:', parsed.role);
                console.log('📌 user_type:', parsed.user_type);
                
                const isAdminUser = parsed?.role === 'admin' || 
                                   parsed?.role === 'super_admin' || 
                                   parsed?.user_type === 'admin';
                
                if (isAdminUser) {
                    setUser(parsed);
                    setIsAdmin(true);
                    setLoading(false);
                    console.log('✅ Admin logado!');
                    return;
                }
            } catch (e) {
                console.error('Erro ao parsear adminUser:', e);
            }
        }
        
        // ✅ SEGUNDO: TENTA user (fallback)
        const userData = localStorage.getItem('user');
        const userToken = localStorage.getItem('token');
        
        if (userData && userToken) {
            try {
                const parsed = JSON.parse(userData);
                console.log('📌 Tentando user (fallback):', parsed.email);
                console.log('📌 role:', parsed.role);
                console.log('📌 user_type:', parsed.user_type);
                
                const isAdminUser = parsed?.role === 'admin' || 
                                   parsed?.role === 'super_admin' || 
                                   parsed?.user_type === 'admin';
                
                if (isAdminUser) {
                    setUser(parsed);
                    setIsAdmin(true);
                    setLoading(false);
                    console.log('✅ Admin logado via fallback!');
                    return;
                }
            } catch (e) {
                console.error('Erro ao parsear user:', e);
            }
        }
        
        console.log('❌ Nenhum admin encontrado');
        setIsAdmin(false);
        setLoading(false);
    }, []);

    // ✅ CARREGAR CONVERSAS
    const loadConversations = async () => {
        if (!isAdmin) {
            console.log('⚠️ Não é admin, ignorando loadConversations');
            return;
        }
        
        setIsLoading(true);
        try {
            const token = localStorage.getItem('adminToken') || localStorage.getItem('token');
            if (!token) {
                toast.error('Token não encontrado');
                return;
            }
            
            let url = 'https://acompanhantevipp.com/api/support/admin/conversations';
            const params = new URLSearchParams();
            if (statusFilter !== 'todos') params.append('status', statusFilter);
            if (searchTerm) params.append('search', searchTerm);
            if (dateFilter) params.append('date', dateFilter);
            if (params.toString()) url += `?${params.toString()}`;
            
            console.log('📤 URL:', url);
            
            const response = await fetch(url, {
                headers: { 
                    'Authorization': `Bearer ${token}`, 
                    'Content-Type': 'application/json' 
                }
            });
            
            const data = await response.json();
            console.log('📥 Conversas:', data);
            
            if (data.success) {
                setConversations(data.conversations || []);
                console.log('✅ Conversas carregadas:', data.conversations?.length || 0);
            } else {
                toast.error(data.error || 'Erro ao carregar conversas');
            }
        } catch (error) {
            console.error('❌ Erro ao carregar conversas:', error);
            toast.error('Erro ao carregar conversas');
        } finally {
            setIsLoading(false);
        }
    };

    // ✅ CARREGAR STATS
    const loadStats = async () => {
        if (!isAdmin) return;
        
        try {
            const token = localStorage.getItem('adminToken') || localStorage.getItem('token');
            if (!token) return;
            
            const response = await fetch('https://acompanhantevipp.com/api/support/admin/stats', {
                headers: { 
                    'Authorization': `Bearer ${token}`, 
                    'Content-Type': 'application/json' 
                }
            });
            
            const data = await response.json();
            console.log('📊 Stats:', data);
            
            if (data.success) {
                setStats({
                    total: data.data?.total || 0,
                    abertos: data.data?.abertos || 0,
                    em_atendimento: data.data?.em_atendimento || 0,
                    resolvidos: data.data?.resolvidos || 0,
                    fechados: data.data?.fechados || 0,
                    total_unread: data.data?.total_unread || 0
                });
                console.log('✅ Stats atualizadas:', stats);
            }
        } catch (error) {
            console.error('❌ Erro ao carregar stats:', error);
        }
    };

    // ✅ EXCLUIR CONVERSA
    const deleteConversation = async (id: number) => {
        if (!confirm('Tem certeza que deseja excluir esta conversa permanentemente?')) return;
        
        setDeletingId(id);
        try {
            const token = localStorage.getItem('adminToken') || localStorage.getItem('token');
            if (!token) return;
            
            const response = await fetch(`https://acompanhantevipp.com/api/support/admin/conversations/${id}`, {
                method: 'DELETE',
                headers: { 
                    'Authorization': `Bearer ${token}`, 
                    'Content-Type': 'application/json' 
                }
            });
            
            const data = await response.json();
            console.log('📥 Delete response:', data);
            
            if (data.success) {
                toast.success('Conversa excluída com sucesso!');
                setConversations(prev => prev.filter(c => c.id !== id));
                await loadStats();
                await loadConversations();
            } else {
                toast.error(data.error || 'Erro ao excluir conversa');
            }
        } catch (error) {
            console.error('❌ Erro ao excluir:', error);
            toast.error('Erro ao excluir conversa');
        } finally {
            setDeletingId(null);
        }
    };

    // ✅ CARREGA DADOS QUANDO ADMIN CONFIRMADO
    useEffect(() => {
        if (isAdmin && !loading) {
            console.log('✅ Admin confirmado! Carregando dados...');
            loadConversations();
            loadStats();
        }
    }, [isAdmin, loading]);

    // ✅ RECARREGA QUANDO FILTROS MUDAREM
    useEffect(() => {
        if (isAdmin && !loading) {
            const timeout = setTimeout(() => {
                loadConversations();
            }, 500);
            return () => clearTimeout(timeout);
        }
    }, [searchTerm, statusFilter, dateFilter, isAdmin, loading]);

    const getStatusBadge = (status: string) => {
        const statusMap: Record<string, { color: string; icon: any; label: string }> = {
            'aberto': { color: 'bg-yellow-900/30 text-yellow-400 border-yellow-500/30', icon: AlertCircle, label: 'Aberto' },
            'em_atendimento': { color: 'bg-blue-900/30 text-blue-400 border-blue-500/30', icon: Clock, label: 'Em atendimento' },
            'resolvido': { color: 'bg-green-900/30 text-green-400 border-green-500/30', icon: CheckCircle, label: 'Resolvido' },
            'fechado': { color: 'bg-gray-700/30 text-gray-400 border-gray-500/30', icon: XCircle, label: 'Fechado' }
        };
        return statusMap[status] || statusMap['aberto'];
    };

    // ✅ LOADING
    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-dark">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-4 border-gold border-t-transparent mx-auto mb-4" />
                    <p className="text-gold text-lg">Carregando...</p>
                </div>
            </div>
        );
    }

    // ✅ ACESSO NEGADO
    if (!isAdmin || !user) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-dark">
                <div className="text-center">
                    <XCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
                    <h2 className="text-2xl font-bold text-red-500">Acesso negado</h2>
                    <p className="text-gray-400">Área restrita para administradores.</p>
                    <button
                        onClick={() => window.location.href = '/admin/login'}
                        className="mt-4 px-6 py-2 bg-gold/10 hover:bg-gold/20 text-gold border border-gold/30 rounded-lg"
                    >
                        Ir para login admin
                    </button>
                </div>
            </div>
        );
    }

    console.log('✅ Renderizando admin page - isAdmin:', isAdmin);

    return (
        <div className="min-h-screen bg-dark py-8">
            <div className="max-w-6xl mx-auto px-4">
                {/* HEADER */}
                <div className="flex items-center justify-between mb-6">
                    <div>
                        <h1 className="text-2xl font-bold text-gold flex items-center gap-2">
                            <MessageCircle className="w-7 h-7" />
                            Painel de Suporte
                        </h1>
                        <p className="text-gray-400 text-sm">Gerencie os chamados de suporte dos usuários</p>
                        <p className="text-xs text-gold/60 mt-1">
                            Total: <span className="font-bold text-gold">{stats?.total || 0}</span> conversas
                        </p>
                    </div>
                    <button
                        onClick={() => { loadConversations(); loadStats(); }}
                        disabled={isLoading}
                        className="px-4 py-2 bg-gold/10 hover:bg-gold/20 text-gold border border-gold/30 rounded-lg transition-all duration-300 flex items-center gap-2 disabled:opacity-50"
                    >
                        <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                        {isLoading ? 'Carregando...' : 'Atualizar'}
                    </button>
                </div>

                {/* STATS */}
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
                    <div className="bg-dark-light/50 rounded-xl p-4 border border-gold/10">
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-400">Total</span>
                            <Users className="w-4 h-4 text-gold/60" />
                        </div>
                        <p className="text-2xl font-bold text-gold">{stats?.total || 0}</p>
                    </div>
                    <div className="bg-dark-light/50 rounded-xl p-4 border border-yellow-500/20">
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-400">Abertos</span>
                            <AlertCircle className="w-4 h-4 text-yellow-400" />
                        </div>
                        <p className="text-2xl font-bold text-yellow-400">{stats?.abertos || 0}</p>
                    </div>
                    <div className="bg-dark-light/50 rounded-xl p-4 border border-blue-500/20">
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-400">Atendimento</span>
                            <Clock className="w-4 h-4 text-blue-400" />
                        </div>
                        <p className="text-2xl font-bold text-blue-400">{stats?.em_atendimento || 0}</p>
                    </div>
                    <div className="bg-dark-light/50 rounded-xl p-4 border border-green-500/20">
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-400">Resolvidos</span>
                            <CheckCircle className="w-4 h-4 text-green-400" />
                        </div>
                        <p className="text-2xl font-bold text-green-400">{stats?.resolvidos || 0}</p>
                    </div>
                    <div className="bg-dark-light/50 rounded-xl p-4 border border-red-500/20">
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-400">Não lidas</span>
                            <MessageCircle className="w-4 h-4 text-red-400" />
                        </div>
                        <p className="text-2xl font-bold text-red-400">{stats?.total_unread || 0}</p>
                    </div>
                </div>

                {/* FILTROS */}
                <div className="bg-dark-light/50 backdrop-blur-sm rounded-t-xl p-4 border border-gold/10">
                    <div className="flex flex-col sm:flex-row gap-3">
                        <div className="flex-1 relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                            <input
                                type="text"
                                placeholder="Buscar por usuário ou email..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-10 pr-4 py-2 bg-dark border border-gold/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-gold/50 text-gray-300 placeholder-gray-500"
                            />
                        </div>
                        <div className="flex items-center gap-2">
                            <Filter className="w-4 h-4 text-gray-500" />
                            <select
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                                className="px-4 py-2 bg-dark border border-gold/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-gold/50 text-gray-300"
                            >
                                <option value="todos">Todos os status</option>
                                <option value="aberto">Aberto</option>
                                <option value="em_atendimento">Em atendimento</option>
                                <option value="resolvido">Resolvido</option>
                                <option value="fechado">Fechado</option>
                            </select>
                        </div>
                        <div className="flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-gray-500" />
                            <input
                                type="date"
                                value={dateFilter}
                                onChange={(e) => setDateFilter(e.target.value)}
                                className="px-4 py-2 bg-dark border border-gold/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-gold/50 text-gray-300"
                            />
                        </div>
                    </div>
                    {dateFilter && (
                        <div className="mt-2 text-xs text-gray-400 flex items-center gap-2">
                            <span>Filtrando por data: {formatDateFull(dateFilter)}</span>
                            <button
                                onClick={() => setDateFilter('')}
                                className="text-red-400 hover:text-red-300 transition-colors"
                            >
                                (limpar)
                            </button>
                        </div>
                    )}
                </div>

                {/* LISTA DE CONVERSAS */}
                <div className="bg-dark-light/50 backdrop-blur-sm rounded-b-xl border border-gold/10 border-t-0">
                    {isLoading ? (
                        <div className="p-8 text-center">
                            <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-gold border-t-transparent" />
                            <p className="mt-2 text-gray-400">Carregando conversas...</p>
                        </div>
                    ) : conversations.length === 0 ? (
                        <div className="p-12 text-center">
                            <div className="w-20 h-20 bg-gold/5 rounded-full flex items-center justify-center mx-auto mb-4 border border-gold/20">
                                <MessageCircle className="w-10 h-10 text-gold/40" />
                            </div>
                            <h3 className="text-lg font-medium text-gold/80 mb-2">
                                Nenhuma conversa encontrada
                            </h3>
                            <p className="text-gray-400">
                                {searchTerm || statusFilter !== 'todos' || dateFilter
                                    ? 'Tente ajustar os filtros de busca' 
                                    : 'Ainda não há chamados de suporte'}
                            </p>
                        </div>
                    ) : (
                        <div className="divide-y divide-gold/10">
                            {conversations.map((conv) => {
                                const status = getStatusBadge(conv.status);
                                const StatusIcon = status.icon;
                                const displayName = conv.user_name || conv.user_email?.split('@')[0] || 'Usuário';
                                
                                return (
                                    <div
                                        key={conv.id}
                                        className="flex items-center justify-between p-4 hover:bg-gold/5 transition-all duration-200 group"
                                    >
                                        <Link
                                            href={`/admin/suporte/${conv.id}`}
                                            className="flex-1 min-w-0"
                                        >
                                            <div className="flex items-center gap-3 mb-1 flex-wrap">
                                                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${status.color}`}>
                                                    <StatusIcon className="w-3 h-3" />
                                                    {status.label}
                                                </span>
                                                {conv.unread_count > 0 && (
                                                    <span className="inline-flex items-center justify-center px-2 py-0.5 bg-red-500/20 text-red-400 text-xs font-bold rounded-full min-w-[20px] border border-red-500/30">
                                                        {conv.unread_count} {conv.unread_count === 1 ? 'nova' : 'novas'}
                                                    </span>
                                                )}
                                                <span className="text-xs text-gray-500">
                                                    {formatDateFull(conv.created_at)}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <h3 className="text-sm font-semibold text-gold">
                                                    {displayName}
                                                </h3>
                                                <span className="text-xs text-gray-500">
                                                    {conv.user_email}
                                                </span>
                                                <span className="text-xs text-gray-600">
                                                    #{conv.id}
                                                </span>
                                            </div>
                                            {conv.last_message && (
                                                <p className="text-sm text-gray-400 truncate">
                                                    {conv.last_message}
                                                </p>
                                            )}
                                            <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                                                <span>
                                                    {formatDate(conv.last_message_at || conv.created_at)}
                                                </span>
                                            </div>
                                        </Link>
                                        <button
                                            onClick={() => deleteConversation(conv.id)}
                                            disabled={deletingId === conv.id}
                                            className="ml-4 p-2 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-all duration-200 opacity-0 group-hover:opacity-100 disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0"
                                            title="Excluir conversa"
                                        >
                                            {deletingId === conv.id ? (
                                                <div className="w-5 h-5 border-2 border-red-400 border-t-transparent rounded-full animate-spin" />
                                            ) : (
                                                <Trash2 className="w-5 h-5" />
                                            )}
                                        </button>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}