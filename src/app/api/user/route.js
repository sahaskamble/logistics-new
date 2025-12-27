import { getCurrentUser } from "@/lib/auth/get-Current-user";
import { updateUser } from "@/lib/actions/profile";
import { NextResponse } from "next/server";

// GET - Fetch current user data
export async function GET() {
  try {
    const user = await getCurrentUser();
    
    if (!user) {
      return NextResponse.json({
        success: false,
        error: "Unauthorized"
      }, { status: 403 });
    }
    
    return NextResponse.json({
      success: true,
      data: user
    }, { status: 200 });
  } catch (error) {
    console.error("Error fetching user:", error);
    return NextResponse.json({
      success: false,
      error: error.message || "Failed to fetch user"
    }, { status: 500 });
  }
}

// PATCH - Update current user data
export async function PATCH(req) {
  try {
    const contentType = req.headers.get("content-type") || "";
    
    if (contentType.includes("multipart/form-data")) {
      // Handle FormData (with files like avatar)
      const formData = await req.formData();
      const updatedUser = await updateUser(formData);
      
      return NextResponse.json({
        success: true,
        data: updatedUser
      }, { status: 200 });
    } else {
      // Handle JSON (without files)
      const data = await req.json();
      
      // Convert to FormData for consistency
      const formData = new FormData();
      Object.entries(data).forEach(([key, value]) => {
        if (value !== null && value !== undefined && value !== "") {
          formData.append(key, typeof value === "string" ? value : JSON.stringify(value));
        }
      });
      
      const updatedUser = await updateUser(formData);
      
      return NextResponse.json({
        success: true,
        data: updatedUser
      }, { status: 200 });
    }
  } catch (error) {
    console.error("Error updating user:", error);
    return NextResponse.json({
      success: false,
      error: error.message || "Failed to update user"
    }, { status: error.message?.includes("Unauthorized") ? 403 : 500 });
  }
}

