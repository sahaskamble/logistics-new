import { getCfsOrderById } from "@/lib/actions/orders";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Pencil } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

// Status badge color mapping
function getStatusBadgeVariant(status) {
  switch (status) {
    case "Pending":
      return "outline";
    case "Accepted":
      return "default";
    case "Rejected":
      return "destructive";
    case "In Progress":
      return "secondary";
    case "Completed":
      return "default";
    default:
      return "outline";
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

export default async function OrderViewPage({ params }) {
  const { id } = await params;
  
  let order;
  try {
    order = await getCfsOrderById(id);
  } catch (error) {
    if (error.message?.includes("Unauthorized") || error.message?.includes("404")) {
      notFound();
    }
    throw error;
  }

  if (!order) {
    notFound();
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/customer/cfs/orders">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold">Order Details</h1>
            <p className="text-muted-foreground">Order ID: {order.id}</p>
          </div>
        </div>
        <Link href={`/customer/cfs/orders/${id}/edit`}>
          <Button>
            <Pencil className="mr-2 h-4 w-4" />
            Edit Order
          </Button>
        </Link>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Basic Information */}
        <Card>
          <CardHeader>
            <CardTitle>Basic Information</CardTitle>
            <CardDescription>Order identification details</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground">Order ID</label>
                <p className="text-sm font-medium">{order.id}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Status</label>
                <div className="mt-1">
                  <Badge variant={getStatusBadgeVariant(order.status)}>
                    {order.status || "Pending"}
                  </Badge>
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">IGM No</label>
                <p className="text-sm">{order.igmNo || "-"}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">BL No</label>
                <p className="text-sm">{order.blNo || "-"}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Item No</label>
                <p className="text-sm">{order.itemNo || "-"}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Delivery Type</label>
                <p className="text-sm">{order.deliveryType || "-"}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Dates & Timeline */}
        <Card>
          <CardHeader>
            <CardTitle>Dates & Timeline</CardTitle>
            <CardDescription>Important dates for this order</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground">Created</label>
                <p className="text-sm">{formatDate(order.created)}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Last Updated</label>
                <p className="text-sm">{formatDate(order.updated)}</p>
              </div>
              {order.fromDate && (
                <div>
                  <label className="text-sm font-medium text-muted-foreground">From Date</label>
                  <p className="text-sm">{formatDate(order.fromDate)}</p>
                </div>
              )}
              {order.toDate && (
                <div>
                  <label className="text-sm font-medium text-muted-foreground">To Date</label>
                  <p className="text-sm">{formatDate(order.toDate)}</p>
                </div>
              )}
              {order.eta && (
                <div>
                  <label className="text-sm font-medium text-muted-foreground">ETA</label>
                  <p className="text-sm">{formatDate(order.eta)}</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Party Information */}
        <Card>
          <CardHeader>
            <CardTitle>Party Information</CardTitle>
            <CardDescription>Customer and consignee details</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground">Consignee Name</label>
                <p className="text-sm">{order.consigneeName || "-"}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">CHA Name</label>
                <p className="text-sm">{order.chaName || "-"}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Shipping Line</label>
                <p className="text-sm">{order.shipping_line || "-"}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Additional Details */}
        <Card>
          <CardHeader>
            <CardTitle>Additional Details</CardTitle>
            <CardDescription>Order description and notes</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground">Order Description</label>
                <p className="text-sm mt-1">{order.orderDescription || "-"}</p>
              </div>
              {order.reason && (
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Reason</label>
                  <p className="text-sm mt-1">{order.reason}</p>
                </div>
              )}
              <div className="grid grid-cols-2 gap-4 pt-4 border-t">
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Merchant Verified</label>
                  <p className="text-sm">{order.merchantVerified ? "Yes" : "No"}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">GOL Verified</label>
                  <p className="text-sm">{order.golVerified ? "Yes" : "No"}</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

