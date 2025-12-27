'use server';

import { getCurrentUser } from "../auth/get-Current-user";
import { pbServer } from "../pocketbase";

/**
 * Get user profile by user ID
 */
export async function getUserProfile(userId) {
  const pb = pbServer();
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    throw new Error("Unauthorized");
  }

  // Users can only view their own profile
  if (currentUser.id !== userId && !currentUser.role?.includes("Root") && !currentUser.role?.includes("GOLMod")) {
    throw new Error("Unauthorized: You can only view your own profile");
  }

  try {
    // Try to find existing profile by user relation
    const profile = await pb.collection("user_profile").getFirstListItem(`user="${userId}"`, {
      expand: "user",
    });

    return profile;
  } catch (error) {
    // If profile doesn't exist, return null
    if (error.status === 404) {
      return null;
    }
    throw error;
  }
}

/**
 * Get current user's profile
 */
export async function getCurrentUserProfile() {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    throw new Error("Unauthorized");
  }

  return getUserProfile(currentUser.id);
}

/**
 * Create or update user profile
 */
export async function updateUserProfile(formData) {
  const pb = pbServer();
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    throw new Error("Unauthorized");
  }

  try {
    // Extract data from FormData
    const data = {};
    const fileArrays = {};

    // Get all form fields
    for (const [key, value] of formData.entries()) {
      if (value instanceof File) {
        // Collect files in arrays (PocketBase expects arrays for multiple files)
        if (!fileArrays[key]) {
          fileArrays[key] = [];
        }
        fileArrays[key].push(value);
      } else if (value && value !== "") {
        data[key] = value;
      }
    }

    // Add files to data
    Object.entries(fileArrays).forEach(([key, files]) => {
      if (files.length > 0) {
        data[key] = files;
      }
    });

    // Ensure user is set to current user
    data.user = currentUser.id;

    // Check if profile exists
    let profile;
    try {
      profile = await pb.collection("user_profile").getFirstListItem(`user="${currentUser.id}"`);
    } catch (error) {
      // Profile doesn't exist, create new one
      if (error.status === 404) {
        profile = await pb.collection("user_profile").create(data);
        return profile;
      }
      throw error;
    }

    // Profile exists, update it
    const updatedProfile = await pb.collection("user_profile").update(profile.id, data);
    return updatedProfile;
  } catch (error) {
    console.error("Error updating user profile:", error);
    throw error;
  }
}

/**
 * Update user (auth collection) data
 */
export async function updateUser(formData) {
  const pb = pbServer();
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    throw new Error("Unauthorized");
  }

  try {
    // Extract data from FormData
    const data = {};
    const fileArrays = {};

    // Get all form fields
    for (const [key, value] of formData.entries()) {
      if (value instanceof File) {
        // Collect files in arrays
        if (!fileArrays[key]) {
          fileArrays[key] = [];
        }
        fileArrays[key].push(value);
      } else if (value && value !== "") {
        data[key] = value;
      }
    }

    // Add files to data (for avatar)
    Object.entries(fileArrays).forEach(([key, files]) => {
      if (files.length > 0) {
        // For avatar, take first file
        data[key] = files[0];
      }
    });

    // Update user
    const updatedUser = await pb.collection("users").update(currentUser.id, data);
    return updatedUser;
  } catch (error) {
    console.error("Error updating user:", error);
    throw error;
  }
}

