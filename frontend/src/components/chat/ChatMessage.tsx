'use client';

interface Message {
  id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  message?: string;
  created_at: string;
  read: boolean;
  is_read?: boolean;
  sender_name?: string;
  sender_type?: string;
  attachments?: Array<{
    url: string;
    name: string;
    size: number;
    type: string;
  }>;
}

interface ChatMessageProps {
  message: Message;
  isOwn: boolean;
  showDate?: boolean;
}

export default function ChatMessage({ message, isOwn, showDate }: ChatMessageProps) {
  if (!message) {
    return null;
  }

  // 🔧 CORRIGIDO: Pega o conteúdo da mensagem
  const getMessageContent = () => {
    // Prioriza 'message', depois 'content'
    const content = message.message || message.content || '';
    return content;
  };

  const messageContent = getMessageContent();
  const displayContent = messageContent || 'Mensagem sem conteúdo';

  // ✅ Função segura para formatar data
  const formatTime = (date: string) => {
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

  // ✅ Função segura para formatar data completa
  const formatDate = (date: string) => {
    if (!date) return '';
    try {
      const d = new Date(date);
      if (isNaN(d.getTime())) return '';
      return d.toLocaleDateString('pt-BR', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch {
      return '';
    }
  };

  // ✅ Função para obter o nome do remetente
  const getSenderName = () => {
    if (message.sender_name) return message.sender_name;
    if (message.sender_type) {
      return message.sender_type.charAt(0).toUpperCase() + message.sender_type.slice(1);
    }
    return 'Usuário';
  };

  // ✅ Função para obter a inicial do remetente
  const getSenderInitial = () => {
    const name = getSenderName();
    return name.charAt(0).toUpperCase() || 'U';
  };

  // ✅ Verifica se a mensagem foi lida
  const isRead = message.is_read === 1 || message.read === true;

  // ✅ Formata as datas
  const timeString = formatTime(message.created_at);
  const dateString = formatDate(message.created_at);

  return (
    <div>
      {showDate && dateString && (
        <div className="flex justify-center my-4">
          <span className="text-xs text-gray-500 bg-dark/50 px-4 py-1.5 rounded-full border border-gold/10">
            {dateString}
          </span>
        </div>
      )}

      <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'} mb-3`}>
        {!isOwn && (
          <div className="w-8 h-8 rounded-full bg-gold/20 flex items-center justify-center mr-2 flex-shrink-0 mt-1">
            <span className="text-gold text-xs font-bold">
              {getSenderInitial()}
            </span>
          </div>
        )}

        <div className={`max-w-[75%] ${isOwn ? 'order-1' : ''}`}>
          <div className={`relative rounded-2xl px-4 py-2.5 ${
            isOwn
              ? 'bg-gradient-to-r from-gold to-yellow-500 text-dark'
              : 'bg-white/10 text-white'
          }`}>
            {/* 🔧 CORRIGIDO: Mostra o conteúdo da mensagem */}
            <div className="whitespace-pre-wrap break-words text-sm">
              {displayContent}
            </div>

            {timeString && (
              <div className={`flex items-center gap-1 mt-1 ${isOwn ? 'justify-end' : 'justify-start'}`}>
                <span className={`text-[10px] ${isOwn ? 'text-dark/70' : 'text-gray-400'}`}>
                  {timeString}
                </span>
                {isOwn && (
                  <span className={`text-[10px] ${isRead ? 'text-green-400' : 'text-gray-500'}`}>
                    {isRead ? '✓✓' : '✓'}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}