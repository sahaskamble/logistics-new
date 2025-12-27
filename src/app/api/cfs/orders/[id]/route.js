import { getCfsOrderById, updateCfsOrder, deleteCfsOrder } from "@/lib/actions/orders";
import { NextResponse } from "next/server";

// GET single order
export async function GET(req, { params }) {
  try {
    const { id } = await params;
    
    const order = await getCfsOrderById(id);
    
    return NextResponse.json(order, { status: 200 });
  } catch (error) {
    console.error("Error fetching order:", error);
    return NextResponse.json({
      error: error.message || "Failed to fetch order"
    }, { status: error.message?.includes("Unauthorized") ? 403 : 404 });
  }
}

// PATCH/UPDATE order
export async function PATCH(req, { params }) {
  try {
    const { id } = await params;
    
    // Check if request has FormData (for file uploads) or JSON
    const contentType = req.headers.get("content-type") || "";
    
    if (contentType.includes("multipart/form-data")) {
      // Handle FormData (with files)
      const formData = await req.formData();
      formData.append("orderId", id); // Add orderId to FormData
      
      const updatedOrder = await updateCfsOrder(formData);
      
      return NextResponse.json({
        success: true,
        data: updatedOrder
      }, { status: 200 });
    } else {
      // Handle JSON (without files)
      const data = await req.json();
      data.orderId = id; // Add orderId to data
      
      // Convert to FormData for consistency
      const formData = new FormData();
      formData.append("orderId", id);
      Object.entries(data).forEach(([key, value]) => {
        if (value !== null && value !== undefined && value !== "") {
          formData.append(key, typeof value === "string" ? value : JSON.stringify(value));
        }
      });
      
      const updatedOrder = await updateCfsOrder(formData);
      
      return NextResponse.json({
        success: true,
        data: updatedOrder
      }, { status: 200 });
    }
  } catch (error) {
    console.error("Error updating order:", error);
    return NextResponse.json({
      success: false,
      error: error.message || "Failed to update order"
    }, { status: error.message?.includes("Unauthorized") ? 403 : 500 });
  }
}

// DELETE order
export async function DELETE(req, { params }) {
  try {
    const { id } = await params;
    
    const result = await deleteCfsOrder(id);
    
    if (result.success) {
      return NextResponse.json({
        success: true,
        message: "Order deleted successfully"
      }, { status: 200 });
    } else {
      return NextResponse.json({
        success: false,
        error: "Failed to delete order"
      }, { status: 400 });
    }
  } catch (error) {
    console.error("Error deleting order:", error);
    return NextResponse.json({
      success: false,
      error: error.message || "Failed to delete order"
    }, { status: error.message?.includes("Unauthorized") ? 403 : 500 });
  }
}
