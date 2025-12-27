"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  TableHead,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import { MoreHorizontal, Trash2 } from "lucide-react";
import { toast } from "sonner";

// Status badge variant - use outline for all to allow custom colors
const getStatusBadgeVariant = () => {
  return "outline";
};

// Status badge color classes
const getStatusBadgeColor = (status) => {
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
};

// Format date for display
export const formatDate = (dateString) => {
  if (!dateString) return "-";
  const date = new Date(dateString);
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

// Column definitions
export const columns = [
  {
    header: "Order ID",
    id: "id",
    render: (order) => (
      <div className="font-medium">{order.id}</div>
    ),
  },
  {
    header: "IGM No",
    id: "igmNo",
    render: (order) => (
      <div>{order.igmNo || "-"}</div>
    ),
  },
  {
    header: "BL No",
    id: "blNo",
    render: (order) => (
      <div>{order.blNo || "-"}</div>
    ),
  },
  {
    header: "Item No",
    id: "itemNo",
    render: (order) => (
      <div>{order.itemNo || "-"}</div>
    ),
  },
  {
    header: "Status",
    id: "status",
    render: (order) => {
      const status = order.status || "Pending";
      return (
        <Badge variant={getStatusBadgeVariant()} className={getStatusBadgeColor(status)}>
          {status}
        </Badge>
      );
    },
  },
  {
    header: "Delivery Type",
    id: "deliveryType",
    render: (order) => (
      <div>{order.deliveryType || "-"}</div>
    ),
  },
  {
    header: "Created",
    id: "created",
    render: (order) => (
      <div className="text-muted-foreground">
        {formatDate(order.created)}
      </div>
    ),
  },
  {
    header: "Created By",
    id: "createdBy",
    render: (order) => {
      // PocketBase stores expanded relations in order.expand.fieldName
      // Check both order.createdBy (direct) and order.expand.createdBy (expanded)
      const createdBy = order.expand?.createdBy || order.createdBy;
      
      // Check if it's an expanded object
      if (typeof createdBy === "object" && createdBy !== null && !Array.isArray(createdBy)) {
        // Try various field names that might exist in user object
        const displayName = 
          createdBy.name ||
          createdBy.username ||
          `${(createdBy.firstname || "").trim()} ${(createdBy.lastname || "").trim()}`.trim() ||
          createdBy.email ||
          "-";
        
        return (
          <div className="text-sm">
            {displayName}
          </div>
        );
      }
      
      // If we only have the ID, show a placeholder
      // (This means expand didn't work, which shouldn't happen)
      return <div className="text-sm text-muted-foreground">-</div>;
    },
  },
  {
    header: "Actions",
    id: "actions",
    render: (order, onDelete) => (
      <ActionsCell order={order} onDelete={onDelete} />
    ),
  },
];

// Actions cell component
function ActionsCell({ order, onDelete }) {
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const response = await fetch(`/api/cfs/orders/${order.id}`, {
        method: "DELETE",
      });
      if (response.ok) {
        toast.success("Order deleted successfully");
        setDeleteDialogOpen(false);
        if (onDelete) {
          onDelete(order.id);
        } else {
          window.location.reload(); // Fallback refresh
        }
      } else {
        const error = await response.json();
        toast.error(error.error || "Failed to delete order");
      }
    } catch (error) {
      console.error("Error deleting order:", error);
      toast.error("Error deleting order");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-8 w-8 p-0">
            <span className="sr-only">Open menu</span>
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>Actions</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <AlertDialogTrigger asChild>
            <DropdownMenuItem
              onSelect={(e) => e.preventDefault()}
              className="text-destructive focus:text-destructive"
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Delete
            </DropdownMenuItem>
          </AlertDialogTrigger>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Are you sure?</AlertDialogTitle>
          <AlertDialogDescription>
            This action cannot be undone. This will permanently delete order{" "}
            <strong>{order.id}</strong> and all associated data.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            disabled={deleting}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {deleting ? "Deleting..." : "Delete"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

// Note: DataTableHeader and DataTableRow are no longer used in the new data-table.jsx
// They are kept for backwards compatibility if needed elsewhere
export function DataTableHeader() {
  return (
    <TableRow>
      {columns.map((column) => (
        <TableHead key={column.id}>
          {column.header}
        </TableHead>
      ))}
    </TableRow>
  );
}

// Table row component
export function DataTableRow({ row, onDelete }) {
  return (
    <TableRow>
      {columns.map((column) => {
        const cell = column.render ? column.render(row, onDelete) : row[column.id] || "-";
        return (
          <TableCell key={column.id}>
            {cell}
          </TableCell>
        );
      })}
    </TableRow>
  );
}

