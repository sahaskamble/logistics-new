import { setUserOnline, setUserOffline, updateLastSeen, getPresence } from "@/lib/actions/presence";
import { getCurrentUser } from "@/lib/auth/get-Current-user";
import { NextResponse } from "next/server";

// GET - Get presence for user(s)
export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");
    const userIds = searchParams.get("userIds");

    if (userIds) {
      // Multiple user IDs (comma-separated)
      const ids = userIds.split(",").map(id => id.trim());
      const presence = await getPresence(ids);
      return NextResponse.json({
        success: true,
        data: presence,
      }, { status: 200 });
    } else if (userId) {
      // Single user ID
      const presence = await getPresence(userId);
      return NextResponse.json({
        success: true,
        data: presence,
      }, { status: 200 });
    } else {
      return NextResponse.json({
        success: false,
        error: "userId or userIds parameter is required",
      }, { status: 400 });
    }
  } catch (error) {
    console.error("Error in presence GET:", error);
    return NextResponse.json({
      success: false,
      error: error.message || "Failed to get presence",
    }, { status: 500 });
  }
}

// POST - Set user online/offline or update last seen
export async function POST(req) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({
        success: false,
        error: "Unauthorized",
      }, { status: 401 });
    }

    const { action } = await req.json();
    const userId = user.id;

    switch (action) {
      case "online":
        const onlineResult = await setUserOnline(userId);
        return NextResponse.json({
          success: true,
          data: onlineResult,
        }, { status: 200 });

      case "offline":
        const offlineResult = await setUserOffline(userId);
        return NextResponse.json({
          success: true,
          ...offlineResult,
        }, { status: 200 });

      case "heartbeat":
        const heartbeatResult = await updateLastSeen(userId);
        return NextResponse.json({
          success: true,
          ...heartbeatResult,
        }, { status: 200 });

      default:
        return NextResponse.json({
          success: false,
          error: "Invalid action. Use 'online', 'offline', or 'heartbeat'",
        }, { status: 400 });
    }
  } catch (error) {
    console.error("Error in presence POST:", error);
    return NextResponse.json({
      success: false,
      error: error.message || "Failed to update presence",
    }, { status: 500 });
  }
}

