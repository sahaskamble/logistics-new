'use server';

import { cookies } from "next/headers";
import { pbServer } from "@/lib/pocketbase";

/**
 * Server Action to refresh the authentication token
 * This can be called from Client Components or Route Handlers
 */
export async function refreshAuth() {
  const cookieStore = await cookies();
  const pb = pbServer();

  try {
    // Get the current cookie value
    const authCookie = cookieStore.get("pb_auth")?.value;

    if (!authCookie) {
      return { success: false, error: "No auth cookie found" };
    }

    // Parse the stored auth data
    const authData = JSON.parse(authCookie);

    // Load into PocketBase authStore
    pb.authStore.save(authData.token, authData.model);

    // Refresh the token
    await pb.collection("users").authRefresh();

    // Update the cookie with refreshed data
    const updatedAuthData = JSON.stringify({
      token: pb.authStore.token,
      model: pb.authStore.record
    });

    cookieStore.set('pb_auth', updatedAuthData, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7 // 7 days
    });

    return { success: true, user: pb.authStore.record };
  } catch (err) {
    console.error("Error refreshing auth:", err);

    // Clear invalid cookie
    cookieStore.set("pb_auth", "", { maxAge: 0, path: '/' });

    return { success: false, error: err.message };
  }
}

