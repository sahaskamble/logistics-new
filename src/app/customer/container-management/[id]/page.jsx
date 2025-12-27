import { getContainerById } from "@/lib/actions/containers";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Pencil } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cn } from "@/lib/utils";

// Status badge color mapping
function getStatusBadgeColor(status) {
  switch (status) {
    case "Good":
      return "bg-green-100 text-green-800 border-green-200 hover:bg-green-100";
    case "Empty":
      return "bg-gray-100 text-gray-800 border-gray-200 hover:bg-gray-100";
    case "Loading":
      return "bg-blue-100 text-blue-800 border-blue-200 hover:bg-blue-100";
    case "Loaded":
      return "bg-purple-100 text-purple-800 border-purple-200 hover:bg-purple-100";
    case "Damaged":
      return "bg-red-100 text-red-800 border-red-200 hover:bg-red-100";
    case "Missing":
      return "bg-orange-100 text-orange-800 border-orange-200 hover:bg-orange-100";
    case "Broken":
      return "bg-red-100 text-red-800 border-red-200 hover:bg-red-100";
    case "COR":
      return "bg-yellow-100 text-yellow-800 border-yellow-200 hover:bg-yellow-100";
    case "Free":
      return "bg-green-100 text-green-800 border-green-200 hover:bg-green-100";
    case "Busy":
      return "bg-blue-100 text-blue-800 border-blue-200 hover:bg-blue-100";
    default:
      return "";
  }
}

// Format date for display
function formatDate(dateString) {
  if (!dateString) return "-";
  const date = new Date(dateString);
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// Get user display name
function getUserDisplayName(user) {
  if (!user) return "-";
  if (typeof user === "object") {
    return (
      user.name ||
      user.username ||
      `${(user.firstname || "").trim()} ${(user.lastname || "").trim()}`.trim() ||
      user.email ||
      user.id ||
      "-"
    );
  }
  return user || "-";
}

export default async function ContainerViewPage({ params }) {
  const { id } = await params;
  
  let container;
  try {
    container = await getContainerById(id);
  } catch (error) {
    if (error.message?.includes("Unauthorized") || error.message?.includes("404")) {
      notFound();
    }
    throw error;
  }

  if (!container) {
    notFound();
  }

  const ownedBy = container.expand?.ownedBy || container.ownedBy;

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/customer/container-management">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold">Container Details</h1>
            <p className="text-muted-foreground">Container ID: {container.id}</p>
          </div>
        </div>
        <Link href={`/customer/container-management/${id}/edit`}>
          <Button>
            <Pencil className="mr-2 h-4 w-4" />
            Edit Container
          </Button>
        </Link>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Basic Information */}
        <Card>
          <CardHeader>
            <CardTitle>Basic Information</CardTitle>
            <CardDescription>Container identification details</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground">Container ID</label>
                <p className="text-sm font-medium">{container.id}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Container No</label>
                <p className="text-sm font-medium">{container.containerNo || "-"}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Size</label>
                <p className="text-sm">{container.size || "-"}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Status</label>
                <div className="mt-1">
                  <Badge variant="outline" className={cn("text-xs", getStatusBadgeColor(container.status || "Good"))}>
                    {container.status || "Good"}
                  </Badge>
                </div>
              </div>
              <div className="col-span-2">
                <label className="text-sm font-medium text-muted-foreground">Cargo Type</label>
                <p className="text-sm">{container.cargoType || "-"}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Ownership & Timestamps */}
        <Card>
          <CardHeader>
            <CardTitle>Ownership & Timestamps</CardTitle>
            <CardDescription>Container ownership and dates</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground">Owner</label>
                <p className="text-sm">{getUserDisplayName(ownedBy)}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Created</label>
                <p className="text-sm">{formatDate(container.created)}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Last Updated</label>
                <p className="text-sm">{formatDate(container.updated)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

