import { getContainerById, updateContainer, deleteContainer } from "@/lib/actions/containers";
import { NextResponse } from "next/server";

// GET single container
export async function GET(req, { params }) {
  try {
    const { id } = await params;
    
    const container = await getContainerById(id);
    
    return NextResponse.json(container, { status: 200 });
  } catch (error) {
    console.error("Error fetching container:", error);
    return NextResponse.json({
      error: error.message || "Failed to fetch container"
    }, { status: error.message?.includes("Unauthorized") ? 403 : 404 });
  }
}

// PATCH/UPDATE container
export async function PATCH(req, { params }) {
  try {
    const { id } = await params;
    
    // Check if request has FormData (for file uploads) or JSON
    const contentType = req.headers.get("content-type") || "";
    
    if (contentType.includes("multipart/form-data")) {
      // Handle FormData (with files)
      const formData = await req.formData();
      formData.append("containerId", id); // Add containerId to FormData
      
      const updatedContainer = await updateContainer(formData);
      
      return NextResponse.json({
        success: true,
        data: updatedContainer
      }, { status: 200 });
    } else {
      // Handle JSON (without files)
      const data = await req.json();
      data.containerId = id; // Add containerId to data
      
      // Convert to FormData for consistency
      const formData = new FormData();
      formData.append("containerId", id);
      Object.entries(data).forEach(([key, value]) => {
        if (value !== null && value !== undefined && value !== "") {
          formData.append(key, typeof value === "string" ? value : JSON.stringify(value));
        }
      });
      
      const updatedContainer = await updateContainer(formData);
      
      return NextResponse.json({
        success: true,
        data: updatedContainer
      }, { status: 200 });
    }
  } catch (error) {
    console.error("Error updating container:", error);
    return NextResponse.json({
      success: false,
      error: error.message || "Failed to update container"
    }, { status: error.message?.includes("Unauthorized") ? 403 : 500 });
  }
}

// DELETE container
export async function DELETE(req, { params }) {
  try {
    const { id } = await params;
    
    const result = await deleteContainer(id);
    
    if (result.success) {
      return NextResponse.json({
        success: true,
        message: "Container deleted successfully"
      }, { status: 200 });
    } else {
      return NextResponse.json({
        success: false,
        error: "Failed to delete container"
      }, { status: 400 });
    }
  } catch (error) {
    console.error("Error deleting container:", error);
    return NextResponse.json({
      success: false,
      error: error.message || "Failed to delete container"
    }, { status: error.message?.includes("Unauthorized") ? 403 : 500 });
  }
}

