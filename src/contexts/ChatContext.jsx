'use client';

import { createContext, useContext, useState } from 'react';
import { useChat } from '@/lib/hooks/useChat';

const ChatContext = createContext(null);

export function ChatProvider({ children }) {
  const chat = useChat();
  const [activeChatId, setActiveChatId] = useState(null);

  return (
    <ChatContext.Provider value={{
      ...chat,
      activeChatId,
      setActiveChatId,
      createChatSession: chat.createSession,
      updateChatSession: chat.updateSession,
    }}>
      {children}
    </ChatContext.Provider>
  );
}

export function useChatContext() {
  const context = useContext(ChatContext);
  if (context === null) {
    throw new Error('useChatContext must be used within ChatProvider');
  }
  return context;
}

