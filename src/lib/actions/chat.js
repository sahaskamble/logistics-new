'use server';

import { getCurrentUser } from "../auth/get-Current-user";
import { pbServer } from "../pocketbase";

// Get chat sessions for current user
export async function getChatSessions({
  page = 1,
  perPage = 50,
  status = null,
} = {}) {
  const pb = pbServer();
  const user = await getCurrentUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  try {
    let filter = `customer = "${user.id}" || agent = "${user.id}" || client = "${user.id}"`;
    
    if (status) {
      filter += ` && status = "${status}"`;
    }

    const result = await pb.collection("chat_session").getList(page, perPage, {
      filter,
      sort: "-lastMessageAt",
      expand: "customer,agent,client",
    });

    return result;
  } catch (error) {
    console.error("Error fetching chat sessions:", error);
    throw error;
  }
}

// Get single chat session by ID
export async function getChatSessionById(sessionId) {
  const pb = pbServer();
  const user = await getCurrentUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  try {
    const session = await pb.collection("chat_session").getOne(sessionId, {
      expand: "customer,agent,client,relatedOrderid",
    });

    // Verify user has access to this session
    if (session.customer !== user.id && 
        session.agent !== user.id && 
        session.client !== user.id) {
      throw new Error("Unauthorized: You don't have access to this chat session");
    }

    return session;
  } catch (error) {
    console.error("Error fetching chat session:", error);
    throw error;
  }
}

// Create new chat session
export async function createChatSession(data) {
  const pb = pbServer();
  const user = await getCurrentUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  try {
    const sessionData = {
      customer: user.id,
      subject: data.subject || "",
      serviceType: data.serviceType || "",
      chatType: data.chatType || "support",
      status: "Open",
      lastMessageAt: new Date().toISOString(),
    };

    // Add optional fields
    if (data.relatedOrderid) {
      sessionData.relatedOrderid = data.relatedOrderid;
    }

    const session = await pb.collection("chat_session").create(sessionData);
    return session;
  } catch (error) {
    console.error("Error creating chat session:", error);
    throw error;
  }
}

// Update chat session
export async function updateChatSession(sessionId, data) {
  const pb = pbServer();
  const user = await getCurrentUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  try {
    // Verify user has access
    const session = await pb.collection("chat_session").getOne(sessionId);
    
    if (session.customer !== user.id && 
        session.agent !== user.id && 
        session.client !== user.id) {
      throw new Error("Unauthorized: You don't have permission to update this chat session");
    }

    // Only allow updating certain fields
    const updateData = {};
    if (data.status !== undefined) updateData.status = data.status;
    if (data.subject !== undefined) updateData.subject = data.subject;
    if (data.closed_at !== undefined) updateData.closed_at = data.closed_at;
    if (data.agent !== undefined) updateData.agent = data.agent;

    const updated = await pb.collection("chat_session").update(sessionId, updateData);
    return updated;
  } catch (error) {
    console.error("Error updating chat session:", error);
    throw error;
  }
}

// Close chat session
export async function closeChatSession(sessionId) {
  return updateChatSession(sessionId, {
    status: "Close",
    closed_at: new Date().toISOString(),
  });
}

