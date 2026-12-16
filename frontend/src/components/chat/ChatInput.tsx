'use client';

import { useState, useRef, KeyboardEvent, useEffect } from 'react';
import { FiSend, FiPaperclip } from 'react-icons/fi';

interface ChatInputProps {
  onSend: (message: string) => void;
  onFileUpload?: (file: File) => void;
  disabled?: boolean;
  placeholder?: string;
}

export default function ChatInput({ 
  onSend, 
  onFileUpload, 
  disabled = false,
  placeholder = "Digite sua mensagem..."
}: ChatInputProps) {
  const [message, setMessage] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      const newHeight = Math.min(textareaRef.current.scrollHeight, 120);
      textareaRef.current.style.height = newHeight + 'px';
    }
  }, [message]);

  // 🔧 FOCA NO INPUT QUANDO O COMPONENTE É MONTADO
  useEffect(() => {
    const timer = setTimeout(() => {
      if (textareaRef.current && !disabled) {
        textareaRef.current.focus();
        console.log('🔍 ChatInput: foco aplicado!');
      }
    }, 300);
    
    return () => clearTimeout(timer);
  }, [disabled]);

  // 🔧 REFOCA QUANDO disabled MUDA PARA false
  useEffect(() => {
    if (!disabled && textareaRef.current) {
      setTimeout(() => {
        textareaRef.current?.focus();
      }, 100);
    }
  }, [disabled]);

  const handleSend = () => {
    if (message.trim() && !disabled) {
      onSend(message.trim());
      setMessage('');
      if (textareaRef.current) {
        textareaRef.current.style.height = '44px';
        setTimeout(() => {
          textareaRef.current?.focus();
        }, 50);
      }
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleFileClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && onFileUpload) {
      onFileUpload(file);
    }
    e.target.value = '';
  };

  const isSendDisabled = !message.trim() || disabled;

  return (
    <div className={`
      flex items-end gap-2 p-3 
      border-t border-gold/10 
      bg-dark/50 backdrop-blur-sm
      transition-all duration-200
      ${isFocused ? 'border-gold/30' : ''}
    `}>
      <button
        onClick={handleFileClick}
        className="p-2 text-gray-400 hover:text-gold transition-colors hover:bg-gold/10 rounded-lg"
        aria-label="Anexar arquivo"
        type="button"
        disabled={disabled}
      >
        <FiPaperclip size={20} />
      </button>
      
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        onChange={handleFileChange}
        accept="image/*,.pdf,.doc,.docx"
      />
      
      <textarea
        ref={textareaRef}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        onKeyDown={handleKeyDown}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        placeholder={placeholder}
        className={`
          flex-1 bg-dark/50 border rounded-xl px-4 py-2 
          text-white placeholder-gray-400 
          focus:outline-none resize-none
          transition-all duration-200
          ${isFocused 
            ? 'border-gold ring-2 ring-gold/20' 
            : 'border-gold/20 hover:border-gold/40'}
          ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
        `}
        rows={1}
        disabled={disabled}
        style={{ minHeight: '44px', maxHeight: '120px' }}
      />
      
      <button
        onClick={handleSend}
        disabled={isSendDisabled}
        className={`
          p-2 rounded-xl transition-all duration-200
          flex items-center justify-center
          ${!isSendDisabled 
            ? 'bg-gold text-dark hover:bg-gold/90 hover:scale-105 active:scale-95 shadow-lg shadow-gold/20' 
            : 'bg-gray-700/50 text-gray-500 cursor-not-allowed'}
        `}
        aria-label="Enviar mensagem"
        type="button"
      >
        <FiSend size={20} className={!isSendDisabled ? 'animate-pulse' : ''} />
      </button>
    </div>
  );
}