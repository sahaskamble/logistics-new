import { markNotificationAsRead, deleteNotification } from "@/lib/actions/notifications";
import { NextResponse } from "next/server";

// PATCH - Mark notification as read
export async function PATCH(req, { params }) {
  try {
    const { id } = params;
    const result = await markNotificationAsRead(id);
    
    return NextResponse.json({
      success: true,
      ...result,
    }, { status: 200 });
  } catch (error) {
    console.error("Error in notification PATCH:", error);
    return NextResponse.json({
      success: false,
      error: error.message || "Failed to mark notification as read",
    }, { status: 500 });
  }
}

// DELETE - Delete notification
export async function DELETE(req, { params }) {
  try {
    const { id } = params;
    const result = await deleteNotification(id);
    
    return NextResponse.json({
      success: true,
      ...result,
    }, { status: 200 });
  } catch (error) {
    console.error("Error in notification DELETE:", error);
    return NextResponse.json({
      success: false,
      error: error.message || "Failed to delete notification",
    }, { status: 500 });
  }
}

