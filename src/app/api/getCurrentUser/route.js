import { getCurrentUser } from "@/lib/auth/get-Current-user";
import { refreshAuth } from "@/lib/auth/refresh-auth";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    // First try to refresh the auth token (this is a Route Handler, so we can modify cookies)
    await refreshAuth();

    // Then get the current user
    const user = await getCurrentUser();

    return NextResponse.json({
      output: user,
      success: true
    }, { status: 200 })
  } catch (err) {
    console.error("Error Getting Current User!!", err);
    return NextResponse.json({
      error: err.message || "Failed to get current user",
    }, { status: 400 });
  }
}
