import { getCurrentUser } from "@/lib/auth/get-Current-user";
import { getContainers, createContainer } from "@/lib/actions/containers";
import { NextResponse } from "next/server";

// GET - Get containers with pagination or search by containerNo or get all containers
export async function GET(req) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({
        error: "Unauthorized"
      }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const containerNo = searchParams.get("containerNo");
    const listAll = searchParams.get("listAll") === "true";
    const page = parseInt(searchParams.get("page") || "1", 10);
    const perPage = parseInt(searchParams.get("perPage") || "50", 10);
    const status = searchParams.get("status");

    // If listAll is true, return all containers (for dropdowns, etc.)
    if (listAll) {
      const result = await getContainers({
        page: 1,
        perPage: 500, // Large number to get all
        sort: "-created",
      });
      return NextResponse.json({
        success: true,
        data: result.items
      }, { status: 200 });
    }

    // If containerNo is provided, search for that specific container
    if (containerNo) {
      const result = await getContainers({
        page: 1,
        perPage: 1,
        filters: { containerNo },
        sort: "-created",
      });

      if (result.items && result.items.length > 0) {
        return NextResponse.json({
          success: true,
          data: result.items[0],
          exists: true
        }, { status: 200 });
      } else {
        return NextResponse.json({
          success: false,
          data: null,
          exists: false
        }, { status: 404 });
      }
    }

    // Default: return paginated containers
    const filters = {};
    if (status) filters.status = status;

    const result = await getContainers({
      page,
      perPage,
      filters,
      sort: "-created",
    });

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("Error in containers GET:", error);
    return NextResponse.json({
      success: false,
      error: error.message || "Failed to fetch containers"
    }, { status: 500 });
  }
}

// POST - Create new container
export async function POST(req) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({
        error: "Unauthorized"
      }, { status: 403 });
    }

    // Check if request has FormData or JSON
    const contentType = req.headers.get("content-type") || "";
    
    if (contentType.includes("multipart/form-data")) {
      // Handle FormData
      const formData = await req.formData();
      const newContainer = await createContainer(formData);
      
      return NextResponse.json({
        success: true,
        data: newContainer
      }, { status: 201 });
    } else {
      // Handle JSON
      const data = await req.json();
      
      // Convert to FormData for consistency
      const formData = new FormData();
      Object.entries(data).forEach(([key, value]) => {
        if (value !== null && value !== undefined && value !== "") {
          formData.append(key, typeof value === "string" ? value : JSON.stringify(value));
        }
      });
      
      const newContainer = await createContainer(formData);
      
      return NextResponse.json({
        success: true,
        data: newContainer
      }, { status: 201 });
    }
  } catch (error) {
    console.error("Error creating container:", error);
    
    // Handle duplicate container number error
    if (error.message?.includes("UNIQUE constraint") || error.message?.includes("already exists")) {
      return NextResponse.json({
        success: false,
        error: "Container number already exists"
      }, { status: 409 });
    }

    return NextResponse.json({
      success: false,
      error: error.message || "Failed to create container"
    }, { status: 500 });
  }
}

