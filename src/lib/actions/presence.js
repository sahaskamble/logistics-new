'use server';

import { getCurrentUser } from "../auth/get-Current-user";
import { pbServer } from "../pocketbase";

// Set user online
export async function setUserOnline(userId) {
  const pb = pbServer();
  const user = await getCurrentUser();

  if (!user || user.id !== userId) {
    throw new Error("Unauthorized");
  }

  try {
    // Try to get existing presence record
    let presence;
    try {
      presence = await pb.collection("presence").getFirstListItem(`user = "${userId}"`);
      
      // Update existing
      await pb.collection("presence").update(presence.id, {
        status: "online",
        lastSeen: new Date().toISOString(),
      });
    } catch (error) {
      // Create new if doesn't exist
      presence = await pb.collection("presence").create({
        user: userId,
        status: "online",
        lastSeen: new Date().toISOString(),
      });
    }

    return presence;
  } catch (error) {
    console.error("Error setting user online:", error);
    throw error;
  }
}

// Set user offline
export async function setUserOffline(userId) {
  const pb = pbServer();
  const user = await getCurrentUser();

  if (!user || user.id !== userId) {
    throw new Error("Unauthorized");
  }

  try {
    const presence = await pb.collection("presence").getFirstListItem(`user = "${userId}"`);
    
    await pb.collection("presence").update(presence.id, {
      status: "offline",
      lastSeen: new Date().toISOString(),
    });

    return { success: true };
  } catch (error) {
    // If presence doesn't exist, that's okay
    if (error.status === 404) {
      return { success: true };
    }
    console.error("Error setting user offline:", error);
    throw error;
  }
}

// Update last seen (heartbeat)
export async function updateLastSeen(userId) {
  const pb = pbServer();
  const user = await getCurrentUser();

  if (!user || user.id !== userId) {
    throw new Error("Unauthorized");
  }

  try {
    const presence = await pb.collection("presence").getFirstListItem(`user = "${userId}"`);
    
    await pb.collection("presence").update(presence.id, {
      lastSeen: new Date().toISOString(),
    });

    return { success: true };
  } catch (error) {
    // If presence doesn't exist, create it
    if (error.status === 404) {
      return await setUserOnline(userId);
    }
    console.error("Error updating last seen:", error);
    throw error;
  }
}

// Get presence for user(s)
export async function getPresence(userIds) {
  const pb = pbServer();
  const user = await getCurrentUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  try {
    // If single userId, return single result
    if (typeof userIds === 'string') {
      try {
        const presence = await pb.collection("presence").getFirstListItem(
          `user = "${userIds}"`,
          { expand: "user" }
        );
        return presence;
      } catch (error) {
        // Return default offline status
        return {
          user: userIds,
          status: "offline",
          lastSeen: null,
        };
      }
    }

    // Multiple userIds
    if (Array.isArray(userIds) && userIds.length > 0) {
      const filter = userIds.map(id => `user = "${id}"`).join(" || ");
      const presences = await pb.collection("presence").getFullList({
        filter,
        expand: "user",
      });

      // Return as map
      const presenceMap = {};
      userIds.forEach(id => {
        const presence = presences.find(p => p.user === id);
        presenceMap[id] = presence || {
          user: id,
          status: "offline",
          lastSeen: null,
        };
      });

      return presenceMap;
    }

    return {};
  } catch (error) {
    console.error("Error getting presence:", error);
    throw error;
  }
}

// Set user status (online, away, busy, offline)
export async function setUserStatus(userId, status, statusMessage = null) {
  const pb = pbServer();
  const user = await getCurrentUser();

  if (!user || user.id !== userId) {
    throw new Error("Unauthorized");
  }

  try {
    const presence = await pb.collection("presence").getFirstListItem(`user = "${userId}"`);
    
    const updateData = {
      status: status,
      lastSeen: new Date().toISOString(),
    };

    if (statusMessage !== null) {
      updateData.statusMessage = statusMessage;
    }

    await pb.collection("presence").update(presence.id, updateData);

    return { success: true };
  } catch (error) {
    // If presence doesn't exist, create it
    if (error.status === 404) {
      const presence = await pb.collection("presence").create({
        user: userId,
        status: status,
        lastSeen: new Date().toISOString(),
        statusMessage: statusMessage || null,
      });
      return presence;
    }
    console.error("Error setting user status:", error);
    throw error;
  }
}

