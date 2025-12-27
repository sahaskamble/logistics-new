import { getContainers } from "@/lib/actions/containers";
import { DataTable } from "./components/data-table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { PlusCircle } from "lucide-react";

export default async function ContainerManagementPage({ searchParams }) {
  // Get pagination params from URL (Next.js 15 requires awaiting searchParams)
  const resolvedSearchParams = await searchParams;
  const page = parseInt(resolvedSearchParams?.page || "1", 10);
  const perPage = parseInt(resolvedSearchParams?.perPage || "50", 10);
  const statusFilter = resolvedSearchParams?.status || "";

  // Fetch containers
  const containersData = await getContainers({
    page,
    perPage,
    filters: statusFilter ? { status: statusFilter } : {},
    sort: "-created",
  });

  const containers = containersData?.items || [];
  const totalItems = containersData?.totalItems || 0;

  return (
    <div className="container mx-auto p-3 space-y-6">
      {/* Containers Table */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 space-y-0">
          <div className="flex-1 min-w-0">
            <CardTitle className="text-lg sm:text-xl">Container Management</CardTitle>
            <CardDescription className="text-xs sm:text-sm">
              Manage and view all your containers
              {statusFilter && (
                <span className="ml-2">(Filtered by: {statusFilter})</span>
              )}
            </CardDescription>
          </div>
          <div className="shrink-0 w-full sm:w-auto">
            <Link href="/customer/container-management/new" className="w-full sm:w-auto block">
              <Button className="w-full sm:w-auto">
                <PlusCircle className="mr-2 h-4 w-4" />
                Create Container
              </Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent>
          <DataTable 
            data={containers} 
            totalItems={totalItems}
            page={page}
            perPage={perPage}
          />
        </CardContent>
      </Card>
    </div>
  );
}
