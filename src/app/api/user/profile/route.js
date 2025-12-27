import { getCurrentUserProfile, updateUserProfile } from "@/lib/actions/profile";
import { NextResponse } from "next/server";

// GET - Fetch current user's profile
export async function GET() {
  try {
    const profile = await getCurrentUserProfile();
    
    return NextResponse.json({
      success: true,
      data: profile || null
    }, { status: 200 });
  } catch (error) {
    console.error("Error fetching profile:", error);
    return NextResponse.json({
      success: false,
      error: error.message || "Failed to fetch profile"
    }, { status: error.message?.includes("Unauthorized") ? 403 : 500 });
  }
}

// PATCH - Update current user's profile
export async function PATCH(req) {
  try {
    const contentType = req.headers.get("content-type") || "";
    
    if (contentType.includes("multipart/form-data")) {
      // Handle FormData (with files)
      const formData = await req.formData();
      const updatedProfile = await updateUserProfile(formData);
      
      return NextResponse.json({
        success: true,
        data: updatedProfile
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
      
      const updatedProfile = await updateUserProfile(formData);
      
      return NextResponse.json({
        success: true,
        data: updatedProfile
      }, { status: 200 });
    }
  } catch (error) {
    console.error("Error updating profile:", error);
    return NextResponse.json({
      success: false,
      error: error.message || "Failed to update profile"
    }, { status: error.message?.includes("Unauthorized") ? 403 : 500 });
  }
}

