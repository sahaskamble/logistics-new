'use client';

import { useNotificationContext } from '@/contexts/NotificationContext';
import { formatDistanceToNow } from 'date-fns';
import { X, Link as LinkIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function NotificationItem({ notification, onClose }) {
  const { markAsRead, deleteNotification } = useNotificationContext();
  const isUnread = !notification.isRead;

  const handleClick = () => {
    if (isUnread) {
      markAsRead(notification.id);
    }

    // Handle navigation if links are present
    if (notification.link1) {
      window.location.href = notification.link1;
      onClose?.();
    } else if (notification.link2) {
      window.location.href = notification.link2;
      onClose?.();
    } else if (notification.link3) {
      window.location.href = notification.link3;
      onClose?.();
    }
  };

  const handleDelete = (e) => {
    e.stopPropagation();
    deleteNotification(notification.id);
  };

  return (
    <div
      className={cn(
        "p-4 hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer transition-colors relative group",
        isUnread && "bg-blue-50 dark:bg-blue-900/20"
      )}
      onClick={handleClick}
    >
      {/* Unread indicator */}
      {isUnread && (
        <div className="absolute left-0 top-0 bottom-0 w-1 bg-blue-500" />
      )}

      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-start gap-2">
            <div className="flex-1">
              <h4 className="font-medium text-sm mb-1">{notification.title}</h4>
              {notification.description && (
                <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
                  {notification.description}
                </p>
              )}

              {/* Links */}
              {(notification.link1 || notification.link2 || notification.link3) && (
                <div className="flex items-center gap-1 mt-2 text-xs text-blue-600 dark:text-blue-400">
                  <LinkIcon className="h-3 w-3" />
                  <span>Click to view</span>
                </div>
              )}

              {/* Timestamp */}
              <div className="text-xs text-gray-500 dark:text-gray-500 mt-2">
                {formatDistanceToNow(new Date(notification.created), { addSuffix: true })}
              </div>
            </div>
          </div>
        </div>

        {/* Delete button */}
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
          onClick={handleDelete}
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

