'use client';

import { useEffect } from 'react';
import { useMessages } from '@/lib/hooks/useMessages';
import { MessageList } from './MessageList';
import { MessageInput } from './MessageInput';
import { useUserPresence } from '@/lib/hooks/usePresence';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

export function ChatWindow({ chatId, session }) {
  const { messages, loading, sending, sendMessage, markAsRead, unreadCount } = useMessages(chatId);
  
  // Get presence for other participants
  const otherUserIds = [];
  if (session?.customer && session.customer !== session.currentUserId) otherUserIds.push(session.customer);
  if (session?.agent && session.agent !== session.currentUserId) otherUserIds.push(session.agent);
  if (session?.client && session.client !== session.currentUserId) otherUserIds.push(session.client);
  
  const presenceMap = useUserPresence(otherUserIds);

  // Mark messages as read when window is visible
  useEffect(() => {
    if (chatId && unreadCount > 0) {
      markAsRead();
    }
  }, [chatId, unreadCount, markAsRead]);

  // Get other participant info
  const otherParticipant = session?.expand?.customer || session?.expand?.agent || session?.expand?.client;
  const otherPresence = otherParticipant ? presenceMap[otherParticipant.id] : null;

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="border-b border-gray-200 dark:border-gray-800 p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          {otherParticipant && (
            <>
              <Avatar>
                <AvatarImage src={otherParticipant.avatar} />
                <AvatarFallback>
                  {otherParticipant.name?.charAt(0)?.toUpperCase() || 'U'}
                </AvatarFallback>
              </Avatar>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-medium">{otherParticipant.name || 'Unknown'}</span>
                  {otherPresence && (
                    <Badge
                      variant={otherPresence.status === 'online' ? 'default' : 'secondary'}
                      className="text-xs"
                    >
                      {otherPresence.status === 'online' ? '● Online' : '○ Offline'}
                    </Badge>
                  )}
                </div>
                {session?.subject && (
                  <p className="text-sm text-gray-500">{session.subject}</p>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Messages */}
      <MessageList messages={messages} loading={loading} />

      {/* Input */}
      <MessageInput onSend={sendMessage} sending={sending} />
    </div>
  );
}

