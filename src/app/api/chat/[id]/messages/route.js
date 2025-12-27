import { getMessages, sendMessage, markMessagesAsRead, getUnreadMessageCount } from "@/lib/actions/messages";
import { NextResponse } from "next/server";

// GET - Get messages for a chat
export async function GET(req, { params }) {
  try {
    const { id } = params;
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get("page") || "1", 10);
    const perPage = parseInt(searchParams.get("perPage") || "100", 10);
    const countOnly = searchParams.get("countOnly") === "true";

    if (countOnly) {
      const count = await getUnreadMessageCount(id);
      return NextResponse.json({
        success: true,
        count,
      }, { status: 200 });
    }

    const result = await getMessages(id, { page, perPage });
    
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("Error in messages GET:", error);
    return NextResponse.json({
      success: false,
      error: error.message || "Failed to fetch messages",
    }, { status: 500 });
  }
}

// POST - Send message
export async function POST(req, { params }) {
  try {
    const { id } = params;
    const contentType = req.headers.get("content-type") || "";
    
    if (contentType.includes("multipart/form-data")) {
      // Handle file attachments
      const formData = await req.formData();
      const content = formData.get("content") || "";
      const attachments = formData.get("attachments");
      
      const message = await sendMessage(id, content, attachments);
      
      return NextResponse.json({
        success: true,
        data: message,
      }, { status: 201 });
    } else {
      // Handle JSON
      const { content, attachments } = await req.json();
      const message = await sendMessage(id, content, attachments || null);
      
      return NextResponse.json({
        success: true,
        data: message,
      }, { status: 201 });
    }
  } catch (error) {
    console.error("Error in messages POST:", error);
    return NextResponse.json({
      success: false,
      error: error.message || "Failed to send message",
    }, { status: 500 });
  }
}

// PATCH - Mark messages as read
export async function PATCH(req, { params }) {
  try {
    const { id } = params;
    const result = await markMessagesAsRead(id);
    
    return NextResponse.json({
      success: true,
      ...result,
    }, { status: 200 });
  } catch (error) {
    console.error("Error in messages PATCH:", error);
    return NextResponse.json({
      success: false,
      error: error.message || "Failed to mark messages as read",
    }, { status: 500 });
  }
}

