// ALL Order Logic in action
// Fetch
// Create
// Delete
// Update

import { getCurrentUser } from "../auth/get-Current-user";
import { hasRole } from "../auth/rbac";
import { pbServer } from "../pocketbase";
import { sendOrderConfirmationEmail, sendMerchantOrderNotificationEmail } from "../email/mailersend";

// Default Paginated change if needed
export async function getCfsOrders({
  page = 1,
  perPage = 20,
  filters = {},
  sort = "-created",
} = {}) {
  const pb = pbServer();
  const user = await getCurrentUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  // Customer only own orders
  if (hasRole(user, "Customer")) {
    filters.customer = user?.id; // force ownership
    const filter = buildFilter(filters);
    const result = await pb.collection("cfs_orders").getList(page, perPage, {
      filter,
      sort,
      expand: "createdBy", // Expand the createdBy relation to get user details
    });
    return result;
  }

  // Root & GolMod all orders
  if (hasRole(user, ["Root", "GOLMod"])) {
    const result = await pb.collection("cfs_orders").getList(page, perPage, {
      sort: "-created",
      expand: "createdBy", // Expand the createdBy relation to get user details
    });
    return result;
  }
}

// Get single order by ID
export async function getCfsOrderById(orderId) {
  const pb = pbServer();
  const user = await getCurrentUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  try {
    const order = await pb.collection("cfs_orders").getOne(orderId, {
      expand: "createdBy,containers", // Expand createdBy and containers relations
    });

    // Check if customer can access this order
    if (hasRole(user, "Customer")) {
      if (order.customer !== user.id) {
        throw new Error("Unauthorized: You don't have access to this order");
      }
    }

    // Convert file names to full URLs
    if (order.files) {
      const files = Array.isArray(order.files) ? order.files : [order.files];
      order.files = files.map((filename) => ({
        name: filename,
        url: pb.files.getURL(order, filename),
      }));
    }

    // Convert confirmShippingLine file name to full URL
    if (order.confirmShippingLine) {
      const file = Array.isArray(order.confirmShippingLine) 
        ? order.confirmShippingLine[0] 
        : order.confirmShippingLine;
      order.confirmShippingLine = {
        name: file,
        url: pb.files.getURL(order, file),
      };
    }

    return order;
  } catch (error) {
    console.error("Error fetching order:", error);
    throw error;
  }
}

// Delete order
export async function deleteCfsOrder(orderId) {
  const pb = pbServer();
  const user = await getCurrentUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  try {
    // First, get the order to check permissions
    const order = await pb.collection("cfs_orders").getOne(orderId);

    // Check if customer can delete this order
    if (hasRole(user, "Customer")) {
      if (order.customer !== user.id) {
        throw new Error("Unauthorized: You don't have permission to delete this order");
      }
    }

    // Get containers before deleting order, so we can update their status
    const orderContainers = order.containers || [];

    // Delete the order
    await pb.collection("cfs_orders").delete(orderId);

    // Update container statuses back to "Free" when order is deleted
    // But first check if containers are still in any other order
    for (const containerId of orderContainers) {
      try {
        // Check if container is still in any other order
        const ordersWithContainer = await pb.collection("cfs_orders").getList(1, 1, {
          filter: `containers.id ?~ "${containerId}"`,
        });

        // If container is not in any other order, set status to "Free"
        if (ordersWithContainer.totalItems === 0) {
          await pb.collection("containers").update(containerId, {
            status: "Free",
          });
        }
      } catch (containerError) {
        // Log error but don't fail order deletion if container update fails
        console.error(`Error updating container ${containerId} status after order deletion:`, containerError);
      }
    }

    return { success: true };
  } catch (error) {
    console.error("Error deleting order:", error);
    throw error;
  }
}

// Create order (for use with FormData in API route)
export async function createCfsOrder(formData) {
  const pb = pbServer();
  const user = await getCurrentUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  try {
    // Extract data from FormData
    // PocketBase SDK create() accepts an object where files are File objects
    const data = {};
    const fileArrays = {};

    // Get all form fields
    const containerIds = []; // Collect container IDs separately
    
    for (const [key, value] of formData.entries()) {
      if (value instanceof File) {
        // Collect files in arrays (PocketBase expects arrays for multiple files)
        if (!fileArrays[key]) {
          fileArrays[key] = [];
        }
        fileArrays[key].push(value);
      } else {
        // Handle regular fields
        if (key === "containers") {
          // Containers is a relation - FormData sends multiple entries with same key
          // Collect all container IDs
          if (value && value.trim()) {
            containerIds.push(value.trim());
          }
        } else if (["fromDate", "toDate", "eta"].includes(key) && value) {
          // Date fields are already in ISO format from form
          data[key] = value;
        } else if (value && value !== "") {
          // Store the first occurrence, FormData can have duplicate keys
          if (!data[key]) {
            data[key] = value;
          }
        }
      }
    }

    // Add containers array if we have any
    if (containerIds.length > 0) {
      data.containers = containerIds;
    }

    // Merge files into data object
    Object.entries(fileArrays).forEach(([key, files]) => {
      // If multiple files, use array; if single file, use the file directly
      data[key] = files.length === 1 ? files[0] : files;
    });

    // For customers, always set customer to themselves
    if (hasRole(user, "Customer")) {
      data.customer = user.id;
    }

    // Always set createdBy to current user
    data.createdBy = user.id;

    // Always set status to "Pending" for new orders (merchants will change it when accepting)
    data.status = "Pending";

    // Check for unique constraint (igmNo, blNo, itemNo combination)
    if (data.igmNo && data.blNo && data.itemNo) {
      const existing = await pb.collection("cfs_orders").getList(1, 1, {
        filter: `igmNo="${data.igmNo}" && blNo="${data.blNo}" && itemNo="${data.itemNo}"`,
      });

      if (existing.totalItems > 0) {
        throw new Error(
          "An order with this IGM No, BL No, and Item No combination already exists"
        );
      }
    }

    // Create using PocketBase (files are passed as File objects in the data)
    const createdOrder = await pb.collection("cfs_orders").create(data);

    // Update container status to "Busy" when added to an order
    if (containerIds.length > 0) {
      for (const containerId of containerIds) {
        try {
          await pb.collection("containers").update(containerId, {
            status: "Busy",
          });
        } catch (containerError) {
          // Log error but don't fail order creation if container update fails
          console.error(`Error updating container ${containerId} status to Busy:`, containerError);
        }
      }
    }
    
    // Send emails asynchronously (don't wait for them to complete)
    // Email sending errors won't fail order creation
    (async () => {
      try {
        // Fetch customer details and send confirmation email
        if (createdOrder.customer) {
          const customer = await pb.collection("users").getOne(createdOrder.customer);
          if (customer && customer.email) {
            sendOrderConfirmationEmail({
              customerEmail: customer.email,
              order: createdOrder,
            }).catch((emailError) => {
              console.error("Failed to send order confirmation email:", emailError);
            });
          }
        }

        // Fetch service provider and merchant details, then send notification email
        if (createdOrder.cfs) {
          try {
            // Fetch service provider with expanded author (merchant)
            const serviceProvider = await pb.collection("service_provider").getOne(createdOrder.cfs, {
              expand: "author",
            });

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
              const customer = createdOrder.customer
                ? await pb.collection("users").getOne(createdOrder.customer)
                : null;

              sendMerchantOrderNotificationEmail({
                merchantEmail: merchantUser.email,
                order: createdOrder,
                customer: customer,
                serviceProvider: serviceProvider,
              }).catch((emailError) => {
                console.error("Failed to send merchant order notification email:", emailError);
              });
            }
          } catch (merchantEmailError) {
            console.error("Error fetching service provider or merchant for email:", merchantEmailError);
          }
        }
      } catch (emailError) {
        // Log email error but don't fail the order creation
        console.error("Error sending emails:", emailError);
      }
    })();
    
    return createdOrder;
  } catch (error) {
    console.error("Error creating order:", error);
    throw error;
  }
}

// Update order (for use with FormData in API route)
export async function updateCfsOrder(formData) {
  const pb = pbServer();
  const user = await getCurrentUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  try {
    // Extract orderId from FormData
    const orderId = formData.get("orderId");
    if (!orderId) {
      throw new Error("Order ID is required");
    }

    // First, get the order to check permissions
    const order = await pb.collection("cfs_orders").getOne(orderId);

    // Check if customer can update this order
    if (hasRole(user, "Customer")) {
      if (order.customer !== user.id) {
        throw new Error("Unauthorized: You don't have permission to update this order");
      }
    }

    // Extract data from FormData
    const data = {};
    const fileArrays = {};
    const containerIds = [];

    // Get all form fields
    for (const [key, value] of formData.entries()) {
      if (key === "orderId") continue; // Skip orderId field
      
      if (value instanceof File) {
        // Collect files in arrays (PocketBase expects arrays for multiple files)
        if (!fileArrays[key]) {
          fileArrays[key] = [];
        }
        fileArrays[key].push(value);
      } else {
        // Handle regular fields
        if (key === "containers") {
          // Containers is a relation - FormData sends multiple entries with same key
          if (value && value.trim()) {
            containerIds.push(value.trim());
          }
        } else if (key === "filesToDelete") {
          // Handle file deletion separately - PocketBase file deletion requires special handling
          // For now, we'll just track it but handle deletion would require sending the full file list
        } else if (["fromDate", "toDate", "eta"].includes(key) && value) {
          // Date fields are already in ISO format from form
          data[key] = value;
        } else if (value && value !== "") {
          // Store the first occurrence, FormData can have duplicate keys
          if (!data[key]) {
            data[key] = value;
          }
        }
      }
    }

    // Get existing containers to compare and update status
    const existingContainerIds = order.containers || [];
    const containersToAdd = containerIds.filter((id) => !existingContainerIds.includes(id));
    const containersToRemove = existingContainerIds.filter((id) => !containerIds.includes(id));

    // Add containers array if we have any
    if (containerIds.length > 0) {
      data.containers = containerIds;
    }

    // Handle file deletions - PocketBase requires sending the complete file list
    // Get files to delete from FormData
    const filesToDelete = [];
    for (const [key, value] of formData.entries()) {
      if (key === "filesToDelete" && value) {
        filesToDelete.push(value);
      }
    }

    // Handle files field: if there are deletions or new files, we need to manage the complete file list
    if (filesToDelete.length > 0 || fileArrays["files"]) {
      // Get current order to access existing files
      const currentOrder = await pb.collection("cfs_orders").getOne(orderId);
      let existingFiles = [];
      
      // Get current files from order (these are file URLs/names)
      if (currentOrder.files) {
        existingFiles = Array.isArray(currentOrder.files) ? currentOrder.files : [currentOrder.files];
      }
      
      // Filter out files marked for deletion
      const filesToKeep = existingFiles.filter((file) => {
        const fileIdentifier = typeof file === "string" ? file : file.url || file.name || file;
        return !filesToDelete.includes(fileIdentifier);
      });
      
      // Get new files to add
      const newFiles = fileArrays["files"] || [];
      
      // Note: PocketBase file field updates replace the entire field
      // To keep existing files and add new ones, we'd need to send file URLs + File objects
      // For simplicity, if there are new files, we'll send only the new files (replacing old ones)
      // If there are deletions but no new files, we set to empty array
      if (newFiles.length > 0) {
        // Send new files (they will replace existing ones)
        data.files = newFiles.length === 1 ? newFiles[0] : newFiles;
      } else if (filesToDelete.length > 0) {
        // If files are deleted but no new files, send empty array to clear all
        // OR send filesToKeep URLs - but PocketBase might not accept URLs in update
        // For now, set to empty array if all files are deleted
        if (filesToKeep.length === 0) {
          data.files = [];
        }
        // If some files are kept, we can't easily preserve them without re-uploading
        // This is a limitation of PocketBase file field updates
      }
    } else {
      // No file changes, handle other file fields normally
      Object.entries(fileArrays).forEach(([key, files]) => {
        data[key] = files.length === 1 ? files[0] : files;
      });
    }
    
    // Handle other file fields (like confirmShippingLine) - these replace the old file
    Object.entries(fileArrays).forEach(([key, files]) => {
      if (key !== "files") {
        data[key] = files.length === 1 ? files[0] : files;
      }
    });

    // Update the order
    const updatedOrder = await pb.collection("cfs_orders").update(orderId, data);

    // Update container statuses:
    // - New containers added to order -> set status to "Busy"
    // - Containers removed from order -> set status back to "Free" (if not in another order)
    for (const containerId of containersToAdd) {
      try {
        await pb.collection("containers").update(containerId, {
          status: "Busy",
        });
      } catch (containerError) {
        // Log error but don't fail order update if container update fails
        console.error(`Error updating container ${containerId} status to Busy:`, containerError);
      }
    }

    // For containers removed from order, check if they're still in any active order
    // If not, set status back to "Free"
    for (const containerId of containersToRemove) {
      try {
        // Check if container is still in any other order
        const ordersWithContainer = await pb.collection("cfs_orders").getList(1, 1, {
          filter: `containers ~ "${containerId}" && id != "${orderId}"`,
        });

        // If container is not in any other order, set status to "Free"
        if (ordersWithContainer.totalItems === 0) {
          await pb.collection("containers").update(containerId, {
            status: "Free",
          });
        }
      } catch (containerError) {
        // Log error but don't fail order update if container update fails
        console.error(`Error updating container ${containerId} status:`, containerError);
      }
    }

    return updatedOrder;
  } catch (error) {
    console.error("Error updating order:", error);
    throw error;
  }
}

function buildFilter(filters = {}) {
  const conditions = [];

  if (filters.customer) {
    conditions.push(`customer="${filters.customer}"`);
  }

  if (filters.status) {
    conditions.push(`status="${filters.status}"`);
  }

  if (filters.fromDate && filters.toDate) {
    conditions.push(
      `created >= "${filters.fromDate}" && created <= "${filters.toDate}"`
    );
  }

  if (filters.search) {
    conditions.push(
      `(reference~"${filters.search}" || container_no~"${filters.search}")`
    );
  }

  return conditions.length ? conditions.join(" && ") : "";
}

