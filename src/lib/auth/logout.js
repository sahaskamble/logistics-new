'use server';

import { cookies } from "next/headers";
import { pbServer } from "@/lib/pocketbase";
import { getCurrentUser } from "./get-Current-user";

/**
 * Server Action to logout the user
 */
export async function logout() {
  const cookieStore = await cookies();
  const pb = pbServer();

  try {

    // Get the current cookie value
    const authCookie = cookieStore.get("pb_auth");

    if (authCookie) {
      pb.authStore.loadFromCookie(authCookie.value, "pb_auth");
    }

    const user = await getCurrentUser();
    console.log("User", user);

    if (user) {
      const data = {
        "user": user?.id,
        "action": "Logout",
        "module": "Authentication",
        "details": `User ${user?.email} logged out Successfully`
      }
      await pb.collection("audit_logs").create(data);
    }

    // Clear the auth store
    pb.authStore.clear();

    // Delete the cookie
    cookieStore.delete('pb_auth');

    return { success: true };
  } catch (err) {
    console.error("Error during logout:", err);

    // Still clear the cookie even if there's an error
    cookieStore.delete('pb_auth');

    return { success: false, error: err.message };
  }
}

