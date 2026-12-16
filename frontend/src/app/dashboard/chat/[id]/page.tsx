'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import ChatWindow from '@/components/chat/ChatWindow';
import { useChat } from '@/hooks/useChat';

export default function ChatConversationPage() {
  const params = useParams();
  const router = useRouter();
  const { conversations, fetchConversations } = useChat();
  const [otherUser, setOtherUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const userId = params.id as string;

  useEffect(() => {
    const loadConversation = async () => {
      await fetchConversations();
      const conv = conversations.find(c => c.other_user.id === userId);
      if (conv) {
        setOtherUser(conv.other_user);
      } else {
        // Se não encontrar, criar perfil básico
        setOtherUser({
          id: userId,
          name: 'Usuário',
          avatar: '',
          type: 'user',
          online: false
        });
      }
      setLoading(false);
    };

    loadConversation();
  }, [userId, conversations]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-gold border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gold text-lg">Carregando conversa...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-120px)] max-w-4xl mx-auto">
      <ChatWindow
        otherUserId={userId}
        otherUser={otherUser}
        onBack={() => router.push('/dashboard/chat')}
      />
    </div>
  );
}
