'use client';

import React, { createContext, useContext, useState, ReactNode } from 'react';

interface ChatContextType {
  isSupportChatOpen: boolean;
  openSupportChat: () => void;
  closeSupportChat: () => void;
  toggleSupportChat: () => void;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export function ChatProvider({ children }: { children: ReactNode }) {
  const [isSupportChatOpen, setIsSupportChatOpen] = useState(false);

  const openSupportChat = () => setIsSupportChatOpen(true);
  const closeSupportChat = () => setIsSupportChatOpen(false);
  const toggleSupportChat = () => setIsSupportChatOpen(!isSupportChatOpen);

  return (
    <ChatContext.Provider
      value={{
        isSupportChatOpen,
        openSupportChat,
        closeSupportChat,
        toggleSupportChat,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  const context = useContext(ChatContext);
  if (context === undefined) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
}
