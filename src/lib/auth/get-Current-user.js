'use server';

import { cookies } from "next/headers";
import { pbServer } from "@/lib/pocketbase";

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const pb = pbServer();

  try {
    // Get the cookie value
    const authCookie = cookieStore.get("pb_auth")?.value;

    if (!authCookie) {
      console.log("No auth cookie found");
      return null;
    }

    // Parse the stored auth data
    const authData = JSON.parse(authCookie);

    // Manually set the auth store
    pb.authStore.save(authData.token, authData.model);

    // Verify the token is still valid
    if (pb.authStore.isValid) {
      // Try to refresh the auth token (but don't update cookie here)
      // Cookie updates can only happen in Route Handlers or Server Actions
      try {
        await pb.collection("users").authRefresh();
      } catch (refreshErr) {
        console.log("Token refresh failed, but user is still valid");
        // If refresh fails, user might still be valid, just return the existing data
      }

      return pb.authStore.record || null;
    }

    return null;
  } catch (err) {
    console.error("Error Loading Current User:", err);
    return null;
  }
}


