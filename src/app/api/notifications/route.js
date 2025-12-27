import { getNotifications, getUnreadNotificationCount, markAllNotificationsAsRead } from "@/lib/actions/notifications";
import { NextResponse } from "next/server";

// GET - Get notifications
export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get("page") || "1", 10);
    const perPage = parseInt(searchParams.get("perPage") || "50", 10);
    const unreadOnly = searchParams.get("unreadOnly") === "true";
    const countOnly = searchParams.get("countOnly") === "true";

    if (countOnly) {
      const count = await getUnreadNotificationCount();
      return NextResponse.json({
        success: true,
        count,
      }, { status: 200 });
    }

    const result = await getNotifications({
      page,
      perPage,
      unreadOnly,
    });

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("Error in notifications GET:", error);
    return NextResponse.json({
      success: false,
      error: error.message || "Failed to fetch notifications",
    }, { status: 500 });
  }
}

// POST - Mark all as read
export async function POST(req) {
  try {
    const result = await markAllNotificationsAsRead();
    return NextResponse.json({
      success: true,
      ...result,
    }, { status: 200 });
  } catch (error) {
    console.error("Error in notifications POST:", error);
    return NextResponse.json({
      success: false,
      error: error.message || "Failed to mark all as read",
    }, { status: 500 });
  }
}

