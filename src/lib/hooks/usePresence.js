'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { usePocketBaseClient } from './usePocketBaseClient';
import { useUser } from '@/contexts/UserContext';

export function usePresence() {
  const [isOnline, setIsOnline] = useState(false);
  const [presenceRecord, setPresenceRecord] = useState(null);
  const pb = usePocketBaseClient();
  const { user } = useUser();
  const heartbeatIntervalRef = useRef(null);
  const unsubscribeRef = useRef(null);

  // Initialize presence (set online)
  const initializePresence = useCallback(async () => {
    if (!user?.id) return;

    try {
      const response = await fetch('/api/presence', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ action: 'online' }),
      });

      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          setPresenceRecord(result.data);
          setIsOnline(true);
        }
      }
    } catch (error) {
      console.error('Error initializing presence:', error);
    }
  }, [user?.id]);

  // Set offline
  const setOffline = useCallback(async () => {
    if (!user?.id) return;

    try {
      // Try normal fetch first
      await fetch('/api/presence', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ action: 'offline' }),
      }).catch(() => {});

      // Also try sendBeacon for reliability
      if (navigator.sendBeacon) {
        navigator.sendBeacon(
          '/api/presence/offline',
          JSON.stringify({ userId: user.id })
        );
      }

      setIsOnline(false);
    } catch (error) {
      console.error('Error setting offline:', error);
    }
  }, [user?.id]);

  // Heartbeat (update lastSeen)
  const sendHeartbeat = useCallback(async () => {
    if (!user?.id || !isOnline) return;

    try {
      await fetch('/api/presence', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ action: 'heartbeat' }),
      });
    } catch (error) {
      console.error('Error sending heartbeat:', error);
    }
  }, [user?.id, isOnline]);

  // Set up presence on mount
  useEffect(() => {
    if (!user?.id || !pb) return;

    // Initialize presence
    initializePresence();

    // Set up heartbeat (every 30 seconds)
    heartbeatIntervalRef.current = setInterval(() => {
      sendHeartbeat();
    }, 30000); // 30 seconds

    // Handle visibility change (tab focus/blur)
    const handleVisibilityChange = async () => {
      if (document.hidden) {
        // Tab hidden - could set to away, but for now keep online
        // You can implement away status later
      } else {
        // Tab visible - ensure online
        if (!isOnline) {
          await initializePresence();
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Handle page unload
    const handleBeforeUnload = () => {
      setOffline();
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    // Subscribe to own presence changes
    unsubscribeRef.current = pb.collection('presence').subscribe('*', (e) => {
      if (e.record.user === user.id) {
        setPresenceRecord(e.record);
        setIsOnline(e.record.status === 'online');
      }
    });

    // Cleanup
    return () => {
      if (heartbeatIntervalRef.current) {
        clearInterval(heartbeatIntervalRef.current);
      }
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
      }
      setOffline();
    };
  }, [user?.id, pb, initializePresence, sendHeartbeat, setOffline, isOnline]);

  return {
    isOnline,
    presenceRecord,
    initializePresence,
    setOffline,
  };
}

// Hook to get presence for other users
export function useUserPresence(userIds) {
  const [presenceMap, setPresenceMap] = useState({});
  const pb = usePocketBaseClient();
  const { user } = useUser();

  // Fetch initial presence
  const fetchPresence = useCallback(async () => {
    if (!userIds || (Array.isArray(userIds) && userIds.length === 0)) return;

    try {
      const ids = Array.isArray(userIds) ? userIds.join(',') : userIds;
      const response = await fetch(`/api/presence?userIds=${ids}`);
      const data = await response.json();

      if (data.success) {
        if (Array.isArray(userIds)) {
          setPresenceMap(data.data);
        } else {
          setPresenceMap({ [userIds]: data.data });
        }
      }
    } catch (error) {
      console.error('Error fetching presence:', error);
    }
  }, [userIds]);

  // Set up subscription
  useEffect(() => {
    if (!pb || !userIds) return;

    // Fetch initial presence
    fetchPresence();

    // Subscribe to realtime updates
    const unsubscribe = pb.collection('presence').subscribe('*', (e) => {
      const record = e.record;
      const ids = Array.isArray(userIds) ? userIds : [userIds];

      if (ids.includes(record.user)) {
        setPresenceMap(prev => ({
          ...prev,
          [record.user]: record,
        }));
      }
    });

    return () => {
      unsubscribe();
    };
  }, [pb, userIds, fetchPresence]);

  return presenceMap;
}

