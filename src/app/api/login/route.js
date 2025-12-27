import { pbServer } from "@/lib/pocketbase";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function POST(req) {
  const { usernameOremail, password } = await req.json();
  const pb = pbServer();

  try {
    const identity = usernameOremail;
    const auth = await pb.collection("users").authWithPassword(identity, password);

    // Get the cookie store
    const cookieStore = await cookies();

    // Extract token and model from authStore
    const cookieValue = pb.authStore.token;
    const cookieModel = pb.authStore.record;

    // Store the auth data as JSON string
    const authData = JSON.stringify({
      token: cookieValue,
      record: cookieModel
    });

    // Set cookie using Next.js cookies API (the correct way)
    cookieStore.set('pb_auth', authData, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7 // 7 days
    });

    const data = {
      "user": pb.authStore.record.id,
      "action": "Login",
      "module": "Authentication",
      "details": `User ${usernameOremail} logged in Successfully`
    }

    const logs = await pb.collection("audit_logs").create(data);

    return NextResponse.json({
      output: auth,
      success: true,
      log: logs
    }, { status: 200 });
  } catch (err) {
    // If something goes wrong, useful to debug
    console.error("Error during Login", err);

    const data = {
      "user": pb.authStore.record.id,
      "action": "Failed",
      "module": "Authentication",
      "details": `Failed login attempt for ${usernameOremail} ${err}`
    }

    const logs = await pb.collection("audit_logs").create(data);

    return NextResponse.json({
      error: "Invalid Credentials",
      log: logs
    }, { status: 400 });
  }
}
