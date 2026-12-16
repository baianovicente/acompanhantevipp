import { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { userAuth, adminAuth } from '@/lib/auth';
import { usePathname } from 'next/navigation';

// ✅ SINGLETON GLOBAL - APENAS UMA INSTÂNCIA
let globalInstance: any = null;
let isInitializing = false;
let instanceCount = 0;

console.log('🔴🔴🔴 [useSupport] HOOK CARREGADO!');

interface SupportMessage {
    id: number;
    conversation_id: number;
    sender_id: string;
    message: string;
    is_admin: boolean;
    is_read: boolean;
    created_at: string;
    sender_name?: string;
    sender_photo?: string;
    sender_role?: string;
}

interface SupportConversation {
    id: number;
    user_id: string;
    subject: string;
    status: 'aberto' | 'em_atendimento' | 'resolvido' | 'fechado';
    assigned_to: string | null;
    last_message: string | null;
    last_message_at: string | null;
    unread_count: number;
    created_at: string;
    updated_at: string;
    user_name?: string;
    user_photo?: string;
    assigned_admin_name?: string;
    total_messages?: number;
}

export function useSupport(conversationId?: number) {
    // ✅ RETORNA INSTÂNCIA GLOBAL SE JÁ EXISTIR
    if (globalInstance) {
        console.log(`♻️ [useSupport] Usando instância global existente`);
        return globalInstance;
    }

    // ✅ EVITA INICIALIZAÇÃO MÚLTIPLA
    if (isInitializing) {
        console.log(`⏳ [useSupport] Já está inicializando, aguarde...`);
        throw new Error('useSupport is already initializing');
    }

    isInitializing = true;
    const instanceId = ++instanceCount;
    console.log(`🔴🔴🔴 [useSupport #${instanceId}] CRIANDO INSTÂNCIA ÚNICA!`);
    
    const pathname = usePathname();
    const isAdminPage = pathname?.startsWith('/admin');
    
    const [messages, setMessages] = useState<SupportMessage[]>([]);
    const [conversations, setConversations] = useState<SupportConversation[]>([]);
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [newMessages, setNewMessages] = useState<SupportMessage[]>([]);
    const [user, setUser] = useState<any>(null);
    const [isAdmin, setIsAdmin] = useState(false);
    
    const hasLoadedUser = useRef(false);
    const hasLoadedConversations = useRef(false);
    const isMounted = useRef(true);
    const loadingTimeout = useRef<NodeJS.Timeout | null>(null);
    const fetchInProgress = useRef<{[key: string]: boolean}>({});

    console.log(`🔴🔴🔴 [useSupport #${instanceId}] useSupport() chamado! isAdminPage: ${isAdminPage}`);

    // ✅ CONTROLE DE DEBOUNCE PARA REQUISIÇÕES
    const requestTimestamps = useRef<{[key: string]: number}>({});
    const debounceRequest = useCallback((key: string, delay: number = 2000) => {
        const now = Date.now();
        const last = requestTimestamps.current[key] || 0;
        if (now - last < delay) {
            console.log(`⏳ [useSupport #${instanceId}] Debounce para ${key} (${delay}ms)`);
            return false;
        }
        requestTimestamps.current[key] = now;
        return true;
    }, [instanceId]);

    // 🔥 CORRIGIDO: Carregar dados do usuário
    useEffect(() => {
        if (hasLoadedUser.current) {
            console.log(`⚠️ [useSupport #${instanceId}] User data já carregado, ignorando...`);
            return;
        }
        
        console.log(`🔵 [useSupport #${instanceId}] Carregando dados do usuário...`);
        hasLoadedUser.current = true;
        
        const loadUserData = () => {
            try {
                // ✅ TENTA PEGAR DO LOCALSTORAGE
                const userData = localStorage.getItem('user');
                const userToken = userAuth.getToken();
                const adminToken = adminAuth.getToken();
                
                let admin = false;
                
                // ✅ VERIFICA SE É ADMIN PELO TOKEN
                if (adminToken) {
                    admin = true;
                    console.log(`🔍 [useSupport #${instanceId}] Token de admin encontrado!`);
                }
                
                // ✅ VERIFICA SE É ADMIN PELOS DADOS DO USUÁRIO
                if (userData) {
                    try {
                        const parsedUser = JSON.parse(userData);
                        if (isMounted.current) {
                            setUser(parsedUser);
                        }
                        
                        // Verifica se é admin pelo role
                        if (parsedUser?.role === 'admin' || 
                            parsedUser?.role === 'super_admin' || 
                            parsedUser?.isAdmin === true ||
                            parsedUser?.user_type === 'admin') {
                            admin = true;
                            console.log(`🔍 [useSupport #${instanceId}] Usuário é admin pelo role!`);
                        }
                    } catch (e) {
                        console.error(`❌ [useSupport #${instanceId}] Erro ao parsear user:`, e);
                    }
                }
                
                // ✅ VERIFICA SE É ADMIN PELO TOKEN FALLBACK
                if (!admin) {
                    const fallbackToken = localStorage.getItem('adminToken') || localStorage.getItem('token');
                    if (fallbackToken) {
                        try {
                            const payload = JSON.parse(atob(fallbackToken.split('.')[1]));
                            if (payload?.role === 'admin' || payload?.user_type === 'admin') {
                                admin = true;
                                console.log(`🔍 [useSupport #${instanceId}] Usuário é admin pelo token!`);
                            }
                        } catch (e) {}
                    }
                }
                
                const finalIsAdmin = admin && isAdminPage;
                if (isMounted.current) {
                    setIsAdmin(finalIsAdmin);
                }
                console.log(`🔍 [useSupport #${instanceId}] isAdmin: ${finalIsAdmin}, isAdminPage: ${isAdminPage}`);
            } catch (error) {
                console.error(`❌ [useSupport #${instanceId}] Erro ao carregar dados do usuário:`, error);
            }
        };
        
        loadUserData();
        
        return () => {
            isMounted.current = false;
        };
    }, [isAdminPage, instanceId]);

    // 🔥 CORRIGIDO: getToken com fallback
    const getToken = () => {
        const adminToken = adminAuth.getToken();
        if (adminToken) {
            console.log(`🔑 [useSupport #${instanceId}] Usando token de admin`);
            return adminToken;
        }
        
        const userToken = userAuth.getToken();
        if (userToken) {
            console.log(`🔑 [useSupport #${instanceId}] Usando token de usuário`);
            return userToken;
        }
        
        const fallbackToken = localStorage.getItem('token') || 
                             localStorage.getItem('userToken') || 
                             localStorage.getItem('adminToken');
        if (fallbackToken) {
            console.log(`🔑 [useSupport #${instanceId}] Usando token fallback`);
            return fallbackToken;
        }
        
        console.warn(`⚠️ [useSupport #${instanceId}] Nenhum token encontrado`);
        return null;
    };

    const api = axios.create({
        baseURL: process.env.NEXT_PUBLIC_API_URL || 'https://acompanhantevipp.com/api',
        headers: {
            'Content-Type': 'application/json'
        }
    });

    api.interceptors.request.use((config) => {
        const token = getToken();
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
            console.log(`🔑 [useSupport #${instanceId}] Token adicionado à requisição: ${config.url}`);
        } else {
            console.warn(`⚠️ [useSupport #${instanceId}] Sem token para a requisição:`, config.url);
        }
        return config;
    });

    // 🔥 CORRIGIDO: fetchUserConversations com verificação de usuário
    const fetchUserConversations = useCallback(async () => {
        const key = 'fetchUserConversations';
        
        // ✅ VERIFICA SE TEM USUÁRIO
        if (!user) {
            console.log(`⚠️ [useSupport #${instanceId}] Sem usuário, ignorando fetchUserConversations`);
            // ✅ TENTA CARREGAR O USUÁRIO NOVAMENTE
            const userData = localStorage.getItem('user');
            if (userData) {
                try {
                    const parsedUser = JSON.parse(userData);
                    if (isMounted.current) {
                        setUser(parsedUser);
                    }
                } catch (e) {}
            }
            return [];
        }
        
        if (hasLoadedConversations.current) {
            console.log(`⚠️ [useSupport #${instanceId}] Conversas já carregadas, ignorando...`);
            return conversations;
        }

        // ✅ CONTROLE DE REQUISIÇÃO EM ANDAMENTO
        if (fetchInProgress.current[key]) {
            console.log(`⏳ [useSupport #${instanceId}] fetchUserConversations já em andamento`);
            return [];
        }

        // ✅ DEBOUNCE
        if (!debounceRequest(key, 3000)) {
            console.log(`⏳ [useSupport #${instanceId}] Debounce ativo para fetchUserConversations`);
            return [];
        }
        
        console.log(`🔵 [useSupport #${instanceId}] fetchUserConversations chamado!`);
        fetchInProgress.current[key] = true;
        setLoading(true);
        
        try {
            const response = await api.get('/api/support/conversations');
            console.log(`📊 [useSupport #${instanceId}] fetchUserConversations resposta:`, response.data);
            
            if (response?.data?.success && isMounted.current) {
                const data = response.data.conversations || [];
                setConversations(data);
                hasLoadedConversations.current = true;
                return data;
            }
            if (isMounted.current) {
                setConversations([]);
            }
            return [];
        } catch (error) {
            console.error(`❌ [useSupport #${instanceId}] Erro ao buscar conversas:`, error);
            if (isMounted.current) {
                setConversations([]);
            }
            return [];
        } finally {
            if (isMounted.current) {
                setLoading(false);
            }
            delete fetchInProgress.current[key];
        }
    }, [user, api, conversations, debounceRequest, instanceId]);

    // 🔥 CORRIGIDO: createConversation com retorno correto
    const createConversation = useCallback(async (subject?: string) => {
        const key = 'createConversation';
        
        // ✅ VERIFICA SE TEM USUÁRIO
        if (!user) {
            console.log(`⚠️ [useSupport #${instanceId}] Sem usuário, verificando localStorage...`);
            const userData = localStorage.getItem('user');
            if (userData) {
                try {
                    const parsedUser = JSON.parse(userData);
                    if (isMounted.current) {
                        setUser(parsedUser);
                    }
                } catch (e) {}
            } else {
                toast.error('Faça login para criar um ticket de suporte');
                return null;
            }
        }
        
        // ✅ DEBOUNCE
        if (!debounceRequest(key, 3000)) {
            console.log(`⏳ [useSupport #${instanceId}] Debounce ativo para createConversation`);
            return null;
        }

        console.log(`📝 [useSupport #${instanceId}] createConversation chamado com subject:`, subject);
        
        // ✅ SE NÃO TIVER SUBJECT, USA UM PADRÃO
        const finalSubject = subject || 'Suporte - Ticket #' + Date.now().toString().slice(-6);
        
        try {
            const response = await api.post('/api/support/conversations', { subject: finalSubject });
            console.log(`📊 [useSupport #${instanceId}] createConversation resposta:`, response.data);
            
            // ✅ CORRIGIDO: Usa response.data.conversation (não response.data.data)
            if (response?.data?.success && isMounted.current) {
                const conversation = response.data.conversation || response.data.data;
                console.log(`✅ [useSupport #${instanceId}] Conversa criada:`, conversation);
                
                // ✅ RESETAR O CONTROLE PARA RECARREGAR
                hasLoadedConversations.current = false;
                setTimeout(() => {
                    fetchUserConversations();
                }, 500);
                
                toast.success('Ticket de suporte criado!');
                return conversation;
            }
            console.log(`❌ [useSupport #${instanceId}] createConversation failed`);
            toast.error('Erro ao criar ticket de suporte');
            return null;
        } catch (error) {
            console.error(`❌ [useSupport #${instanceId}] Erro ao criar conversa:`, error);
            if (axios.isAxiosError(error) && error.response) {
                console.error(`❌ [useSupport #${instanceId}] Resposta do erro:`, error.response.data);
                if (error.response.status === 401) {
                    toast.error('Sua sessão expirou. Faça login novamente.');
                } else {
                    toast.error(error.response.data?.error || 'Erro ao criar ticket de suporte');
                }
            } else {
                toast.error('Erro ao criar ticket de suporte');
            }
            return null;
        }
    }, [api, fetchUserConversations, debounceRequest, instanceId, user]);

    const fetchMessages = useCallback(async (convId: number) => {
        const key = `fetchMessages_${convId}`;
        
        if (!user) {
            console.log(`⚠️ [useSupport #${instanceId}] Sem usuário, ignorando fetchMessages`);
            return [];
        }

        // ✅ CONTROLE DE REQUISIÇÃO EM ANDAMENTO
        if (fetchInProgress.current[key]) {
            console.log(`⏳ [useSupport #${instanceId}] fetchMessages já em andamento para ${convId}`);
            return [];
        }

        // ✅ DEBOUNCE
        if (!debounceRequest(key, 2000)) {
            return [];
        }
        
        console.log(`🔵 [useSupport #${instanceId}] fetchMessages chamado para conversa: ${convId}`);
        fetchInProgress.current[key] = true;
        setLoading(true);
        
        try {
            let url;
            if (isAdmin && isAdminPage) {
                url = `/api/support/admin/conversations/${convId}/messages`;
            } else {
                url = `/api/support/conversations/${convId}/messages`;
            }
            
            console.log(`📩 [fetchMessages #${instanceId}] Buscando de: ${url}`);
            const response = await api.get(url);
            if (response?.data?.success && isMounted.current) {
                const data = response.data.messages || [];
                setMessages(data);
                return data;
            }
            if (isMounted.current) {
                setMessages([]);
            }
            return [];
        } catch (error) {
            console.error(`❌ [useSupport #${instanceId}] Erro ao buscar mensagens:`, error);
            if (isMounted.current) {
                setMessages([]);
            }
            return [];
        } finally {
            if (isMounted.current) {
                setLoading(false);
            }
            delete fetchInProgress.current[key];
        }
    }, [user, api, isAdmin, isAdminPage, debounceRequest, instanceId]);

    const sendMessage = useCallback(async (convId: number, message: string) => {
        const key = `sendMessage_${convId}`;
        
        if (!message.trim()) return;

        // ✅ DEBOUNCE
        if (!debounceRequest(key, 2000)) {
            console.log(`⏳ [useSupport #${instanceId}] Debounce ativo para sendMessage`);
            return;
        }

        setSending(true);
        try {
            let url;
            if (isAdmin && isAdminPage) {
                url = `/api/support/admin/conversations/${convId}/messages`;
            } else {
                url = `/api/support/conversations/${convId}/messages`;
            }
            
            const response = await api.post(url, { message });
            if (response?.data?.success && response?.data?.message && isMounted.current) {
                const newMsg = response.data.message;
                setMessages(prev => [...prev, newMsg]);
                toast.success('Mensagem enviada!');
                return newMsg;
            }
        } catch (error) {
            console.error(`❌ [useSupport #${instanceId}] Erro ao enviar mensagem:`, error);
            toast.error('Erro ao enviar mensagem');
        } finally {
            if (isMounted.current) {
                setSending(false);
            }
        }
    }, [api, isAdmin, isAdminPage, debounceRequest, instanceId]);

    const fetchAllConversations = useCallback(async (filters?: { status?: string; search?: string; page?: number }) => {
        const key = 'fetchAllConversations';
        
        if (!isAdmin || !isAdminPage) {
            console.log(`⚠️ [useSupport #${instanceId}] Não está na página admin, ignorando fetchAllConversations`);
            return;
        }

        // ✅ CONTROLE DE REQUISIÇÃO EM ANDAMENTO
        if (fetchInProgress.current[key]) {
            console.log(`⏳ [useSupport #${instanceId}] fetchAllConversations já em andamento`);
            return;
        }

        // ✅ DEBOUNCE
        if (!debounceRequest(key, 3000)) {
            return;
        }

        console.log(`🔵 [useSupport #${instanceId}] fetchAllConversations chamado!`);
        fetchInProgress.current[key] = true;
        setLoading(true);
        
        try {
            const params = new URLSearchParams();
            if (filters?.status && filters.status !== 'todos') params.append('status', filters.status);
            if (filters?.search) params.append('search', filters.search);
            if (filters?.page) params.append('page', String(filters.page));

            const url = `/api/support/admin/conversations?${params.toString()}`;
            console.log(`📩 [fetchAllConversations #${instanceId}] URL: ${url}`);
            const response = await api.get(url);
            if (response?.data?.success && isMounted.current) {
                const data = response.data.conversations || [];
                setConversations(data);
                hasLoadedConversations.current = true;
                return response.data;
            }
            if (isMounted.current) {
                setConversations([]);
            }
            return null;
        } catch (error) {
            console.error(`❌ [useSupport #${instanceId}] Erro ao buscar conversas:`, error);
            if (isMounted.current) {
                setConversations([]);
            }
            return null;
        } finally {
            if (isMounted.current) {
                setLoading(false);
            }
            delete fetchInProgress.current[key];
        }
    }, [isAdmin, isAdminPage, api, debounceRequest, instanceId]);

    const fetchAdminMessages = useCallback(async (convId: number) => {
        const key = `fetchAdminMessages_${convId}`;
        
        if (!isAdmin || !isAdminPage) {
            console.log(`⚠️ [useSupport #${instanceId}] Não está na página admin, ignorando fetchAdminMessages`);
            return;
        }

        // ✅ CONTROLE DE REQUISIÇÃO EM ANDAMENTO
        if (fetchInProgress.current[key]) {
            console.log(`⏳ [useSupport #${instanceId}] fetchAdminMessages já em andamento para ${convId}`);
            return;
        }

        // ✅ DEBOUNCE
        if (!debounceRequest(key, 2000)) {
            return;
        }

        console.log(`🔵 [useSupport #${instanceId}] fetchAdminMessages chamado para conversa: ${convId}`);
        fetchInProgress.current[key] = true;
        setLoading(true);
        
        try {
            const url = `/api/support/admin/conversations/${convId}/messages`;
            console.log(`📩 [fetchAdminMessages #${instanceId}] URL: ${url}`);
            const response = await api.get(url);
            if (response?.data?.success && isMounted.current) {
                const data = response.data.messages || [];
                setMessages(data);
                return data;
            }
            if (isMounted.current) {
                setMessages([]);
            }
            return [];
        } catch (error) {
            console.error(`❌ [useSupport #${instanceId}] Erro ao buscar mensagens (admin):`, error);
            if (isMounted.current) {
                setMessages([]);
            }
            return [];
        } finally {
            if (isMounted.current) {
                setLoading(false);
            }
            delete fetchInProgress.current[key];
        }
    }, [isAdmin, isAdminPage, api, debounceRequest, instanceId]);

    const sendAdminMessage = useCallback(async (convId: number, message: string) => {
        const key = `sendAdminMessage_${convId}`;
        
        if (!isAdmin || !isAdminPage) {
            console.log(`⚠️ [useSupport #${instanceId}] Não está na página admin, ignorando sendAdminMessage`);
            return;
        }

        if (!message.trim()) return;

        // ✅ DEBOUNCE
        if (!debounceRequest(key, 2000)) {
            return;
        }

        setSending(true);
        try {
            const response = await api.post(`/api/support/admin/conversations/${convId}/messages`, { message });
            if (response?.data?.success && response?.data?.message && isMounted.current) {
                const newMsg = response.data.message;
                setMessages(prev => [...prev, newMsg]);
                toast.success('Mensagem enviada!');
                return newMsg;
            }
        } catch (error) {
            console.error(`❌ [useSupport #${instanceId}] Erro ao enviar mensagem:`, error);
            toast.error('Erro ao enviar mensagem');
        } finally {
            if (isMounted.current) {
                setSending(false);
            }
        }
    }, [isAdmin, isAdminPage, api, debounceRequest, instanceId]);

    const updateStatus = useCallback(async (convId: number, status: string) => {
        const key = `updateStatus_${convId}`;
        
        if (!isAdmin || !isAdminPage) {
            console.log(`⚠️ [useSupport #${instanceId}] Não está na página admin, ignorando updateStatus`);
            return false;
        }

        // ✅ DEBOUNCE
        if (!debounceRequest(key, 2000)) {
            return false;
        }

        try {
            const response = await api.put(`/api/support/admin/conversations/${convId}/status`, { status });
            if (response?.data?.success && isMounted.current) {
                toast.success('Status atualizado!');
                setConversations(prev => 
                    prev.map(conv => 
                        conv.id === convId ? { ...conv, status: status as any } : conv
                    )
                );
                return true;
            }
            return false;
        } catch (error) {
            console.error(`❌ [useSupport #${instanceId}] Erro ao atualizar status:`, error);
            toast.error('Erro ao atualizar status');
            return false;
        }
    }, [isAdmin, isAdminPage, api, debounceRequest, instanceId]);

    // ✅ LIMPEZA
    useEffect(() => {
        return () => {
            console.log(`🧹 [useSupport #${instanceId}] Cleanup executado`);
            if (loadingTimeout.current) {
                clearTimeout(loadingTimeout.current);
            }
            isMounted.current = false;
        };
    }, [instanceId]);

    // ✅ RECARREGA CONVERSAS QUANDO USUÁRIO MUDA
    useEffect(() => {
        if (user) {
            hasLoadedConversations.current = false;
        }
    }, [user]);

    // ✅ CRIA A INSTÂNCIA GLOBAL
    const instance = {
        messages,
        conversations,
        loading,
        sending,
        newMessages,
        fetchUserConversations,
        createConversation,
        fetchMessages,
        sendMessage,
        fetchAllConversations,
        fetchAdminMessages,
        sendAdminMessage,
        updateStatus,
        isAdmin,
        user,
        // ✅ EXPÕE CONTROLES INTERNOS PARA DEBUG
        __instanceId: instanceId,
        __hasLoadedConversations: hasLoadedConversations.current
    };

    globalInstance = instance;
    isInitializing = false;
    console.log(`✅ [useSupport #${instanceId}] INSTÂNCIA GLOBAL CRIADA COM SUCESSO!`);
    return instance;
}