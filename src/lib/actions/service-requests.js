// Service Request Actions
// Fetch, Create, Delete, Update service requests

import { getCurrentUser } from "../auth/get-Current-user";
import { hasRole } from "../auth/rbac";
import { pbServer } from "../pocketbase";
import {
  sendServiceRequestConfirmationEmail,
  sendMerchantServiceRequestNotificationEmail,
} from "../email/mailersend";

// Get service requests filtered by serviceType
export async function getCfsServiceRequests({
  page = 1,
  perPage = 20,
  filters = {},
  sort = "-created",
  serviceTypeId = null, // Service type ID (e.g., "eir-copy" service type ID)
} = {}) {
  const pb = pbServer();
  const user = await getCurrentUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  try {
    // Build filter conditions
    const conditions = [];

    // Customer only sees their own service requests
    if (hasRole(user, "Customer")) {
      conditions.push(`user="${user.id}"`);
    }

    // Filter by serviceType if provided
    if (serviceTypeId) {
      conditions.push(`serviceType="${serviceTypeId}"`);
    }

    // Add other filters
    if (filters.status) {
      conditions.push(`status="${filters.status}"`);
    }

    if (filters.order) {
      conditions.push(`order="${filters.order}"`);
    }

    const filter = conditions.length > 0 ? conditions.join(" && ") : "";

    const result = await pb.collection("cfs_service_requests").getList(page, perPage, {
      filter,
      sort,
      expand: "user,order,serviceType", // Expand relations
    });

    // Convert file names to full URLs for each item
    if (result.items && result.items.length > 0) {
      result.items = result.items.map((item) => {
        if (item.files) {
          const files = Array.isArray(item.files) ? item.files : [item.files];
          item.files = files.map((filename) => ({
            name: filename,
            url: pb.files.getURL(item, filename),
          }));
        }
        return item;
      });
    }

    return result;
  } catch (error) {
    console.error("Error fetching service requests:", error);
    throw error;
  }
}

// Get single service request by ID
export async function getCfsServiceRequestById(requestId) {
  const pb = pbServer();
  const user = await getCurrentUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  try {
    const request = await pb.collection("cfs_service_requests").getOne(requestId, {
      expand: "user,order,serviceType", // Expand relations
    });

    // Check if customer can access this request
    if (hasRole(user, "Customer")) {
      if (request.user !== user.id) {
        throw new Error("Unauthorized: You don't have access to this service request");
      }
    }

    // Convert file names to full URLs
    if (request.files) {
      const files = Array.isArray(request.files) ? request.files : [request.files];
      request.files = files.map((filename) => ({
        name: filename,
        url: pb.files.getURL(request, filename),
      }));
    }

    return request;
  } catch (error) {
    console.error("Error fetching service request:", error);
    throw error;
  }
}

// Update service request (for use with FormData in API route)
export async function updateCfsServiceRequest(formData) {
  const pb = pbServer();
  const user = await getCurrentUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  try {
    // Extract requestId from FormData
    const requestId = formData.get("requestId");
    if (!requestId) {
      throw new Error("Request ID is required");
    }

    // First, get the request to check permissions
    const request = await pb.collection("cfs_service_requests").getOne(requestId);

    // Check if customer can update this request
    if (hasRole(user, "Customer")) {
      if (request.user !== user.id) {
        throw new Error("Unauthorized: You don't have permission to update this service request");
      }
    }

    // Extract data from FormData
    const data = {};
    let fileToUpload = null;
    const filesToDelete = [];

    // Get all form fields
    for (const [key, value] of formData.entries()) {
      if (key === "requestId") continue; // Skip requestId field

      if (value instanceof File) {
        // For service requests, only one file is allowed
        if (key === "files") {
          fileToUpload = value;
        }
      } else {
        // Handle regular fields
        if (key === "filesToDelete") {
          // Track files to delete
          if (value) {
            filesToDelete.push(value);
          }
        } else if (value && value !== "") {
          // Store the first occurrence, FormData can have duplicate keys
          if (!data[key]) {
            data[key] = value;
          }
        }
      }
    }

    // Handle file upload/replacement/deletion
    // PocketBase file field updates replace the entire field
    // If a new file is uploaded, replace the old one
    // If filesToDelete is set and no new file, clear the field
    if (fileToUpload) {
      // New file uploaded - replace existing file
      data.files = fileToUpload;
    } else if (filesToDelete.length > 0) {
      // No new file but deletion requested - clear the file field
      data.files = null;
    }
    // If no new file and no deletion, the file remains unchanged (not included in data object)

    // Update the service request
    const updatedRequest = await pb.collection("cfs_service_requests").update(requestId, data);
    return updatedRequest;
  } catch (error) {
    console.error("Error updating service request:", error);
    throw error;
  }
}

// Get service request stats by serviceType
export async function getCfsServiceRequestStats(serviceTypeId) {
  const pb = pbServer();
  const user = await getCurrentUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  if (!serviceTypeId) {
    throw new Error("serviceTypeId is required");
  }

  try {
    // Base filter for serviceType
    const baseFilter = `serviceType="${serviceTypeId}"`;

    // Customer filter
    const customerFilter = hasRole(user, "Customer") ? ` && user="${user.id}"` : "";

    // Fetch all stats in parallel
    const [pending, accepted, inProgress, rejected] = await Promise.all([
      // Pending
      (async () => {
        try {
          const filter = `${baseFilter} && status="Pending"${customerFilter}`;
          const result = await pb.collection("cfs_service_requests").getList(1, 1, { filter });
          return result.totalItems || 0;
        } catch {
          return 0;
        }
      })(),
      // Accepted
      (async () => {
        try {
          const filter = `${baseFilter} && status="Accepted"${customerFilter}`;
          const result = await pb.collection("cfs_service_requests").getList(1, 1, { filter });
          return result.totalItems || 0;
        } catch {
          return 0;
        }
      })(),
      // In Progress
      (async () => {
        try {
          const filter = `${baseFilter} && status="In Progress"${customerFilter}`;
          const result = await pb.collection("cfs_service_requests").getList(1, 1, { filter });
          return result.totalItems || 0;
        } catch {
          return 0;
        }
      })(),
      // Rejected
      (async () => {
        try {
          const filter = `${baseFilter} && status="Rejected"${customerFilter}`;
          const result = await pb.collection("cfs_service_requests").getList(1, 1, { filter });
          return result.totalItems || 0;
        } catch {
          return 0;
        }
      })(),
    ]);

    return {
      pending,
      accepted,
      inProgress,
      rejected,
    };
  } catch (error) {
    console.error("Error fetching service request stats:", error);
    throw error;
  }
}

// Get service type ID by title (e.g., "eir-copy", "EIR Copy")
export async function getServiceTypeByTitle(serviceTitle) {
  const pb = pbServer();
  const user = await getCurrentUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  try {
    // Try to find by exact title match first
    try {
      const exactMatch = await pb.collection("sub_services").getFirstListItem(
        `title="${serviceTitle}"`
      );
      return exactMatch;
    } catch (exactError) {
      // If exact match fails, try case-insensitive search
      try {
        // Get all sub_services and filter client-side for case-insensitive match
        const allServices = await pb.collection("sub_services").getFullList({
          sort: "title",
        });

        const matched = allServices.find(
          (service) =>
            service.title?.toLowerCase() === serviceTitle.toLowerCase() ||
            service.id === serviceTitle
        );

        if (matched) {
          return matched;
        }
      } catch (listError) {
        console.error("Error listing sub_services:", listError);
      }
    }

    // If still not found, return null
    console.warn(`Service type "${serviceTitle}" not found in sub_services collection`);
    return null;
  } catch (error) {
    // If any error occurs, return null
    console.error("Error fetching service type:", error);
    return null;
  }
}

// Create service request (for use with FormData in API route)
export async function createCfsServiceRequest(formData) {
  const pb = pbServer();
  const user = await getCurrentUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  try {
    // Get service type ID from FormData first (serviceType field should contain the service name)
    // This must be extracted before processing other fields
    const serviceTypeName = formData.get("serviceType") || formData.get("serviceTypeName");
    if (!serviceTypeName) {
      throw new Error("Service type is required. Please specify the service type name.");
    }

    const serviceType = await getServiceTypeByTitle(serviceTypeName);
    if (!serviceType) {
      throw new Error(`${serviceTypeName} service type not found. Please contact administrator.`);
    }

    // Extract data from FormData
    const data = {};
    let fileToUpload = null;

    // Get all form fields (excluding serviceType which we handle separately)
    for (const [key, value] of formData.entries()) {
      // Skip serviceType fields as we handle them separately
      if (key === "serviceType" || key === "serviceTypeName") continue;
      
      if (value instanceof File) {
        // For service requests, only one file is allowed
        if (key === "files") {
          fileToUpload = value;
        }
      } else if (value && value !== "") {
        // Store the first occurrence, FormData can have duplicate keys
        if (!data[key]) {
          data[key] = value;
        }
      }
    }

    // Set required fields (use the service type ID we looked up)
    data.serviceType = serviceType.id || serviceType;
    data.user = user.id; // Set user to current user
    data.status = "Pending"; // Default status

    // Add file if uploaded
    if (fileToUpload) {
      data.files = fileToUpload;
    }

    // Create the service request
    const createdRequest = await pb.collection("cfs_service_requests").create(data);

    // Send emails asynchronously (don't wait for them to complete)
    // Email sending errors won't fail request creation
    (async () => {
      try {
        // Fetch customer details and send confirmation email
        if (createdRequest.user) {
          const customer = await pb.collection("users").getOne(createdRequest.user);
          if (customer && customer.email) {
            sendServiceRequestConfirmationEmail({
              customerEmail: customer.email,
              request: createdRequest,
            }).catch((emailError) => {
              console.error("Failed to send service request confirmation email:", emailError);
            });
          }
        }

        // Fetch order and associated merchant, then send notification email
        if (createdRequest.order) {
          try {
            // Fetch order with expanded relations
            const order = await pb.collection("cfs_orders").getOne(createdRequest.order, {
              expand: "cfs",
            });

            // Get service provider from order
            const serviceProviderId = order.cfs || order.expand?.cfs?.id;

            if (serviceProviderId) {
              // Fetch service provider with expanded author (merchant)
              const serviceProvider = await pb.collection("service_provider").getOne(
                typeof serviceProviderId === "string" ? serviceProviderId : serviceProviderId.id,
                { expand: "author" }
              );

              // Get merchant from service provider's author relation
              const merchant = serviceProvider.expand?.author || serviceProvider.author;

              // If merchant is just an ID, fetch the full user record
              let merchantUser = null;
              if (typeof merchant === "string") {
                merchantUser = await pb.collection("users").getOne(merchant);
              } else if (merchant && merchant.email) {
                merchantUser = merchant;
              }

              // Send merchant notification email
              if (merchantUser && merchantUser.email) {
                // Fetch customer data for merchant email
                const customer = createdRequest.user
                  ? await pb.collection("users").getOne(createdRequest.user)
                  : null;

                sendMerchantServiceRequestNotificationEmail({
                  merchantEmail: merchantUser.email,
                  merchantName: merchantUser.name || merchantUser.email,
                  customerName: customer
                    ? customer.name ||
                    customer.username ||
                    `${(customer.firstname || "").trim()} ${(customer.lastname || "").trim()}`.trim() ||
                    customer.email ||
                    "Customer"
                    : "Customer",
                  request: createdRequest,
                  order: order,
                  serviceProviderName: serviceProvider?.title || "Service Provider",
                }).catch((emailError) => {
                  console.error("Failed to send merchant service request notification email:", emailError);
                });
              }
            }
          } catch (merchantEmailError) {
            console.error("Error fetching order/service provider or merchant for email:", merchantEmailError);
          }
        }
      } catch (emailError) {
        // Log email error but don't fail the request creation
        console.error("Error sending emails:", emailError);
      }
    })();

    return createdRequest;
  } catch (error) {
    console.error("Error creating service request:", error);
    throw error;
  }
}
