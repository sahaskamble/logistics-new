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
import { MoreHorizontal, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

// Status badge variant - use outline for all to allow custom colors
const getStatusBadgeVariant = () => {
  return "outline";
};

// Status badge color classes
const getStatusBadgeColor = (status) => {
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
    header: "Container ID",
    id: "id",
    render: (container) => (
      <div className="font-medium">{container.id}</div>
    ),
  },
  {
    header: "Container No",
    id: "containerNo",
    render: (container) => (
      <div className="font-medium">{container.containerNo || "-"}</div>
    ),
  },
  {
    header: "Size",
    id: "size",
    render: (container) => (
      <div>{container.size || "-"}</div>
    ),
  },
  {
    header: "Status",
    id: "status",
    render: (container) => {
      const status = container.status || "Good";
      return (
        <Badge variant={getStatusBadgeVariant()} className={cn(getStatusBadgeColor(status))}>
          {status}
        </Badge>
      );
    },
  },
  {
    header: "Cargo Type",
    id: "cargoType",
    render: (container) => (
      <div className="text-sm max-w-[200px] truncate">{container.cargoType || "-"}</div>
    ),
  },
  {
    header: "Created",
    id: "created",
    render: (container) => (
      <div className="text-muted-foreground">{formatDate(container.created)}</div>
    ),
  },
  {
    header: "Actions",
    id: "actions",
    render: (container, onDelete) => <ActionsCell container={container} onDelete={onDelete} />,
  },
];

// Actions cell component
function ActionsCell({ container, onDelete }) {
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const response = await fetch(`/api/containers/${container.id}`, {
        method: "DELETE",
      });
      if (response.ok) {
        toast.success("Container deleted successfully");
        setDeleteDialogOpen(false);
        if (onDelete) {
          onDelete(container.id);
        } else {
          window.location.reload(); // Fallback refresh
        }
      } else {
        const error = await response.json();
        toast.error(error.error || "Failed to delete container");
      }
    } catch (error) {
      console.error("Error deleting container:", error);
      toast.error("Error deleting container");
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
            This action cannot be undone. This will permanently delete container{" "}
            <strong>{container.containerNo || container.id}</strong> and all associated data.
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

