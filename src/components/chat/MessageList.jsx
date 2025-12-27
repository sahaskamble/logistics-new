'use client';

import { useEffect, useRef } from 'react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { formatDistanceToNow } from 'date-fns';
import { useUser } from '@/contexts/UserContext';
import { cn } from '@/lib/utils';

export function MessageList({ messages, loading }) {
  const { user } = useUser();
  const scrollRef = useRef(null);
  const messagesEndRef = useRef(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (loading) {
    return (
      <ScrollArea className="flex-1">
        <div className="p-4 text-center text-gray-500">Loading messages...</div>
      </ScrollArea>
    );
  }

  if (messages.length === 0) {
    return (
      <ScrollArea className="flex-1">
        <div className="p-4 text-center text-gray-500">
          No messages yet. Start the conversation!
        </div>
      </ScrollArea>
    );
  }

  return (
    <ScrollArea className="flex-1" ref={scrollRef}>
      <div className="p-4 space-y-4">
        {messages.map((message, index) => {
          const isOwn = message.sender === user?.id;
          const senderName = message.expand?.sender?.name || 'Unknown';
          const senderAvatar = message.expand?.sender?.avatar;
          const initials = senderName
            .split(' ')
            .map(n => n[0])
            .join('')
            .toUpperCase()
            .slice(0, 2);

          // Group consecutive messages from same sender
          const prevMessage = index > 0 ? messages[index - 1] : null;
          const showAvatar = !prevMessage || prevMessage.sender !== message.sender;
          const showTimestamp = 
            !prevMessage || 
            new Date(message.created) - new Date(prevMessage.created) > 5 * 60 * 1000; // 5 minutes

          return (
            <div
              key={message.id}
              className={cn(
                "flex gap-3",
                isOwn && "flex-row-reverse"
              )}
            >
              {/* Avatar */}
              {showAvatar && (
                <Avatar className="h-8 w-8 flex-shrink-0">
                  <AvatarImage src={senderAvatar} alt={senderName} />
                  <AvatarFallback>{initials}</AvatarFallback>
                </Avatar>
              )}

              {/* Message content */}
              <div
                className={cn(
                  "flex flex-col gap-1 max-w-[70%]",
                  !showAvatar && (isOwn ? "mr-11" : "ml-11")
                )}
              >
                {/* Sender name and timestamp */}
                {(showAvatar || showTimestamp) && (
                  <div
                    className={cn(
                      "flex items-center gap-2 text-xs text-gray-500",
                      isOwn && "flex-row-reverse"
                    )}
                  >
                    {showAvatar && !isOwn && (
                      <span className="font-medium">{senderName}</span>
                    )}
                    {showTimestamp && (
                      <span>
                        {formatDistanceToNow(new Date(message.created), { addSuffix: true })}
                      </span>
                    )}
                  </div>
                )}

                {/* Message bubble */}
                <div
                  className={cn(
                    "rounded-lg px-4 py-2",
                    isOwn
                      ? "bg-blue-500 text-white"
                      : "bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white"
                  )}
                >
                  {message.content && (
                    <p className="text-sm whitespace-pre-wrap break-words">
                      {message.content}
                    </p>
                  )}

                  {/* Attachments */}
                  {message.attachments && (
                    <div className="mt-2 space-y-2">
                      {Array.isArray(message.attachments) ? (
                        message.attachments.map((file, idx) => (
                          <a
                            key={idx}
                            href={`${process.env.NEXT_PUBLIC_PB_URL}/api/files/messages/${message.id}/${file}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block text-sm underline"
                          >
                            {file}
                          </a>
                        ))
                      ) : (
                        <a
                          href={`${process.env.NEXT_PUBLIC_PB_URL}/api/files/messages/${message.id}/${message.attachments}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block text-sm underline"
                        >
                          {message.attachments}
                        </a>
                      )}
                    </div>
                  )}

                  {/* Read indicator */}
                  {isOwn && message.isRead && (
                    <div className="text-xs opacity-70 mt-1">✓ Read</div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>
    </ScrollArea>
  );
}

