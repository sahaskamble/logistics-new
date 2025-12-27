import { setUserOffline } from "@/lib/actions/presence";
import { getCurrentUser } from "@/lib/auth/get-Current-user";
import { NextResponse } from "next/server";

// POST - Handle offline update via sendBeacon
export async function POST(req) {
  try {
    const { userId } = await req.json();
    
    if (!userId) {
      return NextResponse.json({
        success: false,
        error: "userId is required",
      }, { status: 400 });
    }

    const result = await setUserOffline(userId);
    
    return NextResponse.json({
      success: true,
      ...result,
    }, { status: 200 });
  } catch (error) {
    console.error("Error in presence offline POST:", error);
    // Always return 200 for sendBeacon to work
    return NextResponse.json({
      success: false,
      error: error.message || "Failed to set offline",
    }, { status: 200 });
  }
}

