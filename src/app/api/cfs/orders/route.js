import { createCfsOrder, getCfsOrders } from "@/lib/actions/orders";
import { NextResponse } from "next/server";

// GET - Fetch orders
export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get("page") || "1", 10);
    const perPage = parseInt(searchParams.get("perPage") || "20", 10);
    const status = searchParams.get("status") || "";
    const sort = searchParams.get("sort") || "-created";

    const filters = {};
    if (status) {
      filters.status = status;
    }

    const orders = await getCfsOrders({
      page,
      perPage,
      filters,
      sort,
    });

    return NextResponse.json({
      success: true,
      data: orders
    }, { status: 200 });
  } catch (error) {
    console.error("Error fetching orders:", error);
    return NextResponse.json({
      success: false,
      error: error.message || "Failed to fetch orders"
    }, { status: error.message?.includes("Unauthorized") ? 403 : 500 });
  }
}

// POST - Create new order
export async function POST(req) {
  try {
    const formData = await req.formData();
    
    const createdOrder = await createCfsOrder(formData);
    
    return NextResponse.json({
      success: true,
      data: createdOrder
    }, { status: 201 });
  } catch (error) {
    console.error("Error creating order:", error);
    return NextResponse.json({
      success: false,
      error: error.message || "Failed to create order"
    }, { status: error.message?.includes("Unauthorized") ? 403 : error.message?.includes("already exists") ? 409 : 500 });
  }
}

