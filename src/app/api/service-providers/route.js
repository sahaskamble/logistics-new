import { getServiceProviders } from "@/lib/actions/service-providers";
import { NextResponse } from "next/server";

// GET - Fetch all service providers
export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const verifiedOnly = searchParams.get("verifiedOnly") === "true";
    const serviceTitle = searchParams.get("serviceTitle") || null;
    
    const providers = await getServiceProviders({ verifiedOnly, serviceTitle });
    
    return NextResponse.json({
      success: true,
      data: providers
    }, { status: 200 });
  } catch (error) {
    console.error("Error fetching service providers:", error);
    return NextResponse.json({
      success: false,
      error: error.message || "Failed to fetch service providers"
    }, { status: error.message?.includes("Unauthorized") ? 403 : 500 });
  }
}

