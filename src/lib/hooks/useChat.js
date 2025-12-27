'use client';

import { useState, useEffect, useCallback } from 'react';
import { usePocketBaseClient } from './usePocketBaseClient';
import { useUser } from '@/contexts/UserContext';

export function useChat() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const pb = usePocketBaseClient();
  const { user } = useUser();

  // Fetch chat sessions
  const fetchSessions = useCallback(async (filters = {}) => {
    console.log("Loading...")
    if (!user?.id) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: '1',
        perPage: '50',
        ...filters,
      });

      console.log("Search Params", params);
      const response = await fetch(`/api/chat?${params}`);
      const data = await response.json();

      if (data.items) {
        setSessions(data.items);
      } else if (data.success === false) {
        console.error('Error fetching chat sessions:', data.error);
        setSessions([]);
      } else {
        // Handle case where result might be direct list response
        setSessions(Array.isArray(data) ? data : []);
      }
    } catch (error) {
      console.error('Error fetching chat sessions:', error);
      setSessions([]);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  // Create new chat session
  const createSession = useCallback(async (data) => {
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (result.success) {
        setSessions(prev => [result.data, ...prev]);
        return result.data;
      } else {
        throw new Error(result.error);
      }
    } catch (error) {
      console.error('Error creating chat session:', error);
      throw error;
    }
  }, []);

  // Update chat session
  const updateSession = useCallback(async (sessionId, data) => {
    try {
      const response = await fetch(`/api/chat/${sessionId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (result.success) {
        setSessions(prev =>
          prev.map(s => s.id === sessionId ? result.data : s)
        );
        return result.data;
      } else {
        throw new Error(result.error);
      }
    } catch (error) {
      console.error('Error updating chat session:', error);
      throw error;
    }
  }, []);

  // Set up realtime subscription for chat sessions
  useEffect(() => {
    console.log("Loading....")
    if (!user?.id) {
      setLoading(false);
      return;
    }

    if (!pb) {
      console.log("Pb is not available")
      // Wait for pb to be available
      return;
    }

    // Fetch initial sessions
    fetchSessions();

    // Subscribe to realtime updates
    let unsubscribe;
    try {
      unsubscribe = pb.collection('chat_session').subscribe('*', (e) => {
        const record = e.record;

        // Check if this session involves current user
        if (record.customer === user.id ||
          record.agent === user.id ||
          record.client === user.id) {
          if (e.action === 'create') {
            // New session
            setSessions(prev => {
              // Check if already exists
              if (prev.find(s => s.id === record.id)) return prev;
              return [record, ...prev];
            });
          } else if (e.action === 'update') {
            // Updated session
            setSessions(prev =>
              prev.map(s => s.id === record.id ? record : s)
            );
          } else if (e.action === 'delete') {
            // Deleted session
            setSessions(prev => prev.filter(s => s.id !== record.id));
          }
        }
      });
    } catch (error) {
      console.error('Error subscribing to chat sessions:', error);
      unsubscribe = null;
    }

    return () => {
      if (unsubscribe && typeof unsubscribe === 'function') {
        unsubscribe();
      }
    };
  }, [pb, user?.id, fetchSessions]);

  return {
    sessions,
    loading,
    fetchSessions,
    createSession,
    updateSession,
  };
}

