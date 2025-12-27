import { logout } from "@/lib/auth/logout";
import { NextResponse } from "next/server";

export async function POST() {
  try {
    const result = await logout();

    if (result.success) {
      return NextResponse.json({
        success: true,
        message: "Logged out successfully",
      }, { status: 200 });
    } else {
      return NextResponse.json({
        success: false,
        error: result.error
      }, { status: 400 });
    }
  } catch (err) {
    console.error("Error during logout:", err);
    return NextResponse.json({
      error: "Logout failed"
    }, { status: 500 });
  }
}

