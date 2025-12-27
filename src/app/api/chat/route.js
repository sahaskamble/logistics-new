import { getChatSessions, createChatSession } from "@/lib/actions/chat";
import { NextResponse } from "next/server";

// GET - Get chat sessions
export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get("page") || "1", 10);
    const perPage = parseInt(searchParams.get("perPage") || "50", 10);
    const status = searchParams.get("status");

    const result = await getChatSessions({
      page,
      perPage,
      status: status || null,
    });

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("Error in chat GET:", error);
    return NextResponse.json({
      success: false,
      error: error.message || "Failed to fetch chat sessions",
    }, { status: 500 });
  }
}

// POST - Create new chat session
export async function POST(req) {
  try {
    const data = await req.json();
    const session = await createChatSession(data);
    
    return NextResponse.json({
      success: true,
      data: session,
    }, { status: 201 });
  } catch (error) {
    console.error("Error in chat POST:", error);
    return NextResponse.json({
      success: false,
      error: error.message || "Failed to create chat session",
    }, { status: 500 });
  }
}

