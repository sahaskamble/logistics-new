// Container Logic in actions
// Fetch, Create, Delete, Update

import { getCurrentUser } from "../auth/get-Current-user";
import { hasRole } from "../auth/rbac";
import { pbServer } from "../pocketbase";

// Build filter string from filters object
function buildFilter(filters) {
  const conditions = [];
  
  if (filters.containerNo) {
    conditions.push(`containerNo~"${filters.containerNo}"`);
  }
  
  if (filters.status) {
    conditions.push(`status="${filters.status}"`);
  }
  
  if (filters.cargoType) {
    conditions.push(`cargoType~"${filters.cargoType}"`);
  }
  
  if (filters.ownedBy) {
    conditions.push(`ownedBy="${filters.ownedBy}"`);
  }
  
  return conditions.length > 0 ? conditions.join(" && ") : "";
}

// Get containers with pagination and filters
export async function getContainers({
  page = 1,
  perPage = 50,
  filters = {},
  sort = "-created",
} = {}) {
  const pb = pbServer();
  const user = await getCurrentUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  // Customer only sees their own containers
  if (hasRole(user, "Customer")) {
    filters.ownedBy = user.id;
    const filter = buildFilter(filters);
    const result = await pb.collection("containers").getList(page, perPage, {
      filter,
      sort,
      expand: "ownedBy",
    });
    return result;
  }

  // Root & GOLMod see all containers
  if (hasRole(user, ["Root", "GOLMod"])) {
    const filter = buildFilter(filters);
    const result = await pb.collection("containers").getList(page, perPage, {
      filter,
      sort,
      expand: "ownedBy",
    });
    return result;
  }

  throw new Error("Unauthorized");
}

// Get single container by ID
export async function getContainerById(containerId) {
  const pb = pbServer();
  const user = await getCurrentUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  try {
    const container = await pb.collection("containers").getOne(containerId, {
      expand: "ownedBy",
    });

    // Check if customer can access this container
    if (hasRole(user, "Customer")) {
      if (container.ownedBy !== user.id) {
        throw new Error("Unauthorized: You don't have access to this container");
      }
    }

    return container;
  } catch (error) {
    console.error("Error fetching container:", error);
    throw error;
  }
}

// Delete container
export async function deleteContainer(containerId) {
  const pb = pbServer();
  const user = await getCurrentUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  try {
    // First, get the container to check permissions
    const container = await pb.collection("containers").getOne(containerId);

    // Check if customer can delete this container
    if (hasRole(user, "Customer")) {
      if (container.ownedBy !== user.id) {
        throw new Error("Unauthorized: You don't have permission to delete this container");
      }
    }

    // Delete the container
    await pb.collection("containers").delete(containerId);
    return { success: true };
  } catch (error) {
    console.error("Error deleting container:", error);
    throw error;
  }
}

// Create container (for use with FormData in API route)
export async function createContainer(formData) {
  const pb = pbServer();
  const user = await getCurrentUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  try {
    // Extract data from FormData
    const data = {};

    // Get all form fields
    for (const [key, value] of formData.entries()) {
      if (value && value !== "") {
        data[key] = value;
      }
    }

    // Always set ownedBy to current user
    data.ownedBy = user.id;

    // Create the container
    const createdContainer = await pb.collection("containers").create(data);
    return createdContainer;
  } catch (error) {
    console.error("Error creating container:", error);
    throw error;
  }
}

// Update container (for use with FormData in API route)
export async function updateContainer(formData) {
  const pb = pbServer();
  const user = await getCurrentUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  try {
    // Extract containerId from FormData
    const containerId = formData.get("containerId");
    if (!containerId) {
      throw new Error("Container ID is required");
    }

    // First, get the container to check permissions
    const container = await pb.collection("containers").getOne(containerId);

    // Check if customer can update this container
    if (hasRole(user, "Customer")) {
      if (container.ownedBy !== user.id) {
        throw new Error("Unauthorized: You don't have permission to update this container");
      }
    }

    // Extract data from FormData
    const data = {};

    // Get all form fields
    for (const [key, value] of formData.entries()) {
      if (key === "containerId") continue; // Skip containerId field
      
      if (value && value !== "" && value !== "null" && value !== "undefined") {
        data[key] = value;
      }
    }

    // Update the container
    const updatedContainer = await pb.collection("containers").update(containerId, data);
    return updatedContainer;
  } catch (error) {
    console.error("Error updating container:", error);
    throw error;
  }
}

