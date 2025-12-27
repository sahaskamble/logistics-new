'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { usePocketBaseClient } from './usePocketBaseClient';
import { useUser } from '@/contexts/UserContext';
import { toast } from 'sonner';

export function useMessages(chatId) {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const pb = usePocketBaseClient();
  const { user } = useUser();
  const unsubscribeRef = useRef(null);

  // Fetch messages
  const fetchMessages = useCallback(async () => {
    if (!chatId || !user?.id) return;

    try {
      const response = await fetch(`/api/chat/${chatId}/messages?page=1&perPage=100`);
      const data = await response.json();

      if (data.items) {
        setMessages(data.items);
      }

      // Fetch unread count
      const countResponse = await fetch(`/api/chat/${chatId}/messages?countOnly=true`);
      const countData = await countResponse.json();
      if (countData.success) {
        setUnreadCount(countData.count);
      }
    } catch (error) {
      console.error('Error fetching messages:', error);
    } finally {
      setLoading(false);
    }
  }, [chatId, user?.id]);

  // Send message
  const sendMessage = useCallback(async (content, attachments = null) => {
    if (!chatId || !content || sending) return;

    setSending(true);

    try {
      if (attachments) {
        // Handle file attachments
        const formData = new FormData();
        formData.append('content', content);
        
        if (attachments instanceof File) {
          formData.append('attachments', attachments);
        } else if (Array.isArray(attachments)) {
          attachments.forEach(file => {
            formData.append('attachments', file);
          });
        }

        const response = await fetch(`/api/chat/${chatId}/messages`, {
          method: 'POST',
          body: formData,
        });

        const result = await response.json();

        if (result.success) {
          // Message will be added via realtime subscription
          return result.data;
        } else {
          throw new Error(result.error);
        }
      } else {
        // Text message
        const response = await fetch(`/api/chat/${chatId}/messages`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ content }),
        });

        const result = await response.json();

        if (result.success) {
          // Message will be added via realtime subscription
          return result.data;
        } else {
          throw new Error(result.error);
        }
      }
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error('Failed to send message');
      throw error;
    } finally {
      setSending(false);
    }
  }, [chatId, sending]);

  // Mark messages as read
  const markAsRead = useCallback(async () => {
    if (!chatId || !user?.id) return;

    try {
      await fetch(`/api/chat/${chatId}/messages`, {
        method: 'PATCH',
      });

      // Update local state
      setMessages(prev =>
        prev.map(m => 
          m.sender !== user.id && !m.isRead
            ? { ...m, isRead: true }
            : m
        )
      );
      setUnreadCount(0);
    } catch (error) {
      console.error('Error marking messages as read:', error);
    }
  }, [chatId, user?.id]);

  // Set up realtime subscription for messages
  useEffect(() => {
    if (!pb || !chatId || !user?.id) return;

    // Fetch initial messages
    fetchMessages();

    // Mark existing messages as read when opening chat
    markAsRead();

    // Subscribe to realtime updates
    unsubscribeRef.current = pb.collection('messages').subscribe('*', (e) => {
      const record = e.record;

      // Only process messages for this chat
      if (record.chat === chatId) {
        if (e.action === 'create') {
          // New message
          setMessages(prev => {
            // Check if already exists
            if (prev.find(m => m.id === record.id)) return prev;
            return [...prev, record];
          });

          // If it's not from current user, update unread count
          if (record.sender !== user.id) {
            setUnreadCount(prev => prev + 1);
            // Auto-mark as read after a delay (or when user views)
          }
        } else if (e.action === 'update') {
          // Updated message (e.g., marked as read)
          setMessages(prev =>
            prev.map(m => m.id === record.id ? record : m)
          );
          
          // Update unread count if message was marked as read
          if (record.isRead && record.sender !== user.id) {
            setUnreadCount(prev => Math.max(0, prev - 1));
          }
        } else if (e.action === 'delete') {
          // Deleted message
          setMessages(prev => prev.filter(m => m.id !== record.id));
        }
      }
    });

    return () => {
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
      }
    };
  }, [pb, chatId, user?.id, fetchMessages, markAsRead]);

  return {
    messages,
    loading,
    sending,
    unreadCount,
    sendMessage,
    markAsRead,
    refetch: fetchMessages,
  };
}

