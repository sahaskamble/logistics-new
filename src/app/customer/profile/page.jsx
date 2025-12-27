import { getCurrentUser } from "@/lib/auth/get-Current-user";
import { getCurrentUserProfile } from "@/lib/actions/profile";
import { redirect } from "next/navigation";
import ProfileContent from "./components/ProfileContent";

export default async function ProfilePage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  // Fetch user profile (may be null if not created yet)
  let profile = null;
  try {
    profile = await getCurrentUserProfile();
  } catch (error) {
    // Profile doesn't exist yet, that's okay
    if (error.status !== 404) {
      console.error("Error fetching profile:", error);
    }
  }

  return (
    <div className="container mx-auto px-4 sm:px-6 py-4 sm:py-6 space-y-4 sm:space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold">Profile</h1>
        <p className="text-sm sm:text-base text-muted-foreground">
          Manage your account settings and profile information
        </p>
      </div>

      <ProfileContent user={user} profile={profile} />
    </div>
  );
}

