import { getCurrentUser } from "@/lib/auth/get-Current-user";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const user = await getCurrentUser();
    return NextResponse.json({
      output: user,
      success: true
    }, { status: 200 })
  } catch (err) {
    console.error("Error Getting Current User!!", err);
    return NextResponse.json({
      error: err,
    }, { status: 400 });
  }
}
