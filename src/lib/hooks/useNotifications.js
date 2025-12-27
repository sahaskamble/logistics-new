'use client';

import { useState, useEffect, useCallback } from 'react';
import { usePocketBaseClient } from './usePocketBaseClient';
import { useUser } from '@/contexts/UserContext';
import { toast } from 'sonner';

export function useNotifications() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const pb = usePocketBaseClient();
  const { user } = useUser();

  // Debug: Log when user or role changes
  useEffect(() => {
    if (user) {
      console.log('[Notifications] User loaded:', { id: user.id, role: user.role });
    } else {
      console.log('[Notifications] No user');
    }
  }, [user]);

  // Fetch notifications
  const fetchNotifications = useCallback(async () => {
    if (!user?.role) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const response = await fetch('/api/notifications?page=1&perPage=50');
      
      if (!response.ok) {
        console.error('Failed to fetch notifications:', response.status, response.statusText);
        setNotifications([]);
        setUnreadCount(0);
        setLoading(false);
        return;
      }
      
      const data = await response.json();

      // Check if API returned an error
      if (data.success === false) {
        console.error('API error:', data.error);
        setNotifications([]);
        setUnreadCount(0);
        return;
      }

      // Handle PocketBase result format (has items array)
      if (data.items && Array.isArray(data.items)) {
        setNotifications(data.items);
        // Count unread from items
        const unread = data.items.filter(n => !n.isRead || n.isRead === false).length;
        setUnreadCount(unread);
      } else {
        // Handle case where API returns success but no items
        setNotifications([]);
        setUnreadCount(0);
      }
    } catch (error) {
      console.error('Error fetching notifications:', error);
      setNotifications([]);
      setUnreadCount(0);
    } finally {
      setLoading(false);
    }
  }, [user?.role]);

  // Fetch unread count only
  const fetchUnreadCount = useCallback(async () => {
    if (!user?.role) return;

    try {
      const response = await fetch('/api/notifications?countOnly=true');
      
      if (!response.ok) {
        console.error('Failed to fetch unread count:', response.status);
        return;
      }
      
      const data = await response.json();

      if (data.success && typeof data.count === 'number') {
        setUnreadCount(data.count);
      }
    } catch (error) {
      console.error('Error fetching unread count:', error);
    }
  }, [user?.role]);

  // Mark notification as read
  const markAsRead = useCallback(async (notificationId) => {
    try {
      const response = await fetch(`/api/notifications/${notificationId}`, {
        method: 'PATCH',
      });

      if (response.ok) {
        setNotifications(prev =>
          prev.map(n => n.id === notificationId ? { ...n, isRead: true } : n)
        );
        setUnreadCount(prev => Math.max(0, prev - 1));
      }
    } catch (error) {
      console.error('Error marking notification as read:', error);
      toast.error('Failed to mark notification as read');
    }
  }, []);

  // Mark all as read
  const markAllAsRead = useCallback(async () => {
    try {
      const response = await fetch('/api/notifications', {
        method: 'POST',
      });

      if (response.ok) {
        setNotifications(prev =>
          prev.map(n => ({ ...n, isRead: true }))
        );
        setUnreadCount(0);
        toast.success('All notifications marked as read');
      }
    } catch (error) {
      console.error('Error marking all as read:', error);
      toast.error('Failed to mark all notifications as read');
    }
  }, []);

  // Delete notification
  const deleteNotification = useCallback(async (notificationId) => {
    try {
      const response = await fetch(`/api/notifications/${notificationId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        setNotifications(prev => prev.filter(n => n.id !== notificationId));
        // Update unread count if it was unread
        const notification = notifications.find(n => n.id === notificationId);
        if (notification && !notification.isRead) {
          setUnreadCount(prev => Math.max(0, prev - 1));
        }
      }
    } catch (error) {
      console.error('Error deleting notification:', error);
      toast.error('Failed to delete notification');
    }
  }, [notifications]);

  // Set up realtime subscription
  useEffect(() => {
    if (!user?.role) {
      console.log('[Notifications] No user role, setting loading to false');
      setLoading(false);
      return;
    }

    console.log('[Notifications] Fetching notifications for role:', user.role);
    // Fetch initial notifications first
    fetchNotifications();

    // Only set up realtime subscription if pb is available
    if (!pb) {
      console.warn('PocketBase client not available for realtime subscription');
      return;
    }

    let unsubscribe = null;
    
    try {
      // Subscribe to realtime updates
      unsubscribe = pb.collection('notification').subscribe('*', (e) => {
        const record = e.record;

        // Only process notifications for current user's role
        if (record.createdFor === user.role && record.status === 'Active') {
          if (e.action === 'create') {
            // New notification
            setNotifications(prev => {
              // Check if already exists to avoid duplicates
              if (prev.find(n => n.id === record.id)) return prev;
              return [record, ...prev];
            });
            if (!record.isRead) {
              setUnreadCount(prev => prev + 1);
              // Show toast for new notification
              toast.info(record.title, {
                description: record.description,
              });
            }
          } else if (e.action === 'update') {
            // Updated notification
            setNotifications(prev =>
              prev.map(n => n.id === record.id ? record : n)
            );
            // Recalculate unread count
            fetchNotifications();
          } else if (e.action === 'delete') {
            // Deleted notification
            setNotifications(prev => prev.filter(n => n.id !== record.id));
            // Recalculate unread count
            fetchNotifications();
          }
        }
      });
    } catch (error) {
      console.error('Error setting up realtime subscription:', error);
    }

    return () => {
      if (unsubscribe && typeof unsubscribe === 'function') {
        try {
          unsubscribe();
        } catch (error) {
          console.error('Error unsubscribing:', error);
        }
      }
    };
  }, [pb, user?.role, fetchNotifications]);

  return {
    notifications,
    unreadCount,
    loading,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    refetch: fetchNotifications,
  };
}

