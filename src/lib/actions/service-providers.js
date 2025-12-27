import { getCurrentUser } from "../auth/get-Current-user";
import { pbServer } from "../pocketbase";

// Helper function to get service ID by title (case-insensitive)
async function getServiceByTitle(serviceTitle) {
  const pb = pbServer();
  try {
    // Try exact match first
    try {
      const exactMatch = await pb.collection("services").getFirstListItem(
        `title = "${serviceTitle}"`
      );
      return exactMatch.id;
    } catch (exactError) {
      // If exact match fails, try case-insensitive search
      try {
        // Get all services and filter client-side for case-insensitive match
        const allServices = await pb.collection("services").getFullList({
          sort: "title",
        });

        const matched = allServices.find(
          (service) =>
            service.title?.toLowerCase() === serviceTitle.toLowerCase() ||
            service.id === serviceTitle
        );

        if (matched) {
          return matched.id;
        }
      } catch (listError) {
        console.error("Error listing services:", listError);
      }
    }

    // If still not found, return null
    console.warn(`Service "${serviceTitle}" not found in services collection`);
    return null;
  } catch (error) {
    console.error(`Error fetching service by title "${serviceTitle}":`, error);
    return null;
  }
}

// Get all service providers (optionally filtered by verified status and service)
export async function getServiceProviders(options = {}) {
  const pb = pbServer();
  const user = await getCurrentUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  try {
    const { verifiedOnly = false, serviceTitle = null } = options;
    
    // Build filter conditions
    const conditions = [];
    
    if (verifiedOnly) {
      conditions.push('verified = true');
    }

    // Filter by service if provided
    if (serviceTitle) {
      const serviceId = await getServiceByTitle(serviceTitle);
      if (serviceId) {
        // Filter where service relation includes this service ID
        conditions.push(`service ~ "${serviceId}"`);
      } else {
        // If service not found, return empty array
        return [];
      }
    }

    const filter = conditions.length > 0 ? conditions.join(" && ") : undefined;

    const result = await pb.collection("service_provider").getList(1, 500, {
      filter: filter,
      sort: "title",
      expand: "service", // Expand service relation to get full service details
    });

    return result.items || [];
  } catch (error) {
    console.error("Error fetching service providers:", error);
    throw error;
  }
}

