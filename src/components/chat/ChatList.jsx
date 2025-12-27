'use client';

import { useChatContext } from '@/contexts/ChatContext';
import { useMessages } from '@/lib/hooks/useMessages';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';
import { useUser } from '@/contexts/UserContext';
import { ScrollArea } from '@/components/ui/scroll-area';

export function ChatList() {
  const { sessions, loading, setActiveChatId, activeChatId } = useChatContext();
  const { user } = useUser();

  if (loading) {
    console.log(loading);
    return (
      <div className="p-4 text-center text-gray-500">Loading chats...</div>
    );
  }

  if (sessions.length === 0) {
    return (
      <div className="p-4 text-center text-gray-500">
        No chat sessions. Start a new conversation!
      </div>
    );
  }

  return (
    <ScrollArea className="flex-1">
      <div className="divide-y divide-gray-200 dark:divide-gray-800">
        {sessions.map((session) => {
          // Get other participant
          const otherParticipant =
            session.expand?.customer?.id === user?.id
              ? (session.expand?.agent || session.expand?.client)
              : session.expand?.customer;

          const otherName = otherParticipant?.name || 'Unknown';
          const otherAvatar = otherParticipant?.avatar;
          const initials = otherName
            .split(' ')
            .map(n => n[0])
            .join('')
            .toUpperCase()
            .slice(0, 2);

          // Get unread count (you can enhance this with a hook)
          const isActive = session.id === activeChatId;
          const isUnread = false; // You can add unread count logic here

          return (
            <div
              key={session.id}
              onClick={() => setActiveChatId(session.id)}
              className={cn(
                "p-4 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors",
                isActive && "bg-blue-50 dark:bg-blue-900/20"
              )}
            >
              <div className="flex items-start gap-3">
                <Avatar>
                  <AvatarImage src={otherAvatar} />
                  <AvatarFallback>{initials}</AvatarFallback>
                </Avatar>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-sm truncate">
                      {otherName}
                    </span>
                    {session.lastMessageAt && (
                      <span className="text-xs text-gray-500 flex-shrink-0">
                        {formatDistanceToNow(new Date(session.lastMessageAt), { addSuffix: true })}
                      </span>
                    )}
                  </div>

                  {session.subject && (
                    <p className="text-sm text-gray-600 dark:text-gray-400 truncate mt-1">
                      {session.subject}
                    </p>
                  )}

                  <div className="flex items-center gap-2 mt-1">
                    <Badge
                      variant={session.status === 'Open' ? 'default' : 'secondary'}
                      className="text-xs"
                    >
                      {session.status}
                    </Badge>
                    {session.serviceType && (
                      <span className="text-xs text-gray-500">
                        {session.serviceType}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </ScrollArea>
  );
}

