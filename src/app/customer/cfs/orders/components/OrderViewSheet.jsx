"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetFooter,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Pencil } from "lucide-react";

// Status badge variant - use outline for all to allow custom colors
function getStatusBadgeVariant() {
  return "outline";
}

// Status badge color classes
function getStatusBadgeColor(status) {
  switch (status) {
    case "Pending":
      return "bg-yellow-100 text-yellow-800 border-yellow-200 hover:bg-yellow-100";
    case "Accepted":
      return "bg-green-100 text-green-800 border-green-200 hover:bg-green-100";
    case "In Progress":
      return "bg-blue-100 text-blue-800 border-blue-200 hover:bg-blue-100";
    case "Rejected":
      return "bg-red-100 text-red-800 border-red-200 hover:bg-red-100";
    case "Completed":
      return "bg-gray-100 text-gray-800 border-gray-200 hover:bg-gray-100";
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

export function OrderViewSheet({ orderId, open, onOpenChange }) {
  const router = useRouter();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open && orderId) {
      fetchOrder();
    }
  }, [open, orderId]);

  async function fetchOrder() {
    setLoading(true);
    try {
      const response = await fetch(`/api/cfs/orders/${orderId}`);
      if (response.ok) {
        const orderData = await response.json();
        setOrder(orderData);
      }
    } catch (error) {
      console.error("Error fetching order:", error);
    } finally {
      setLoading(false);
    }
  }

  const createdBy = order?.expand?.createdBy || order?.createdBy;
  const containers = order?.expand?.containers || order?.containers || [];

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-3xl flex flex-col h-full px-2">
        <SheetHeader className="shrink-0">
          <SheetTitle>
            {loading ? "Loading..." : order ? "Order Details" : "Order Not Found"}
          </SheetTitle>
          {order && (
            <SheetDescription>
              Order ID: {order.id}
            </SheetDescription>
          )}
        </SheetHeader>

        <ScrollArea className="flex-1 min-h-0">
          <div className="px-6">
            {loading ? (
              <div className="flex items-center justify-center h-64">
                <p>Loading order details...</p>
              </div>
            ) : order ? (
              <div className="space-y-4 py-4">
                {/* Basic Information */}
                <div className="space-y-2">
                  <h3 className="text-base font-semibold">Basic Information</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-medium text-muted-foreground">Status</label>
                      <div className="mt-0.5">
                        <Badge 
                          variant={getStatusBadgeVariant()} 
                          className={`text-xs ${getStatusBadgeColor(order.status || "Pending")}`}
                        >
                          {order.status || "Pending"}
                        </Badge>
                      </div>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-muted-foreground">Delivery Type</label>
                      <p className="text-sm mt-0.5">{order.deliveryType || "-"}</p>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-muted-foreground">IGM No</label>
                      <p className="text-sm mt-0.5">{order.igmNo || "-"}</p>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-muted-foreground">BL No</label>
                      <p className="text-sm mt-0.5">{order.blNo || "-"}</p>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-muted-foreground">Item No</label>
                      <p className="text-sm mt-0.5">{order.itemNo || "-"}</p>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-muted-foreground">Created By</label>
                      <p className="text-sm mt-0.5">{getUserDisplayName(createdBy)}</p>
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Party Information */}
                <div className="space-y-2">
                  <h3 className="text-base font-semibold">Party Information</h3>
                  <div className="grid grid-cols-1 gap-2">
                    <div>
                      <label className="text-xs font-medium text-muted-foreground">Consignee Name</label>
                      <p className="text-sm mt-0.5">{order.consigneeName || "-"}</p>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-muted-foreground">CHA Name</label>
                      <p className="text-sm mt-0.5">{order.chaName || "-"}</p>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-muted-foreground">Shipping Line</label>
                      <p className="text-sm mt-0.5">{order.shipping_line || "-"}</p>
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Containers */}
                <div className="space-y-2">
                  <h3 className="text-base font-semibold">
                    Containers ({Array.isArray(containers) ? containers.length : containers ? 1 : 0})
                  </h3>
                  {containers && (Array.isArray(containers) ? containers.length > 0 : true) ? (
                    <div className="space-y-2">
                      {Array.isArray(containers) ? (
                        containers.map((container, index) => (
                          <div key={container.id || index} className="border rounded-md p-2">
                            <div className="grid grid-cols-2 gap-2 text-xs">
                            <div>
                              <span className="font-medium text-muted-foreground">Container No: </span>
                              <span>{container.containerNo || container.id || "-"}</span>
                            </div>
                              {container.size && (
                                <div>
                                  <span className="font-medium text-muted-foreground">Size: </span>
                                  <span>{container.size}</span>
                                </div>
                              )}
                              {container.containerType && (
                                <div>
                                  <span className="font-medium text-muted-foreground">Type: </span>
                                  <span>{container.containerType}</span>
                                </div>
                              )}
                              {container.status && (
                                <div>
                                  <span className="font-medium text-muted-foreground">Status: </span>
                                  <span>{container.status}</span>
                                </div>
                              )}
                              {container.cargoType && (
                                <div>
                                  <span className="font-medium text-muted-foreground">Cargo Type: </span>
                                  <span>{container.cargoType}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="border rounded-md p-2">
                          <div className="grid grid-cols-2 gap-2 text-xs">
                          <div>
                            <span className="font-medium text-muted-foreground">Container No: </span>
                            <span>{containers.containerNo || containers.id || "-"}</span>
                          </div>
                            {containers.size && (
                              <div>
                                <span className="font-medium text-muted-foreground">Size: </span>
                                <span>{containers.size}</span>
                              </div>
                            )}
                            {containers.containerType && (
                              <div>
                                <span className="font-medium text-muted-foreground">Type: </span>
                                <span>{containers.containerType}</span>
                              </div>
                            )}
                            {containers.status && (
                              <div>
                                <span className="font-medium text-muted-foreground">Status: </span>
                                <span>{containers.status}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground">No containers found</p>
                  )}
                </div>

                <Separator />

                {/* Dates */}
                <div className="space-y-2">
                  <h3 className="text-base font-semibold">Dates & Timeline</h3>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-xs font-medium text-muted-foreground">Created</label>
                      <p className="text-sm mt-0.5">{formatDate(order.created)}</p>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-muted-foreground">Last Updated</label>
                      <p className="text-sm mt-0.5">{formatDate(order.updated)}</p>
                    </div>
                    {order.fromDate && (
                      <div>
                        <label className="text-xs font-medium text-muted-foreground">From Date</label>
                        <p className="text-sm mt-0.5">{formatDate(order.fromDate)}</p>
                      </div>
                    )}
                    {order.toDate && (
                      <div>
                        <label className="text-xs font-medium text-muted-foreground">To Date</label>
                        <p className="text-sm mt-0.5">{formatDate(order.toDate)}</p>
                      </div>
                    )}
                    {order.eta && (
                      <div>
                        <label className="text-xs font-medium text-muted-foreground">ETA</label>
                        <p className="text-sm mt-0.5">{formatDate(order.eta)}</p>
                      </div>
                    )}
                  </div>
                </div>

                <Separator />

                {/* Files */}
                {((order.files && (Array.isArray(order.files) ? order.files.length > 0 : true)) || order.confirmShippingLine) && (
                  <div className="space-y-2">
                    <h3 className="text-base font-semibold">Files</h3>
                    
                    {/* Order Files */}
                    {order.files && (Array.isArray(order.files) ? order.files.length > 0 : true) && (
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-muted-foreground">Order Files</label>
                        <div className="space-y-1">
                          {Array.isArray(order.files) ? (
                            order.files.map((file, index) => {
                              const fileUrl = typeof file === "string" ? file : file.url || file;
                              const fileName = typeof file === "string" 
                                ? file.split("/").pop() || file 
                                : file.name || file.url?.split("/").pop() || `File ${index + 1}`;
                              return (
                                <div key={index} className="flex items-center justify-between bg-muted px-2 py-1.5 rounded text-xs">
                                  <a 
                                    href={fileUrl} 
                                    target="_blank" 
                                    rel="noopener noreferrer"
                                    className="text-primary hover:underline truncate flex-1"
                                  >
                                    {fileName}
                                  </a>
                                  <a 
                                    href={fileUrl} 
                                    target="_blank" 
                                    rel="noopener noreferrer"
                                    className="ml-2 text-xs text-muted-foreground hover:text-primary"
                                  >
                                    View →
                                  </a>
                                </div>
                              );
                            })
                          ) : (
                            <div className="flex items-center justify-between bg-muted px-2 py-1.5 rounded text-xs">
                              <a 
                                href={typeof order.files === "string" ? order.files : order.files.url} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="text-primary hover:underline truncate flex-1"
                              >
                                {typeof order.files === "string" 
                                  ? order.files.split("/").pop() || order.files 
                                  : order.files.name || order.files.url?.split("/").pop() || "File"}
                              </a>
                              <a 
                                href={typeof order.files === "string" ? order.files : order.files.url} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="ml-2 text-xs text-muted-foreground hover:text-primary"
                              >
                                View →
                              </a>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Confirm Shipping Line Document */}
                    {order.confirmShippingLine && (
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-muted-foreground">Confirm Shipping Line Document</label>
                        <div className="flex items-center justify-between bg-muted px-2 py-1.5 rounded text-xs">
                          <a 
                            href={typeof order.confirmShippingLine === "string" 
                              ? order.confirmShippingLine 
                              : order.confirmShippingLine.url} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-primary hover:underline truncate flex-1"
                          >
                            {typeof order.confirmShippingLine === "string" 
                              ? order.confirmShippingLine.split("/").pop() || order.confirmShippingLine 
                              : order.confirmShippingLine.name || order.confirmShippingLine.url?.split("/").pop() || "Document"}
                          </a>
                          <a 
                            href={typeof order.confirmShippingLine === "string" 
                              ? order.confirmShippingLine 
                              : order.confirmShippingLine.url} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="ml-2 text-xs text-muted-foreground hover:text-primary"
                          >
                            View →
                          </a>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <Separator />

                {/* Additional Details */}
                {(order.orderDescription || order.reason) && (
                  <div className="space-y-2">
                    <h3 className="text-base font-semibold">Additional Details</h3>
                    {order.orderDescription && (
                      <div>
                        <label className="text-xs font-medium text-muted-foreground">Order Description</label>
                        <p className="text-sm mt-0.5">{order.orderDescription}</p>
                      </div>
                    )}
                    {order.reason && (
                      <div>
                        <label className="text-xs font-medium text-muted-foreground">Reason</label>
                        <p className="text-sm mt-0.5">{order.reason}</p>
                      </div>
                    )}
                    <div className="grid grid-cols-2 gap-3 pt-2 border-t">
                      <div>
                        <label className="text-xs font-medium text-muted-foreground">Merchant Verified</label>
                        <p className="text-sm mt-0.5">{order.merchantVerified ? "Yes" : "No"}</p>
                      </div>
                      <div>
                        <label className="text-xs font-medium text-muted-foreground">GOL Verified</label>
                        <p className="text-sm mt-0.5">{order.golVerified ? "Yes" : "No"}</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center justify-center h-64">
                <p>Order not found</p>
              </div>
            )}
          </div>
        </ScrollArea>

        {order && (
          <SheetFooter className="shrink-0 flex-row justify-end gap-2 px-4 pb-4">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Close
            </Button>
            <Link href={`/customer/cfs/orders/${order.id}/edit`}>
              <Button>
                <Pencil className="mr-2 h-4 w-4" />
                Edit Order
              </Button>
            </Link>
          </SheetFooter>
        )}
      </SheetContent>
    </Sheet>
  );
}

