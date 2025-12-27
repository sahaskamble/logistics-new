import { cache } from "react";
import { getCurrentUser } from "../auth/get-Current-user";
import { hasRole } from "../auth/rbac";
import { pbServer } from "../pocketbase";

// Cached function to get order stats
// Using React's cache() which deduplicates requests within a single render
// Stats are fetched once per request and reused across components
export const getCfsOrderStats = cache(async () => {
  const pb = pbServer();
  const user = await getCurrentUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  // Fetch all stats in parallel
  const [pendingOrders, acceptedOrders, inProgressOrders, rejectedOrders] = await Promise.all([
    // Pending
    (async () => {
      try {
        const filters = hasRole(user, "Customer") ? { customer: user.id, status: "Pending" } : { status: "Pending" };
        const filter = buildFilter(filters);
        const result = await pb.collection("cfs_orders").getList(1, 1, { filter });
        return result.totalItems || 0;
      } catch {
        return 0;
      }
    })(),
    // Accepted
    (async () => {
      try {
        const filters = hasRole(user, "Customer") ? { customer: user.id, status: "Accepted" } : { status: "Accepted" };
        const filter = buildFilter(filters);
        const result = await pb.collection("cfs_orders").getList(1, 1, { filter });
        return result.totalItems || 0;
      } catch {
        return 0;
      }
    })(),
    // In Progress
    (async () => {
      try {
        const filters = hasRole(user, "Customer") ? { customer: user.id, status: "In Progress" } : { status: "In Progress" };
        const filter = buildFilter(filters);
        const result = await pb.collection("cfs_orders").getList(1, 1, { filter });
        return result.totalItems || 0;
      } catch {
        return 0;
      }
    })(),
    // Rejected
    (async () => {
      try {
        const filters = hasRole(user, "Customer") ? { customer: user.id, status: "Rejected" } : { status: "Rejected" };
        const filter = buildFilter(filters);
        const result = await pb.collection("cfs_orders").getList(1, 1, { filter });
        return result.totalItems || 0;
      } catch {
        return 0;
      }
    })(),
  ]);

  return {
    pending: pendingOrders,
    accepted: acceptedOrders,
    inProgress: inProgressOrders,
    rejected: rejectedOrders,
  };
});

function buildFilter(filters = {}) {
  const conditions = [];

  if (filters.customer) {
    conditions.push(`customer="${filters.customer}"`);
  }

  if (filters.status) {
    conditions.push(`status="${filters.status}"`);
  }

  return conditions.length ? conditions.join(" && ") : "";
}

