import { createCfsServiceRequest } from "@/lib/actions/service-requests";
import { NextResponse } from "next/server";

export async function POST(req) {
  try {
    // The request body is already FormData, so we can directly pass it
    const formData = await req.formData();

    const newRequest = await createCfsServiceRequest(formData);

    return NextResponse.json({
      success: true,
      data: newRequest,
      message: "Service request created successfully"
    }, { status: 201 });
  } catch (error) {
    console.error("Error creating service request:", error);
    let statusCode = 500;
    let errorMessage = "Failed to create service request";

    if (error.message?.includes("Unauthorized")) {
      statusCode = 403;
      errorMessage = "Unauthorized: You don't have permission to create a service request.";
    } else if (error.message) {
      errorMessage = error.message;
    }

    return NextResponse.json({
      success: false,
      error: errorMessage
    }, { status: statusCode });
  }
}

