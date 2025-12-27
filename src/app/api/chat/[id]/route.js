import { getChatSessionById, updateChatSession, closeChatSession } from "@/lib/actions/chat";
import { NextResponse } from "next/server";

// GET - Get single chat session
export async function GET(req, { params }) {
  try {
    const { id } = params;
    const session = await getChatSessionById(id);
    
    return NextResponse.json({
      success: true,
      data: session,
    }, { status: 200 });
  } catch (error) {
    console.error("Error in chat session GET:", error);
    return NextResponse.json({
      success: false,
      error: error.message || "Failed to fetch chat session",
    }, { status: 500 });
  }
}

// PATCH - Update chat session
export async function PATCH(req, { params }) {
  try {
    const { id } = params;
    const data = await req.json();
    
    // Check if closing session
    if (data.status === "Close") {
      const result = await closeChatSession(id);
      return NextResponse.json({
        success: true,
        data: result,
      }, { status: 200 });
    }
    
    const result = await updateChatSession(id, data);
    
    return NextResponse.json({
      success: true,
      data: result,
    }, { status: 200 });
  } catch (error) {
    console.error("Error in chat session PATCH:", error);
    return NextResponse.json({
      success: false,
      error: error.message || "Failed to update chat session",
    }, { status: 500 });
  }
}

