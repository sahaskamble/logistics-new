import { getCfsOrders } from "@/lib/actions/orders";
import DashboardStats from "./components/Stats";
import DashboardCharts from "./components/Charts";
import {
  processOrderTrendsData,
  processServiceDistributionData,
  processAcceptedOrdersData,
} from "./utils/chartData";

export default async function DashboardPage() {
  // Calculate date range for last 30 days
  const today = new Date(new Date().getTime() + 5.5 * 60 * 60 * 1000);
  today.setHours(23, 59, 59, 999);
  const thirtyDaysAgo = new Date(today);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  thirtyDaysAgo.setHours(0, 0, 0, 0);

  // Format dates for PocketBase filter (ISO format)
  // const fromDate = thirtyDaysAgo.toISOString();
  // const toDate = today.toISOString();

  // Fetch all stats in parallel for better performance
  const [totalOrders, pendingOrders, acceptedOrders, rejectedOrders, allOrdersForCharts] = await Promise.all([
    getCfsOrders({ filters: {}, perPage: 1 }), // Total orders (no status filter, perPage=1 since we only need totalItems)
    getCfsOrders({ filters: { status: "Pending" }, perPage: 1 }),
    getCfsOrders({ filters: { status: "Accepted" }, perPage: 1 }),
    getCfsOrders({ filters: { status: "Rejected" }, perPage: 1 }),
    // Fetch orders for charts (last 30 days)
    getCfsOrders({
      perPage: 500,
      sort: "-created"
    }),
  ]);

  const stats = {
    total: totalOrders?.totalItems || 0,
    pending: pendingOrders?.totalItems || 0,
    accepted: acceptedOrders?.totalItems || 0,
    rejected: rejectedOrders?.totalItems || 0,
  };

  // Process order data for charts (already filtered to last 30 days)
  const recentOrders = allOrdersForCharts?.items || [];

  const orderTrendsData = processOrderTrendsData(recentOrders);
  const serviceDistributionData = processServiceDistributionData(recentOrders);
  const acceptedOrdersData = processAcceptedOrdersData(recentOrders);

  return (
    <div className="p-4">
      <DashboardStats stats={stats} />
      <DashboardCharts
        orderTrendsData={orderTrendsData}
        serviceDistributionData={serviceDistributionData}
        acceptedOrdersData={acceptedOrdersData}
      />
    </div>
  );
}

