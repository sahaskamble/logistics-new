'use server';

import { getCurrentUser } from "../auth/get-Current-user";
import { pbServer } from "../pocketbase";

// Get notifications for current user
export async function getNotifications({
  page = 1,
  perPage = 50,
  unreadOnly = false,
} = {}) {
  const pb = pbServer();
  const user = await getCurrentUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  try {
    // Determine user role for filtering
    const userRole = user.role || "Customer";
    
    let filter = `status = "Active" && createdFor = "${userRole}"`;
    
    if (unreadOnly) {
      filter += ` && (isRead = false || isRead = "")`;
    }

    const result = await pb.collection("notification").getList(page, perPage, {
      filter,
      sort: "-created",
    });

    return result;
  } catch (error) {
    console.error("Error fetching notifications:", error);
    throw error;
  }
}

// Get unread count
export async function getUnreadNotificationCount() {
  const pb = pbServer();
  const user = await getCurrentUser();

  if (!user) {
    return 0;
  }

  try {
    const userRole = user.role || "Customer";
    const result = await pb.collection("notification").getList(1, 1, {
      filter: `status = "Active" && createdFor = "${userRole}" && (isRead = false || isRead = "")`,
    });

    return result.totalItems;
  } catch (error) {
    console.error("Error fetching unread count:", error);
    return 0;
  }
}

// Mark notification as read
export async function markNotificationAsRead(notificationId) {
  const pb = pbServer();
  const user = await getCurrentUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  try {
    // Verify notification belongs to user's role
    const notification = await pb.collection("notification").getOne(notificationId);
    const userRole = user.role || "Customer";

    if (notification.createdFor !== userRole) {
      throw new Error("Unauthorized: You don't have permission to update this notification");
    }

    await pb.collection("notification").update(notificationId, {
      isRead: true,
    });

    return { success: true };
  } catch (error) {
    console.error("Error marking notification as read:", error);
    throw error;
  }
}

// Mark all notifications as read
export async function markAllNotificationsAsRead() {
  const pb = pbServer();
  const user = await getCurrentUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  try {
    const userRole = user.role || "Customer";
    
    // Get all unread notifications
    const unreadNotifications = await pb.collection("notification").getFullList({
      filter: `status = "Active" && createdFor = "${userRole}" && (isRead = false || isRead = "")`,
    });

    // Update each notification
    for (const notification of unreadNotifications) {
      await pb.collection("notification").update(notification.id, {
        isRead: true,
      });
    }

    return { success: true, count: unreadNotifications.length };
  } catch (error) {
    console.error("Error marking all notifications as read:", error);
    throw error;
  }
}

// Delete notification
export async function deleteNotification(notificationId) {
  const pb = pbServer();
  const user = await getCurrentUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  try {
    // Verify notification belongs to user's role
    const notification = await pb.collection("notification").getOne(notificationId);
    const userRole = user.role || "Customer";

    if (notification.createdFor !== userRole) {
      throw new Error("Unauthorized: You don't have permission to delete this notification");
    }

    await pb.collection("notification").delete(notificationId);
    return { success: true };
  } catch (error) {
    console.error("Error deleting notification:", error);
    throw error;
  }
}

