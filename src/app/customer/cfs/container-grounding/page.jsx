import { getCfsServiceRequests, getCfsServiceRequestStats, getServiceTypeByTitle } from "@/lib/actions/service-requests";
import { DataTable } from "./components/data-table";
import StatsCards from "./components/StatsCards";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { cache } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PlusCircle } from "lucide-react";

// Cached function to get service type ID
const getContainerGroundingServiceTypeId = cache(async () => {
  // Try different possible names for Container Grounding service
  const possibleNames = ["container-grounding", "Container Grounding", "Container-Grounding", "container_grounding", "Container Grounding Service", "Container Grounding"];

  for (const name of possibleNames) {
    const serviceType = await getServiceTypeByTitle(name);
    if (serviceType) {
      return serviceType.id;
    }
  }

  // If not found, return null - the page will handle the error
  return null;
});

// Stats component that can be suspended separately
async function StatsCardsWrapper({ currentStatus, serviceTypeId }) {
  if (!serviceTypeId) {
    return (
      <div className="text-center text-muted-foreground p-4">
        Service type not found. Please check your configuration.
      </div>
    );
  }

  const stats = await getCfsServiceRequestStats(serviceTypeId);
  return <StatsCards stats={stats} currentStatus={currentStatus} />;
}

export default async function ContainerGroundingPage({ searchParams }) {
  // Get pagination params from URL (Next.js 15 requires awaiting searchParams)
  const resolvedSearchParams = await searchParams;
  const page = parseInt(resolvedSearchParams?.page || "1", 10);
  const perPage = parseInt(resolvedSearchParams?.perPage || "50", 10);
  const statusFilter = resolvedSearchParams?.status || "";

  // Get service type ID for Container Grounding
  const serviceTypeId = await getContainerGroundingServiceTypeId();

  if (!serviceTypeId) {
    return (
      <div className="container mx-auto p-3 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Container Grounding Service</CardTitle>
            <CardDescription>
              Service type not found. Please ensure the "Container Grounding" service type exists in the sub_services collection.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  // Fetch service requests
  const requestsData = await getCfsServiceRequests({
    page,
    perPage,
    filters: statusFilter ? { status: statusFilter } : {},
    sort: "-created",
    serviceTypeId,
  });

  const requests = requestsData?.items || [];
  const totalItems = requestsData?.totalItems || 0;

  return (
    <div className="container mx-auto p-3 space-y-6">
      {/* Stats Cards - Suspended separately so they can be cached independently */}
      <Suspense fallback={<StatsCardsSkeleton />}>
        <StatsCardsWrapper currentStatus={statusFilter} serviceTypeId={serviceTypeId} />
      </Suspense>

      {/* Service Requests Table */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 space-y-0">
          <div className="flex-1 min-w-0">
            <CardTitle className="text-lg sm:text-xl">Container Grounding Service Requests</CardTitle>
            <CardDescription className="text-xs sm:text-sm">
              Manage and view all your Container Grounding service requests
              {statusFilter && (
                <span className="ml-2">(Filtered by: {statusFilter})</span>
              )}
            </CardDescription>
          </div>
          <div className="shrink-0 w-full sm:w-auto">
            <Link href="/customer/cfs/container-grounding/new" className="w-full sm:w-auto block">
              <Button className="w-full sm:w-auto">
                <PlusCircle className="mr-2 h-4 w-4" />
                Create Request
              </Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent>
          <DataTable
            data={requests}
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
        <Skeleton key={i} className="h-[120px] w-full rounded-xl" />
      ))}
    </div>
  );
}

