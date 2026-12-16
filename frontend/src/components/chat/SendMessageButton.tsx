'use client';

import { useRouter } from 'next/navigation';
import { FiMessageCircle } from 'react-icons/fi';

interface SendMessageButtonProps {
  acompanhanteId: string;
  acompanhanteNome?: string;
  acompanhanteAvatar?: string | null;
  className?: string;
  variant?: 'primary' | 'secondary' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
}

export default function SendMessageButton({ 
  acompanhanteId, 
  acompanhanteNome,
  acompanhanteAvatar,
  className = '',
  variant = 'primary',
  size = 'md',
  fullWidth = true
}: SendMessageButtonProps) {
  const router = useRouter();

  const handleSendMessage = () => {
    if (!acompanhanteId) {
      console.error('ID da acompanhante não fornecido');
      return;
    }
    
    // 🔧 SALVA DADOS DO USUÁRIO NO SESSION STORAGE
    if (typeof window !== 'undefined') {
      const userData = {
        id: acompanhanteId,
        name: acompanhanteNome || 'Usuário',
        avatar: acompanhanteAvatar || null
      };
      sessionStorage.setItem('chat_other_user', JSON.stringify(userData));
    }
    
    // 🔧 REDIRECIONA PARA O CHAT
    router.push(`/dashboard/chat?user=${acompanhanteId}&name=${encodeURIComponent(acompanhanteNome || 'Usuário')}`);
  };

  const variants = {
    primary: 'bg-gold hover:bg-gold/90 text-dark',
    secondary: 'bg-dark/50 hover:bg-dark/70 text-white border border-gold/30',
    outline: 'bg-transparent hover:bg-gold/10 text-gold border border-gold'
  };

  const sizes = {
    sm: 'py-2 px-4 text-sm',
    md: 'py-3 px-6 text-base',
    lg: 'py-4 px-8 text-lg'
  };

  return (
    <button
      onClick={handleSendMessage}
      className={`
        flex items-center justify-center gap-2 
        font-semibold rounded-xl transition-all duration-200
        ${variants[variant]}
        ${sizes[size]}
        ${fullWidth ? 'w-full' : 'w-auto'}
        ${className}
      `}
      aria-label={`Enviar mensagem para ${acompanhanteNome || 'acompanhante'}`}
      title={`Enviar mensagem para ${acompanhanteNome || 'acompanhante'}`}
    >
      <FiMessageCircle size={size === 'sm' ? 16 : size === 'lg' ? 22 : 18} />
      <span>Enviar Mensagem</span>
    </button>
  );
}