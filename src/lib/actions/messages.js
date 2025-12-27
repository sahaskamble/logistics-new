'use server';

import { getCurrentUser } from "../auth/get-Current-user";
import { pbServer } from "../pocketbase";

// Get messages for a chat session
export async function getMessages(chatId, {
  page = 1,
  perPage = 100,
} = {}) {
  const pb = pbServer();
  const user = await getCurrentUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  try {
    // First verify user has access to this chat
    const session = await pb.collection("chat_session").getOne(chatId);
    
    if (session.customer !== user.id && 
        session.agent !== user.id && 
        session.client !== user.id) {
      throw new Error("Unauthorized: You don't have access to this chat");
    }

    const result = await pb.collection("messages").getList(page, perPage, {
      filter: `chat = "${chatId}"`,
      sort: "created",
      expand: "sender",
    });

    return result;
  } catch (error) {
    console.error("Error fetching messages:", error);
    throw error;
  }
}

// Send a message
export async function sendMessage(chatId, content, attachments = null) {
  const pb = pbServer();
  const user = await getCurrentUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  try {
    // Verify user has access to this chat
    const session = await pb.collection("chat_session").getOne(chatId);
    
    if (session.customer !== user.id && 
        session.agent !== user.id && 
        session.client !== user.id) {
      throw new Error("Unauthorized: You don't have permission to send messages in this chat");
    }

    // Prepare message data
    const messageData = {
      chat: chatId,
      sender: user.id,
      content: content,
      messageType: attachments ? "file" : "text",
      isRead: false,
    };

    let message;

    // Handle file attachments
    if (attachments) {
      const formData = new FormData();
      formData.append('chat', chatId);
      formData.append('sender', user.id);
      formData.append('content', content || '');
      formData.append('messageType', 'file');
      formData.append('isRead', 'false');
      
      if (attachments instanceof File) {
        formData.append('attachments', attachments);
      } else if (Array.isArray(attachments)) {
        attachments.forEach(file => {
          formData.append('attachments', file);
        });
      }

      message = await pb.collection("messages").create(formData);
    } else {
      message = await pb.collection("messages").create(messageData);
    }

    // Update chat session's lastMessageAt
    await pb.collection("chat_session").update(chatId, {
      lastMessageAt: new Date().toISOString(),
    });

    return message;
  } catch (error) {
    console.error("Error sending message:", error);
    throw error;
  }
}

// Mark messages as read
export async function markMessagesAsRead(chatId) {
  const pb = pbServer();
  const user = await getCurrentUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  try {
    // Verify user has access
    const session = await pb.collection("chat_session").getOne(chatId);
    
    if (session.customer !== user.id && 
        session.agent !== user.id && 
        session.client !== user.id) {
      throw new Error("Unauthorized: You don't have access to this chat");
    }

    // Get all unread messages in this chat (excluding own messages)
    const unreadMessages = await pb.collection("messages").getFullList({
      filter: `chat = "${chatId}" && isRead = false && sender != "${user.id}"`,
    });

    // Update each message
    for (const msg of unreadMessages) {
      await pb.collection("messages").update(msg.id, {
        isRead: true,
        readAt: new Date().toISOString(),
      });
    }

    return { success: true, count: unreadMessages.length };
  } catch (error) {
    console.error("Error marking messages as read:", error);
    throw error;
  }
}

// Get unread message count for a chat
export async function getUnreadMessageCount(chatId) {
  const pb = pbServer();
  const user = await getCurrentUser();

  if (!user) {
    return 0;
  }

  try {
    const result = await pb.collection("messages").getList(1, 1, {
      filter: `chat = "${chatId}" && isRead = false && sender != "${user.id}"`,
    });

    return result.totalItems;
  } catch (error) {
    console.error("Error getting unread count:", error);
    return 0;
  }
}

