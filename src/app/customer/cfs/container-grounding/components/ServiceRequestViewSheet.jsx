"use client";

import { useState, useEffect } from "react";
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
import { cn } from "@/lib/utils";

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

export function ServiceRequestViewSheet({ requestId, open, onOpenChange }) {
  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open && requestId) {
      fetchRequest();
    }
  }, [open, requestId]);

  async function fetchRequest() {
    setLoading(true);
    try {
      const response = await fetch(`/api/cfs/service-requests/${requestId}`);
      if (response.ok) {
        const requestData = await response.json();
        setRequest(requestData);
      }
    } catch (error) {
      console.error("Error fetching service request:", error);
    } finally {
      setLoading(false);
    }
  }

  const user = request?.expand?.user || request?.user;
  const order = request?.expand?.order || request?.order;
  const serviceType = request?.expand?.serviceType || request?.serviceType;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-3xl flex flex-col h-full px-2">
        <SheetHeader className="shrink-0">
          <SheetTitle>
            {loading ? "Loading..." : request ? "Service Request Details" : "Request Not Found"}
          </SheetTitle>
          {request && (
            <SheetDescription>
              Request ID: {request.id}
            </SheetDescription>
          )}
        </SheetHeader>

        <ScrollArea className="flex-1 min-h-0">
          <div className="px-6">
            {loading ? (
              <div className="flex items-center justify-center h-64">
                <p>Loading request details...</p>
              </div>
            ) : request ? (
              <div className="space-y-4 py-4">
                {/* Basic Information */}
                <div className="space-y-2">
                  <h3 className="text-base font-semibold">Basic Information</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-medium text-muted-foreground">Request ID</label>
                      <p className="text-sm mt-0.5">{request.id || "-"}</p>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-muted-foreground">Status</label>
                      <div className="mt-0.5">
                        <Badge
                          variant={getStatusBadgeVariant()}
                          className={cn("text-xs", getStatusBadgeColor(request.status || "Pending"))}
                        >
                          {request.status || "Pending"}
                        </Badge>
                      </div>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-muted-foreground">Service Type</label>
                      <p className="text-sm mt-0.5">
                        {typeof serviceType === "object" ? serviceType?.title || serviceType?.id || "-" : serviceType || "-"}
                      </p>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-muted-foreground">Order ID</label>
                      <p className="text-sm mt-0.5">
                        {typeof order === "object" ? order?.id || "-" : order || "-"}
                      </p>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-muted-foreground">User</label>
                      <p className="text-sm mt-0.5">{getUserDisplayName(user)}</p>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-muted-foreground">Merchant Verified</label>
                      <p className="text-sm mt-0.5">{request.merchantVerified ? "Yes" : "No"}</p>
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Customer Remarks */}
                {request.customerRemarks && (
                  <div className="space-y-2">
                    <h3 className="text-base font-semibold">Customer Remarks</h3>
                    <p className="text-sm">{request.customerRemarks}</p>
                  </div>
                )}

                {request.customerRemarks && <Separator />}

                {/* Reason (if rejected) */}
                {request.reason && (
                  <div className="space-y-2">
                    <h3 className="text-base font-semibold">Reason</h3>
                    <p className="text-sm">{request.reason}</p>
                  </div>
                )}

                {request.reason && <Separator />}

                {/* Files */}
                {request.files && (Array.isArray(request.files) ? request.files.length > 0 : true) && (
                  <>
                    <div className="space-y-2">
                      <h3 className="text-base font-semibold">Files</h3>
                      <div className="space-y-1">
                        {Array.isArray(request.files) ? (
                          request.files.map((file, index) => {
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
                              href={typeof request.files === "string" ? request.files : request.files.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-primary hover:underline truncate flex-1"
                            >
                              {typeof request.files === "string"
                                ? request.files.split("/").pop() || request.files
                                : request.files.name || request.files.url?.split("/").pop() || "File"}
                            </a>
                            <a
                              href={typeof request.files === "string" ? request.files : request.files.url}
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
                    <Separator />
                  </>
                )}

                {/* Dates */}
                <div className="space-y-2">
                  <h3 className="text-base font-semibold">Dates & Timeline</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-medium text-muted-foreground">Created</label>
                      <p className="text-sm mt-0.5">{formatDate(request.created)}</p>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-muted-foreground">Last Updated</label>
                      <p className="text-sm mt-0.5">{formatDate(request.updated)}</p>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center h-64">
                <p>Request not found</p>
              </div>
            )}
          </div>
        </ScrollArea>

        {request && (
          <SheetFooter className="shrink-0 flex-row justify-end gap-2 px-4 pb-4">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Close
            </Button>
            <Link href={`/customer/cfs/container-grounding/${request.id}/edit`}>
              <Button>
                <Pencil className="mr-2 h-4 w-4" />
                Edit Request
              </Button>
            </Link>
          </SheetFooter>
        )}
      </SheetContent>
    </Sheet>
  );
}

