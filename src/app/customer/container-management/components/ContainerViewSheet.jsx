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
import { cn } from "@/lib/utils";

// Status badge variant - use outline for all to allow custom colors
function getStatusBadgeVariant() {
  return "outline";
}

// Status badge color classes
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

export function ContainerViewSheet({ containerId, open, onOpenChange }) {
  const router = useRouter();
  const [container, setContainer] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open && containerId) {
      fetchContainer();
    }
  }, [open, containerId]);

  async function fetchContainer() {
    setLoading(true);
    try {
      const response = await fetch(`/api/containers/${containerId}`);
      if (response.ok) {
        const containerData = await response.json();
        setContainer(containerData);
      }
    } catch (error) {
      console.error("Error fetching container:", error);
    } finally {
      setLoading(false);
    }
  }

  const ownedBy = container?.expand?.ownedBy || container?.ownedBy;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-3xl flex flex-col h-full px-2">
        <SheetHeader className="shrink-0">
          <SheetTitle>
            {loading ? "Loading..." : container ? "Container Details" : "Container Not Found"}
          </SheetTitle>
          {container && (
            <SheetDescription>
              Container ID: {container.id}
            </SheetDescription>
          )}
        </SheetHeader>

        <ScrollArea className="flex-1 min-h-0">
          <div className="px-6">
            {loading ? (
              <div className="flex items-center justify-center h-64">
                <p>Loading container details...</p>
              </div>
            ) : container ? (
              <div className="space-y-4 py-4">
                {/* Basic Information */}
                <div className="space-y-2">
                  <h3 className="text-base font-semibold">Basic Information</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-medium text-muted-foreground">Container No</label>
                      <p className="text-sm mt-0.5">{container.containerNo || "-"}</p>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-muted-foreground">Status</label>
                      <div className="mt-0.5">
                        <Badge 
                          variant={getStatusBadgeVariant()} 
                          className={cn("text-xs", getStatusBadgeColor(container.status || "Good"))}
                        >
                          {container.status || "Good"}
                        </Badge>
                      </div>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-muted-foreground">Size</label>
                      <p className="text-sm mt-0.5">{container.size || "-"}</p>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-muted-foreground">Cargo Type</label>
                      <p className="text-sm mt-0.5">{container.cargoType || "-"}</p>
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Ownership Information */}
                <div className="space-y-2">
                  <h3 className="text-base font-semibold">Ownership</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-medium text-muted-foreground">Owner</label>
                      <p className="text-sm mt-0.5">{getUserDisplayName(ownedBy)}</p>
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Timestamps */}
                <div className="space-y-2">
                  <h3 className="text-base font-semibold">Timestamps</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-medium text-muted-foreground">Created</label>
                      <p className="text-sm mt-0.5">{formatDate(container.created)}</p>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-muted-foreground">Last Updated</label>
                      <p className="text-sm mt-0.5">{formatDate(container.updated)}</p>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center h-64">
                <p className="text-muted-foreground">Container not found</p>
              </div>
            )}
          </div>
        </ScrollArea>

        <SheetFooter className="shrink-0 border-t pt-4">
          {container && (
            <Link href={`/customer/container-management/${container.id}/edit`} className="w-full sm:w-auto">
              <Button className="w-full sm:w-auto">
                <Pencil className="mr-2 h-4 w-4" />
                Edit Container
              </Button>
            </Link>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

