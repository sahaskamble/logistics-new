import { getCfsOrders } from "@/lib/actions/orders";
import { getCfsOrderStats } from "@/lib/actions/orders-stats";
import { DataTable } from "./components/data-table";
import StatsCards from "./components/StatsCards";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Suspense } from "react";
import Link from "next/link";
import { PlusCircle } from "lucide-react";

// Stats component that can be suspended separately
async function StatsCardsWrapper({ currentStatus }) {
  const stats = await getCfsOrderStats();
  return <StatsCards stats={stats} currentStatus={currentStatus} />;
}

export default async function OrderPage({ searchParams }) {
  // Get pagination params from URL (Next.js 15 requires awaiting searchParams)
  const resolvedSearchParams = await searchParams;
  const page = parseInt(resolvedSearchParams?.page || "1", 10);
  const perPage = parseInt(resolvedSearchParams?.perPage || "50", 10);
  const statusFilter = resolvedSearchParams?.status || "";

  // Fetch orders (stats will be fetched separately and cached via React cache)
  const ordersData = await getCfsOrders({
    page,
    perPage,
    filters: statusFilter ? { status: statusFilter } : {},
    sort: "-created",
  });

  const orders = ordersData?.items || [];
  const totalItems = ordersData?.totalItems || 0;

  return (
    <div className="container mx-auto p-3 space-y-6">
      {/* Stats Cards - Suspended separately so they can be cached independently */}
      <Suspense fallback={<StatsCardsSkeleton />}>
        <StatsCardsWrapper currentStatus={statusFilter} />
      </Suspense>

      {/* Orders Table */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 space-y-0">
          <div className="flex-1 min-w-0">
            <CardTitle className="text-lg sm:text-xl">CFS Orders</CardTitle>
            <CardDescription className="text-xs sm:text-sm">
              Manage and view all your CFS orders
              {statusFilter && (
                <span className="ml-2">(Filtered by: {statusFilter})</span>
              )}
            </CardDescription>
          </div>
          <div className="shrink-0 w-full sm:w-auto">
            <Link href="/customer/cfs/orders/new" className="w-full sm:w-auto block">
              <Button className="w-full sm:w-auto">
                <PlusCircle className="mr-2 h-4 w-4" />
                Create Order
              </Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent>
          <DataTable 
            data={orders} 
            totalItems={totalItems}
            page={page}
            perPage={perPage}
          />
        </CardContent>
      </Card>
    </div>
  );
}

// Skeleton loader for stats cards
function StatsCardsSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {[1, 2, 3, 4].map((i) => (
        <Card key={i} className="animate-pulse">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <div className="h-4 w-24 bg-gray-200 rounded"></div>
            <div className="h-8 w-8 bg-gray-200 rounded-full"></div>
          </CardHeader>
          <CardContent>
            <div className="h-8 w-16 bg-gray-200 rounded"></div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

