import { getCfsServiceRequestById, updateCfsServiceRequest } from "@/lib/actions/service-requests";
import { NextResponse } from "next/server";

// GET single service request
export async function GET(req, { params }) {
  try {
    const { id } = await params;
    
    const request = await getCfsServiceRequestById(id);
    
    return NextResponse.json(request, { status: 200 });
  } catch (error) {
    console.error("Error fetching service request:", error);
    return NextResponse.json({
      error: error.message || "Failed to fetch service request"
    }, { status: error.message?.includes("Unauthorized") ? 403 : 404 });
  }
}

// PATCH/UPDATE service request
export async function PATCH(req, { params }) {
  try {
    const { id } = await params;
    
    // Check if request has FormData (for file uploads) or JSON
    const contentType = req.headers.get("content-type") || "";
    
    if (contentType.includes("multipart/form-data")) {
      // Handle FormData (with files)
      const formData = await req.formData();
      formData.append("requestId", id); // Add requestId to FormData
      
      const updatedRequest = await updateCfsServiceRequest(formData);
      
      return NextResponse.json({
        success: true,
        data: updatedRequest
      }, { status: 200 });
    } else {
      // Handle JSON (without files)
      const data = await req.json();
      data.requestId = id; // Add requestId to data
      
      // Convert to FormData for consistency
      const formData = new FormData();
      formData.append("requestId", id);
      Object.entries(data).forEach(([key, value]) => {
        if (value !== null && value !== undefined && value !== "") {
          formData.append(key, typeof value === "string" ? value : JSON.stringify(value));
        }
      });
      
      const updatedRequest = await updateCfsServiceRequest(formData);
      
      return NextResponse.json({
        success: true,
        data: updatedRequest
      }, { status: 200 });
    }
  } catch (error) {
    console.error("Error updating service request:", error);
    return NextResponse.json({
      success: false,
      error: error.message || "Failed to update service request"
    }, { status: error.message?.includes("Unauthorized") ? 403 : 500 });
  }
}

