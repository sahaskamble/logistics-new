"use client";

import { useState } from "react";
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
import { MoreHorizontal, Trash2, FileText } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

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
    header: "Request ID",
    id: "id",
    render: (request) => (
      <div className="font-medium">{request.id}</div>
    ),
  },
  {
    header: "Order ID",
    id: "order",
    render: (request) => {
      const order = request.expand?.order || request.order;
      return (
        <div>{typeof order === "object" ? order.id : order || "-"}</div>
      );
    },
  },
  {
    header: "Status",
    id: "status",
    render: (request) => {
      const status = request.status || "Pending";
      return (
        <Badge variant={getStatusBadgeVariant()} className={cn(getStatusBadgeColor(status))}>
          {status}
        </Badge>
      );
    },
  },
  {
    header: "Created",
    id: "created",
    render: (request) => (
      <div className="text-muted-foreground">{formatDate(request.created)}</div>
    ),
  },
  {
    header: "Customer Remarks",
    id: "customerRemarks",
    render: (request) => (
      <div className="text-sm max-w-[200px] truncate">{request.customerRemarks || "-"}</div>
    ),
  },
  {
    header: "File",
    id: "files",
    render: (request) => {
      // Handle files - could be array, object, or string
      if (!request.files) return <div className="text-muted-foreground">-</div>;

      // If it's an array, take the first file
      let file = null;
      if (Array.isArray(request.files) && request.files.length > 0) {
        file = request.files[0];
      } else if (typeof request.files === "object") {
        file = request.files;
      } else if (typeof request.files === "string") {
        // If it's a string URL, create an object
        file = {
          url: request.files,
          name: request.files.split("/").pop() || "File",
        };
      }

      if (!file) return <div className="text-muted-foreground">-</div>;

      const fileUrl = typeof file === "string" ? file : file.url || file;
      const fileName = typeof file === "string"
        ? file.split("/").pop() || file
        : file.name || file.url?.split("/").pop() || "No File";

      return (
        <>
          {fileName === "No File" ? (
            <p>No File Uploaded</p>
          ) : (
            <a
              href={fileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline flex items-center gap-1 text-sm"
              onClick={(e) => e.stopPropagation()} // Prevent row click
            >
              <FileText className="h-4 w-4" />
              <span className="truncate max-w-[150px]">{fileName}</span>
            </a>
          )}
        </>
      );
    },
  },
  {
    header: "Actions",
    id: "actions",
    render: (request, onDelete) => <ActionsCell request={request} onDelete={onDelete} />,
  },
];

// Actions cell component
function ActionsCell({ request, onDelete }) {
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const response = await fetch(`/api/cfs/service-requests/${request.id}`, {
        method: "DELETE",
      });
      if (response.ok) {
        toast.success("Service request deleted successfully");
        setDeleteDialogOpen(false);
        if (onDelete) {
          onDelete(request.id);
        } else {
          window.location.reload(); // Fallback refresh
        }
      } else {
        const error = await response.json();
        toast.error(error.error || "Failed to delete service request");
      }
    } catch (error) {
      console.error("Error deleting service request:", error);
      toast.error("Error deleting service request");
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
            This action cannot be undone. This will permanently delete service request{" "}
            <strong>{request.id}</strong> and all associated data.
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

