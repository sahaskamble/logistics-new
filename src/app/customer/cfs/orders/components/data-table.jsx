"use client";

import { useState, useMemo, useEffect, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Checkbox } from "@/components/ui/checkbox";
import { OrderViewSheet } from "./OrderViewSheet";
import { OrderCard } from "./OrderCard";
import { cn } from "@/lib/utils";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Eye,
  X,
  Trash2,
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { columns } from "./columns";

export function DataTable({ data, totalItems = 0, page = 1, perPage = 50 }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isMobile = useIsMobile();
  const [isPending, startTransition] = useTransition();
  const [selectedRows, setSelectedRows] = useState(new Set());
  const [columnVisibility, setColumnVisibility] = useState(
    Object.fromEntries(columns.map((col) => [col.id, true]))
  );
  
  // Initialize filters from URL params
  const urlStatus = searchParams.get("status") || "";
  const [filters, setFilters] = useState({
    search: "", // Global search across multiple fields
    status: urlStatus,
    deliveryType: "",
    createdBy: "",
  });
  const [viewSheetOpen, setViewSheetOpen] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [deleteMultipleDialogOpen, setDeleteMultipleDialogOpen] = useState(false);
  const [deletingMultiple, setDeletingMultiple] = useState(false);

  // Helper function to update URL params with transition
  const updateSearchParams = (updates) => {
    startTransition(() => {
      const params = new URLSearchParams(searchParams.toString());
      Object.entries(updates).forEach(([key, value]) => {
        if (value === null || value === "") {
          params.delete(key);
        } else {
          params.set(key, value.toString());
        }
      });
      router.push(`?${params.toString()}`);
    });
  };

  // Filter data
  const filteredData = useMemo(() => {
    return data.filter((row) => {
      // Global search across multiple fields
      if (filters.search) {
        const searchLower = filters.search.toLowerCase();
        const searchableFields = [
          row.id,
          row.igmNo,
          row.blNo,
          row.itemNo,
        ].filter(Boolean); // Remove null/undefined values

        const matchesSearch = searchableFields.some((field) =>
          String(field).toLowerCase().includes(searchLower)
        );

        if (!matchesSearch) return false;
      }

      // Status filter
      if (filters.status) {
        if ((row.status || "Pending") !== filters.status) return false;
      }

      // Delivery Type filter
      if (filters.deliveryType) {
        if (!String(row.deliveryType || "").toLowerCase().includes(filters.deliveryType.toLowerCase())) {
          return false;
        }
      }

      // Created By filter
      if (filters.createdBy) {
        const createdBy = row.expand?.createdBy || row.createdBy;
        if (typeof createdBy === "object" && createdBy !== null) {
          const displayName =
            createdBy.name ||
            createdBy.username ||
            `${(createdBy.firstname || "").trim()} ${(createdBy.lastname || "").trim()}`.trim() ||
            createdBy.email ||
            "";
          if (!displayName.toLowerCase().includes(filters.createdBy.toLowerCase())) {
            return false;
          }
        } else {
          return false;
        }
      }

      return true;
    });
  }, [data, filters]);

  // Handle row click
  const handleRowClick = (orderId) => {
    setSelectedOrderId(orderId);
    setViewSheetOpen(true);
  };

  // Handle select all
  const handleSelectAll = (checked) => {
    if (checked) {
      setSelectedRows(new Set(filteredData.map((row) => row.id)));
    } else {
      setSelectedRows(new Set());
    }
  };

  // Handle select row
  const handleSelectRow = (rowId, checked) => {
    const newSelected = new Set(selectedRows);
    if (checked) {
      newSelected.add(rowId);
    } else {
      newSelected.delete(rowId);
    }
    setSelectedRows(newSelected);
  };

  // Handle filter change
  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    
    // If status filter changes, update URL
    if (key === "status") {
      updateSearchParams({ status: value || null, page: "1" });
    }
  };

  // Sync status filter with URL on mount/change
  useEffect(() => {
    const urlStatus = searchParams.get("status") || "";
    if (urlStatus !== filters.status) {
      setFilters((prev) => ({ ...prev, status: urlStatus }));
    }
  }, [searchParams, filters.status]);

  // Handle delete single order
  const handleDelete = (orderId) => {
    // Remove from selected rows if selected
    const newSelected = new Set(selectedRows);
    newSelected.delete(orderId);
    setSelectedRows(newSelected);
    
    // Refresh page data using router
    router.refresh();
  };

  // Handle delete multiple orders
  const handleDeleteMultiple = async () => {
    if (selectedRows.size === 0) return;

    setDeletingMultiple(true);
    const orderIds = Array.from(selectedRows);
    let successCount = 0;
    let failCount = 0;

    try {
      // Delete all selected orders in parallel
      const deletePromises = orderIds.map(async (orderId) => {
        try {
          const response = await fetch(`/api/cfs/orders/${orderId}`, {
            method: "DELETE",
          });
          if (response.ok) {
            successCount++;
            return { success: true, orderId };
          } else {
            failCount++;
            return { success: false, orderId };
          }
        } catch (error) {
          failCount++;
          return { success: false, orderId, error };
        }
      });

      await Promise.all(deletePromises);

      if (successCount > 0) {
        toast.success(
          `Successfully deleted ${successCount} order${successCount > 1 ? "s" : ""}`
        );
      }
      if (failCount > 0) {
        toast.error(`Failed to delete ${failCount} order${failCount > 1 ? "s" : ""}`);
      }

      // Clear selection and refresh
      setSelectedRows(new Set());
      setDeleteMultipleDialogOpen(false);
      router.refresh();
    } catch (error) {
      console.error("Error deleting orders:", error);
      toast.error("Error deleting orders");
    } finally {
      setDeletingMultiple(false);
    }
  };

  // Clear all filters
  const clearFilters = () => {
    setFilters({
      search: "",
      status: "",
      deliveryType: "",
      createdBy: "",
    });
    // Also clear URL parameters (status, page)
    updateSearchParams({ status: null, page: "1" });
  };

  const visibleColumns = columns.filter((col) => columnVisibility[col.id]);
  const hasActiveFilters = filters.search || filters.status || filters.deliveryType || filters.createdBy;
  const isAllSelected = filteredData.length > 0 && selectedRows.size === filteredData.length;
  const isSomeSelected = selectedRows.size > 0 && selectedRows.size < filteredData.length;
  const totalPages = Math.ceil(totalItems / perPage);

  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <p className="text-muted-foreground">No orders found</p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("space-y-4", isPending && "opacity-70 transition-opacity")}>
      {/* Toolbar */}
      <div className={cn(
        "flex items-center gap-2",
        isMobile ? "flex-col" : "justify-between"
      )}>
        <div className={cn(
          "flex items-center gap-2",
          isMobile ? "w-full flex-col" : "flex-1"
        )}>
          {/* Delete Selected Button */}
          {selectedRows.size > 0 && (
            <Button
              variant="destructive"
              size="sm"
              onClick={() => setDeleteMultipleDialogOpen(true)}
              className={cn("h-9", isMobile && "w-full")}
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Delete ({selectedRows.size})
            </Button>
          )}

          {/* Global Search */}
          <Input
            placeholder={isMobile ? "Search orders..." : "Search by Order ID, IGM No, BL No, Item No..."}
            value={filters.search || ""}
            onChange={(e) => handleFilterChange("search", e.target.value)}
            className={isMobile ? "w-full" : "max-w-sm"}
          />

          <div className={cn(
            "flex items-center gap-2",
            isMobile ? "w-full" : ""
          )}>
            {/* Status Filter */}
            <Select
              value={filters.status || "all"}
              onValueChange={(value) => handleFilterChange("status", value === "all" ? "" : value)}
            >
              <SelectTrigger className={isMobile ? "w-full" : "w-[180px]"}>
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="Pending">Pending</SelectItem>
                <SelectItem value="Accepted">Accepted</SelectItem>
                <SelectItem value="Rejected">Rejected</SelectItem>
                <SelectItem value="In Progress">In Progress</SelectItem>
                <SelectItem value="Completed">Completed</SelectItem>
              </SelectContent>
            </Select>

            {/* Clear Filters */}
            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={clearFilters}
                className="h-9"
              >
                <X className={cn("h-4 w-4", !isMobile && "mr-2")} />
                {!isMobile && "Clear"}
              </Button>
            )}
          </div>

          {/* Column Visibility - Only on desktop */}
          {!isMobile && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="ml-auto h-9">
                  <Eye className="mr-2 h-4 w-4" />
                  Columns
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-[200px]">
                <DropdownMenuLabel>Toggle columns</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {columns.map((column) => (
                  <DropdownMenuCheckboxItem
                    key={column.id}
                    checked={columnVisibility[column.id]}
                    onCheckedChange={(checked) =>
                      setColumnVisibility((prev) => ({
                        ...prev,
                        [column.id]: checked,
                      }))
                    }
                  >
                    {column.header}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>

      {/* Desktop Table View */}
      {!isMobile && (
        <div className={cn("rounded-md border", isPending && "opacity-50 transition-opacity")}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">
                  <Checkbox
                    checked={isAllSelected}
                    onCheckedChange={handleSelectAll}
                    aria-label="Select all"
                    className={
                      isSomeSelected ? "data-[state=checked]:bg-primary/50" : ""
                    }
                  />
                </TableHead>
                {visibleColumns.map((column) => (
                  <TableHead key={column.id}>{column.header}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredData.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={visibleColumns.length + 1}
                    className="h-24 text-center"
                  >
                    No results found.
                  </TableCell>
                </TableRow>
              ) : (
                filteredData.map((row) => {
                  const isSelected = selectedRows.has(row.id);
                  return (
                    <TableRow
                      key={row.id}
                      data-state={isSelected && "selected"}
                      className="cursor-pointer"
                      onClick={() => handleRowClick(row.id)}
                    >
                      <TableCell
                        onClick={(e) => e.stopPropagation()}
                        className="w-12"
                      >
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={(checked) =>
                            handleSelectRow(row.id, checked)
                          }
                          aria-label="Select row"
                        />
                      </TableCell>
                      {visibleColumns.map((column) => {
                        const cell = column.render
                          ? column.render(row, handleDelete)
                          : row[column.id] || "-";
                        return (
                          <TableCell
                            key={column.id}
                            onClick={(e) => {
                              // Prevent row click when clicking on action buttons
                              if (column.id === "actions") {
                                e.stopPropagation();
                              }
                            }}
                          >
                            {cell}
                          </TableCell>
                        );
                      })}
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Mobile Card View */}
      {isMobile && (
        <div className={cn("space-y-3", isPending && "opacity-50 transition-opacity")}>
          {filteredData.length === 0 ? (
            <div className="flex items-center justify-center h-24 text-center text-muted-foreground">
              No results found.
            </div>
          ) : (
            filteredData.map((row, index) => (
              <OrderCard
                key={row.id}
                order={row}
                index={index}
                onCardClick={handleRowClick}
                onDelete={handleDelete}
              />
            ))
          )}
        </div>
      )}

      {/* Pagination */}
      <div className={cn(
        "flex items-center px-2",
        isMobile ? "flex-col gap-3" : "justify-between"
      )}>
        <div className={cn(
          "text-sm text-muted-foreground",
          isMobile ? "w-full text-center" : "flex-1"
        )}>
          {selectedRows.size > 0 && (
            <span>
              {selectedRows.size} of {filteredData.length} row(s) selected.
            </span>
          )}
          {selectedRows.size === 0 && (
            <span>
              Showing {filteredData.length} of {totalItems} order(s).
            </span>
          )}
        </div>
        <div className={cn(
          "flex items-center",
          isMobile ? "w-full justify-between" : "space-x-2"
        )}>
          {!isMobile && (
            <div className="flex items-center space-x-2">
              <p className="text-sm font-medium">Rows per page</p>
              <Select
                value={perPage.toString()}
                onValueChange={(value) => {
                  updateSearchParams({ perPage: value, page: "1" });
                }}
              >
                <SelectTrigger className="h-8 w-[70px]">
                  <SelectValue placeholder={perPage} />
                </SelectTrigger>
                <SelectContent side="top">
                  {[10, 20, 30, 50, 100].map((size) => (
                    <SelectItem key={size} value={size.toString()}>
                      {size}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className={cn(
            "flex items-center justify-center text-sm font-medium",
            isMobile ? "flex-1" : "w-[100px]"
          )}>
            Page {page} of {totalPages}
          </div>
          <div className="flex items-center space-x-1">
            {!isMobile && (
              <Button
                variant="outline"
                className="h-8 w-8 p-0"
                onClick={() => updateSearchParams({ page: "1" })}
                disabled={page === 1}
              >
                <span className="sr-only">Go to first page</span>
                <ChevronsLeft className="h-4 w-4" />
              </Button>
            )}
            <Button
              variant="outline"
              className="h-8 w-8 p-0"
              onClick={() => updateSearchParams({ page: (page - 1).toString() })}
              disabled={page === 1}
            >
              <span className="sr-only">Go to previous page</span>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              className="h-8 w-8 p-0"
              onClick={() => updateSearchParams({ page: (page + 1).toString() })}
              disabled={page >= totalPages}
            >
              <span className="sr-only">Go to next page</span>
              <ChevronRight className="h-4 w-4" />
            </Button>
            {!isMobile && (
              <Button
                variant="outline"
                className="h-8 w-8 p-0"
                onClick={() => updateSearchParams({ page: totalPages.toString() })}
                disabled={page >= totalPages}
              >
                <span className="sr-only">Go to last page</span>
                <ChevronsRight className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* View Sheet */}
      {selectedOrderId && (
        <OrderViewSheet
          orderId={selectedOrderId}
          open={viewSheetOpen}
          onOpenChange={setViewSheetOpen}
        />
      )}

      {/* Delete Multiple Orders Dialog */}
      <AlertDialog open={deleteMultipleDialogOpen} onOpenChange={setDeleteMultipleDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Selected Orders?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete {selectedRows.size} order{selectedRows.size > 1 ? "s" : ""}? This action cannot be undone. All selected orders will be permanently deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletingMultiple}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteMultiple}
              disabled={deletingMultiple}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deletingMultiple ? "Deleting..." : `Delete ${selectedRows.size} order${selectedRows.size > 1 ? "s" : ""}`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
