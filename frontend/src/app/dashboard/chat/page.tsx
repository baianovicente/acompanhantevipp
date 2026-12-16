'use client';

import { useState, useEffect, useCallback, useMemo, memo, useRef, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { 
  FiMessageCircle, FiSearch, FiUser, FiArrowLeft,
  FiTrash2, FiAlertCircle
} from 'react-icons/fi';
import { useChat } from '@/hooks/useChat';
import ChatWindow from '@/components/chat/ChatWindow';
import Header from '@/components/common/Header';
import Footer from '@/components/common/Footer';
import { toast } from 'react-hot-toast';

interface User {
  id: string;
  name: string;
  avatar: string | null;
  online: boolean;
}

interface Conversation {
  id: string | number;
  other_user: User;
  last_message: string | null;
  last_message_at: string | null;
  unread_count: number;
}

const MOBILE_BREAKPOINT = 768;
const DEBOUNCE_DELAY = 300;

// ✅ IDs fixos para referência
const BAIANO_ID = 'c3f5a5c0-d050-49f8-8706-67cfd27786dc';
const GRINGA_ID = '1dd66984-c4d8-46cf-951e-cc5b506500a1';

const useMediaQuery = (query: string) => {
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    const media = window.matchMedia(query);
    const listener = (e: MediaQueryListEvent) => setMatches(e.matches);
    
    setMatches(media.matches);
    media.addEventListener('change', listener);
    
    return () => media.removeEventListener('change', listener);
  }, [query]);

  return matches;
};

const useDebounce = <T,>(value: T, delay: number): T => {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
};

const LoadingSkeleton = memo(() => (
  <div className="flex items-center justify-center h-full">
    <div className="text-center">
      <div className="w-8 h-8 border-4 border-gold border-t-transparent rounded-full animate-spin mx-auto mb-3" />
      <p className="text-gold text-sm">Carregando...</p>
    </div>
  </div>
));

LoadingSkeleton.displayName = 'LoadingSkeleton';

const EmptyState = memo(({ searchTerm }: { searchTerm: string }) => (
  <div className="flex items-center justify-center h-full">
    <div className="text-center p-4">
      <div className="text-4xl mb-2">💬</div>
      <h3 className="text-white font-medium text-sm">Nenhuma conversa</h3>
      <p className="text-gray-400 text-xs">
        {searchTerm ? 'Nenhum resultado encontrado' : 'Suas conversas aparecerão aqui'}
      </p>
    </div>
  </div>
));

EmptyState.displayName = 'EmptyState';

const UserAvatar = memo(({ user, size = 'md' }: { user: User; size?: 'sm' | 'md' | 'lg' }) => {
  const sizeClasses = {
    sm: 'w-10 h-10',
    md: 'w-12 h-12',
    lg: 'w-14 h-14'
  };

  const iconSizes = {
    sm: 20,
    md: 24,
    lg: 28
  };

  return (
    <div className="relative flex-shrink-0">
      <div className={`${sizeClasses[size]} rounded-full bg-gold/20 flex items-center justify-center overflow-hidden`}>
        {user.avatar ? (
          <img 
            src={user.avatar} 
            alt={user.name}
            className="w-full h-full object-cover"
            onError={(e) => {
              e.currentTarget.src = '/images/avatars/default-avatar.svg';
            }}
          />
        ) : (
          <FiUser className="text-gold" size={iconSizes[size]} />
        )}
      </div>
      {user.online && (
        <span className="absolute bottom-0 right-0 bg-green-400 rounded-full border-2 border-dark" 
          style={{ width: size === 'lg' ? '12px' : '10px', height: size === 'lg' ? '12px' : '10px' }} 
        />
      )}
    </div>
  );
});

UserAvatar.displayName = 'UserAvatar';

const ConversationItem = memo(({ 
  conversation, 
  isSelected, 
  onSelect, 
  onDelete,
  formatTime 
}: {
  conversation: Conversation;
  isSelected: boolean;
  onSelect: (conv: Conversation) => void;
  onDelete: (conv: Conversation) => void;
  formatTime: (date: string | null | undefined) => string;
}) => {
  if (!conversation.other_user) {
    console.warn('⚠️ Conversa sem other_user:', conversation);
    return null;
  }

  return (
    <div
      className={`relative group flex items-center gap-2 p-2 rounded-xl transition-all cursor-pointer ${
        isSelected
          ? 'bg-gold/20 border border-gold/30'
          : 'hover:bg-white/5'
      }`}
      onClick={() => onSelect(conversation)}
    >
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <UserAvatar user={conversation.other_user} size="sm" />
        
        <div className="flex-1 text-left min-w-0">
          <div className="flex items-center justify-between">
            <h3 className="text-white font-medium text-sm truncate">
              {conversation.other_user.name || 'Usuário'}
            </h3>
            <span className="text-[10px] text-gray-400 flex-shrink-0 ml-2">
              {formatTime(conversation.last_message_at)}
            </span>
          </div>
          <p className="text-xs text-gray-400 truncate">
            {conversation.last_message || 'Nenhuma mensagem'}
          </p>
        </div>

        {conversation.unread_count > 0 && (
          <span className="px-2 py-0.5 bg-gold text-dark text-[10px] font-bold rounded-full flex-shrink-0">
            {conversation.unread_count}
          </span>
        )}
      </div>

      <button
        onClick={(e) => {
          e.stopPropagation();
          onDelete(conversation);
        }}
        className="p-2 text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
        title="Excluir conversa"
        aria-label="Excluir conversa"
      >
        <FiTrash2 size={16} />
      </button>
    </div>
  );
});

ConversationItem.displayName = 'ConversationItem';

const SearchBar = memo(({ 
  value, 
  onChange, 
  placeholder 
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) => (
  <div className="relative">
    <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
    <input
      type="text"
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full pl-10 pr-4 py-2 bg-dark/50 border border-gold/20 rounded-xl text-white placeholder-gray-400 focus:border-gold focus:outline-none text-sm"
      aria-label="Buscar conversas"
    />
  </div>
));

SearchBar.displayName = 'SearchBar';

const DeleteConfirmModal = memo(({ 
  isOpen, 
  conversation, 
  onConfirm, 
  onCancel 
}: {
  isOpen: boolean;
  conversation: Conversation | null;
  onConfirm: () => void;
  onCancel: () => void;
}) => {
  if (!isOpen || !conversation) return null;

  return (
    <div 
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
    >
      <div className="bg-dark-light rounded-2xl max-w-md w-full border border-gold/10 p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 bg-red-500/20 rounded-full">
            <FiAlertCircle className="text-red-400" size={24} aria-hidden="true" />
          </div>
          <h3 id="delete-modal-title" className="text-xl font-bold text-white">
            Excluir conversa?
          </h3>
        </div>
        <p className="text-gray-400 text-sm mb-6">
          Tem certeza que deseja excluir a conversa com{' '}
          <span className="text-white font-medium">{conversation.other_user?.name || 'usuário'}</span>? 
          Esta ação não pode ser desfeita.
        </p>
        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 py-2.5 rounded-xl border border-gold/20 text-gray-400 hover:text-white hover:bg-white/5 transition-colors"
            autoFocus
          >
            Cancelar
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white font-medium transition-colors"
          >
            Excluir
          </button>
        </div>
      </div>
    </div>
  );
});

DeleteConfirmModal.displayName = 'DeleteConfirmModal';

// ============================================================
// ✅ COMPONENTE PRINCIPAL ENVOLVIDO COM SUSPENSE
// ============================================================
function ChatContent() {
  const searchParams = useSearchParams();
  const isMobile = useMediaQuery(`(max-width: ${MOBILE_BREAKPOINT}px)`);
  
  const { 
    conversations, 
    loading, 
    fetchConversations, 
    deleteConversation,
    createConversation 
  } = useChat();
  
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [showChat, setShowChat] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [conversationToDelete, setConversationToDelete] = useState<Conversation | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [messageSent, setMessageSent] = useState(false);
  const [processedUserId, setProcessedUserId] = useState<string | null>(null);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [otherUserData, setOtherUserData] = useState<any>(null);
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  
  const hasAttemptedLoad = useRef(false);
  const debouncedSearchTerm = useDebounce(searchTerm, DEBOUNCE_DELAY);

  const uniqueConversations = useMemo(() => {
    const seen = new Set<string>();
    return conversations.filter(conv => {
      if (!conv.id) return false;
      const idStr = String(conv.id);
      if (seen.has(idStr)) return false;
      seen.add(idStr);
      return true;
    });
  }, [conversations]);

  const filteredConversations = useMemo(() => {
    if (!debouncedSearchTerm) return uniqueConversations;
    return uniqueConversations.filter(conv =>
      conv.other_user?.name?.toLowerCase().includes(debouncedSearchTerm.toLowerCase())
    );
  }, [uniqueConversations, debouncedSearchTerm]);

  const formatTime = useCallback((date: string | null | undefined): string => {
    if (!date) return 'Agora';
    try {
      const parsedDate = new Date(date);
      if (isNaN(parsedDate.getTime())) return 'Agora';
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
      return 'Agora';
    }
  }, []);

  useEffect(() => {
    if (!hasLoaded && !hasAttemptedLoad.current) {
      hasAttemptedLoad.current = true;
      const loadConversations = async () => {
        try {
          await fetchConversations();
        } catch (error) {
          console.error('Failed to fetch conversations:', error);
          toast.error('Erro ao carregar conversas');
        } finally {
          setHasLoaded(true);
        }
      };
      loadConversations();
    }
  }, [fetchConversations, hasLoaded]);

  // 🔧 PROCESSAR PARÂMETRO DA URL - CORRIGIDO
  useEffect(() => {
    if (!hasLoaded) return;
    
    const userId = searchParams.get('user');
    const convId = searchParams.get('conversation');
    const nameParam = searchParams.get('name');
    const avatarParam = searchParams.get('avatar');
    const onlineParam = searchParams.get('online');
    
    // 🔧 SE TEM CONVERSATION ID
    if (convId) {
      const conv = uniqueConversations.find(c => String(c.id) === convId);
      if (conv) {
        setSelectedConversation(conv);
        setSelectedConversationId(String(conv.id));
        setProcessedUserId(conv.other_user?.id || null);
        setOtherUserData(null);
        if (isMobile) setShowChat(true);
        return;
      }
    }
    
    // 🔧 SE TEM USER ID
    if (userId) {
      // Busca conversa existente
      const conv = uniqueConversations.find(c => c.other_user?.id === userId);
      
      if (conv) {
        setSelectedConversation(conv);
        setSelectedConversationId(String(conv.id));
        setProcessedUserId(userId);
        setOtherUserData(null);
        if (isMobile) setShowChat(true);
        return;
      }
      
      // 🔥 CORRIGIDO: Determina o nome correto baseado no ID
      let userName = nameParam || 'Usuário';
      
      // 🔥 SE FOR A GRINGA, FORÇA O NOME CORRETO
      if (userId === GRINGA_ID) {
        userName = 'Gringa';
      }
      
      // 🔥 SE FOR O BAIANO, FORÇA O NOME CORRETO
      if (userId === BAIANO_ID) {
        userName = 'Baianovicente';
      }
      
      console.log('🔍 [ChatPage] Criando conversa com:', {
        userId,
        userName,
        avatarParam,
        onlineParam
      });
      
      const tempUser = {
        id: userId,
        name: userName,
        avatar: avatarParam || null,
        online: onlineParam === 'true'
      };
      
      const tempConv: Conversation = {
        id: 'temp-' + userId,
        other_user: tempUser,
        last_message: null,
        last_message_at: null,
        unread_count: 0
      };
      
      setSelectedConversation(tempConv);
      setSelectedConversationId(null);
      setProcessedUserId(userId);
      setOtherUserData(null);
      if (isMobile) setShowChat(true);
      
      // 🔧 TENTA CRIAR CONVERSA REAL EM BACKGROUND
      const tryCreateConversation = async () => {
        try {
          const result = await createConversation(userId);
          if (result) {
            await fetchConversations();
            const newConv = uniqueConversations.find(c => c.other_user?.id === userId);
            if (newConv) {
              setSelectedConversation(newConv);
              setSelectedConversationId(String(newConv.id));
            }
          }
        } catch (error) {
          console.error('Erro ao criar conversa:', error);
        }
      };
      tryCreateConversation();
      return;
    }
    
    // 🔧 LIMPA SELEÇÃO
    setSelectedConversation(null);
    setSelectedConversationId(null);
    setProcessedUserId(null);
    setOtherUserData(null);
    if (isMobile) setShowChat(false);
    
  }, [hasLoaded, uniqueConversations, searchParams, isMobile, createConversation, fetchConversations]);

  const handleSelectConversation = useCallback((conv: Conversation) => {
    setSelectedConversation(conv);
    setSelectedConversationId(String(conv.id));
    setOtherUserData(null);
    if (isMobile) setShowChat(true);
    setProcessedUserId(conv.other_user?.id || null);
    
    const url = new URL(window.location.href);
    url.searchParams.set('user', conv.other_user?.id || '');
    if (conv.id && !String(conv.id).startsWith('temp-')) {
      url.searchParams.set('conversation', String(conv.id));
    }
    window.history.pushState({}, '', url.toString());
  }, [isMobile]);

  const handleBackToList = useCallback(() => {
    setShowChat(false);
    setSelectedConversation(null);
    setSelectedConversationId(null);
    setProcessedUserId(null);
    setOtherUserData(null);
    const url = new URL(window.location.href);
    url.searchParams.delete('user');
    url.searchParams.delete('conversation');
    window.history.pushState({}, '', url.toString());
  }, []);

  const handleDeleteClick = useCallback((conv: Conversation) => {
    setConversationToDelete(conv);
    setShowDeleteConfirm(true);
  }, []);

  const confirmDeleteConversation = useCallback(async () => {
    if (!conversationToDelete || isDeleting) return;

    setIsDeleting(true);
    try {
      const success = await deleteConversation(String(conversationToDelete.id));
      
      if (success) {
        toast.success('Conversa excluída com sucesso');
        setSelectedConversation(null);
        setSelectedConversationId(null);
        setProcessedUserId(null);
        setOtherUserData(null);
        setConversationToDelete(null);
        const url = new URL(window.location.href);
        url.searchParams.delete('user');
        url.searchParams.delete('conversation');
        window.history.pushState({}, '', url.toString());
        await fetchConversations();
        if (isMobile) setShowChat(false);
        setShowDeleteConfirm(false);
      } else {
        toast.error('Erro ao excluir conversa');
      }
    } catch (error) {
      console.error('Delete error:', error);
      toast.error('Erro inesperado ao excluir conversa');
    } finally {
      setIsDeleting(false);
    }
  }, [conversationToDelete, deleteConversation, fetchConversations, isDeleting, isMobile]);

  const handleMessageSent = useCallback(() => {
    setMessageSent(true);
    fetchConversations();
  }, [fetchConversations]);

  const renderConversationList = () => (
    <div className="flex-1 overflow-y-auto">
      {loading && uniqueConversations.length === 0 ? (
        <LoadingSkeleton />
      ) : filteredConversations.length === 0 ? (
        <EmptyState searchTerm={debouncedSearchTerm} />
      ) : (
        <div className="space-y-1 p-2">
          {filteredConversations.map((conv) => (
            <ConversationItem
              key={String(conv.id)}
              conversation={conv}
              isSelected={selectedConversationId === String(conv.id)}
              onSelect={handleSelectConversation}
              onDelete={handleDeleteClick}
              formatTime={formatTime}
            />
          ))}
        </div>
      )}
    </div>
  );

  // 🔧 MOBILE - CHAT ABERTO
  if (isMobile && showChat && selectedConversation) {
    const userForChat = selectedConversation.other_user;
    return (
      <div className="h-screen bg-dark flex flex-col overflow-hidden">
        <Header />
        <div className="flex-1 overflow-hidden pt-16 pb-16">
          <div className="container mx-auto px-4 max-w-4xl h-full">
            <ChatWindow
              otherUserId={userForChat?.id || processedUserId || ''}
              otherUser={userForChat}
              onBack={handleBackToList}
              showHeader={true}
              initialScrollToBottom={false}
              onMessageSent={handleMessageSent}
            />
          </div>
        </div>
        <Footer />
        <DeleteConfirmModal
          isOpen={showDeleteConfirm}
          conversation={conversationToDelete}
          onConfirm={confirmDeleteConversation}
          onCancel={() => setShowDeleteConfirm(false)}
        />
      </div>
    );
  }

  // 🔧 MOBILE - LISTA DE CONVERSAS
  if (isMobile && !showChat) {
    return (
      <div className="h-screen bg-dark flex flex-col overflow-hidden">
        <Header />
        <div className="flex-1 overflow-hidden pt-16 pb-16">
          <div className="container mx-auto px-4 max-w-4xl h-full overflow-hidden flex flex-col">
            <div className="flex items-center justify-between mb-4 flex-shrink-0">
              <h1 className="text-2xl font-display gold-text font-bold flex items-center gap-3">
                <FiMessageCircle className="text-gold" aria-hidden="true" />
                Mensagens
              </h1>
              <span className="text-sm text-gray-400 bg-dark/50 px-3 py-1 rounded-full">
                {uniqueConversations.length}
              </span>
            </div>

            <div className="mb-4 flex-shrink-0">
              <SearchBar
                value={searchTerm}
                onChange={setSearchTerm}
                placeholder="Buscar conversas..."
              />
            </div>

            <div className="flex-1 overflow-hidden">
              {renderConversationList()}
            </div>
          </div>
        </div>
        <Footer />
        <DeleteConfirmModal
          isOpen={showDeleteConfirm}
          conversation={conversationToDelete}
          onConfirm={confirmDeleteConversation}
          onCancel={() => setShowDeleteConfirm(false)}
        />
      </div>
    );
  }

  // 🔧 DESKTOP
  return (
    <div className="h-screen bg-dark flex flex-col overflow-hidden">
      <Header />
      <div className="flex-1 overflow-hidden pt-16 pb-16">
        <div className="container mx-auto px-4 max-w-7xl h-full overflow-hidden">
          <div className="flex gap-4 h-full overflow-hidden">
            <div className="w-[35%] min-w-[280px] bg-dark/30 rounded-2xl border border-gold/10 overflow-hidden flex flex-col">
              <div className="p-3 border-b border-gold/10 flex-shrink-0">
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                    <FiMessageCircle className="text-gold" size={16} aria-hidden="true" />
                    Mensagens
                  </h2>
                  <span className="text-xs text-gray-400">{uniqueConversations.length}</span>
                </div>
                <SearchBar
                  value={searchTerm}
                  onChange={setSearchTerm}
                  placeholder="Buscar conversas..."
                />
              </div>
              <div className="flex-1 overflow-y-auto">
                {renderConversationList()}
              </div>
            </div>

            <div className="flex-1 bg-dark/30 rounded-2xl border border-gold/10 overflow-hidden">
              {selectedConversation ? (
                <ChatWindow
                  otherUserId={selectedConversation.other_user?.id || processedUserId || ''}
                  otherUser={selectedConversation.other_user}
                  onBack={() => {
                    setSelectedConversation(null);
                    setSelectedConversationId(null);
                    setShowChat(false);
                  }}
                  showHeader={true}
                  initialScrollToBottom={true}
                  onMessageSent={handleMessageSent}
                />
              ) : (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <div className="text-6xl mb-4" aria-hidden="true">💬</div>
                    <h3 className="text-xl text-white font-medium mb-2">
                      Selecione uma conversa
                    </h3>
                    <p className="text-gray-400 text-sm">
                      Escolha um contato para começar a conversar
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      <Footer />
      <DeleteConfirmModal
        isOpen={showDeleteConfirm}
        conversation={conversationToDelete}
        onConfirm={confirmDeleteConversation}
        onCancel={() => setShowDeleteConfirm(false)}
      />
    </div>
  );
}

// ============================================================
// ✅ EXPORTAÇÃO PRINCIPAL COM SUSPENSE
// ============================================================
export default function ChatPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center h-screen bg-dark">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-gold border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-gold text-sm">Carregando chat...</p>
        </div>
      </div>
    }>
      <ChatContent />
    </Suspense>
  );
}