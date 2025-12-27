"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowLeft, Save } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { DatePicker } from "@/components/ui/date-picker";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function OrderEditPage() {
  const router = useRouter();
  const params = useParams();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [order, setOrder] = useState(null);
  const [formData, setFormData] = useState({
    igmNo: "",
    blNo: "",
    itemNo: "",
    consigneeName: "",
    chaName: "",
    shipping_line: "",
    orderDescription: "",
    status: "Pending",
    deliveryType: "",
    fromDate: "",
    toDate: "",
    eta: "",
  });
  const [containers, setContainers] = useState([]); // Array of container IDs
  const [containerNoInput, setContainerNoInput] = useState(""); // Input for new container number
  const [availableContainers, setAvailableContainers] = useState([]); // All available containers for selection
  const [showCreateContainerDialog, setShowCreateContainerDialog] = useState(false);
  const [newContainerData, setNewContainerData] = useState({
    containerNo: "",
    size: "",
    status: "",
    cargoType: "",
  });
  const [files, setFiles] = useState([]);
  const [confirmShippingLineFile, setConfirmShippingLineFile] = useState(null);
  const [existingFiles, setExistingFiles] = useState([]); // Existing files from order
  const [filesToDelete, setFilesToDelete] = useState([]); // Files to delete

  // Fetch all available containers and check which are in orders
  async function fetchAvailableContainers() {
    try {
      const response = await fetch("/api/containers?listAll=true");
      if (response.ok) {
        const result = await response.json();
        const allContainers = result.data || [];
        
        // Fetch all orders to check which containers are in use
        const ordersResponse = await fetch("/api/cfs/orders?perPage=500");
        let containersInOrders = new Set();
        
        if (ordersResponse.ok) {
          const ordersResult = await ordersResponse.json();
          const orders = ordersResult.items || ordersResult.data?.items || [];
          
          // Collect all container IDs that are in orders (excluding current order)
          const currentOrderId = params?.id;
          orders.forEach((order) => {
            // Skip the current order being edited - containers in this order are allowed
            if (order.id === currentOrderId) return;
            
            if (order.containers && Array.isArray(order.containers)) {
              order.containers.forEach((containerId) => {
                // Handle both string IDs and expanded container objects
                const id = typeof containerId === "string" ? containerId : containerId.id;
                if (id) containersInOrders.add(id);
              });
            }
          });
        }
        
        // Mark containers as inOrder for UI purposes
        const containersWithStatus = allContainers.map((container) => ({
          ...container,
          inOrder: containersInOrders.has(container.id) || container.status === "Busy",
        }));
        
        setAvailableContainers(containersWithStatus);
      }
    } catch (error) {
      console.error("Error fetching containers:", error);
    }
  }

  useEffect(() => {
    async function fetchOrder() {
      try {
        const id = params.id;
        // Since getCfsOrderById is a server action, we'll use an API route instead
        const response = await fetch(`/api/cfs/orders/${id}`);
        if (!response.ok) {
          throw new Error("Failed to fetch order");
        }
        const orderData = await response.json();
        setOrder(orderData);
        setFormData({
          igmNo: orderData.igmNo || "",
          blNo: orderData.blNo || "",
          itemNo: orderData.itemNo || "",
          consigneeName: orderData.consigneeName || "",
          chaName: orderData.chaName || "",
          shipping_line: orderData.shipping_line || "",
          orderDescription: orderData.orderDescription || "",
          status: orderData.status || "Pending",
          deliveryType: orderData.deliveryType || "",
          fromDate: orderData.fromDate ? orderData.fromDate.split("T")[0] : "",
          toDate: orderData.toDate ? orderData.toDate.split("T")[0] : "",
          eta: orderData.eta ? orderData.eta.split("T")[0] : "",
        });
        
        // Set containers from order data
        if (orderData.containers && Array.isArray(orderData.containers)) {
          setContainers(orderData.containers.map((c) => (typeof c === "string" ? c : c.id)));
        } else if (orderData.expand?.containers) {
          setContainers(orderData.expand.containers.map((c) => c.id));
        } else if (orderData.containers) {
          setContainers([typeof orderData.containers === "string" ? orderData.containers : orderData.containers.id]);
        }
        
        // Set existing files from order data
        // Files are now returned with {name, url} structure from the API
        if (orderData.files) {
          if (Array.isArray(orderData.files)) {
            setExistingFiles(orderData.files);
          } else {
            setExistingFiles([orderData.files]);
          }
        }
        
        // Set existing confirmShippingLine file if exists
        if (orderData.confirmShippingLine) {
          // Store the file object/URL for display
          setConfirmShippingLineFile(orderData.confirmShippingLine);
        }
      } catch (error) {
        console.error("Error fetching order:", error);
        toast.error("Failed to load order");
        router.push("/customer/cfs/orders");
      } finally {
        setLoading(false);
      }
    }

    if (params?.id) {
      fetchOrder();
      fetchAvailableContainers();
    }
  }, [params?.id, router]);

  // Filter containers based on input
  const filteredContainers = containerNoInput.trim()
    ? availableContainers.filter((c) =>
        c.containerNo?.toLowerCase().includes(containerNoInput.trim().toLowerCase())
      )
    : [];

  // Check if exact match exists
  const exactMatch = availableContainers.find(
    (c) => c.containerNo?.toLowerCase() === containerNoInput.trim().toLowerCase()
  );

  // Handle selecting container from suggestions
  const handleSelectContainer = (containerId) => {
    const container = availableContainers.find((c) => c.id === containerId);
    
    // Check if container is already in another order (not the current one)
    if (container?.inOrder) {
      toast.error("This container is already assigned to another order");
      return;
    }
    
    if (containerId && !containers.includes(containerId)) {
      setContainers([...containers, containerId]);
      setContainerNoInput("");
      toast.success("Container added");
    } else if (containers.includes(containerId)) {
      toast.error("Container already added to this order");
    }
  };

  // Handle removing container
  const handleRemoveContainer = (index) => {
    const newContainers = containers.filter((_, i) => i !== index);
    setContainers(newContainers);
  };

  // Handle file change (for new files)
  const handleFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      // Append new files to existing ones instead of replacing
      const newFiles = Array.from(e.target.files);
      setFiles((prevFiles) => [...prevFiles, ...newFiles]);
      // Reset input to allow selecting same files again
      e.target.value = "";
    }
  };

  // Handle confirmShippingLine file change
  const handleConfirmShippingLineChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setConfirmShippingLineFile(e.target.files[0]);
    }
  };

  // Handle deleting existing file
  const handleDeleteExistingFile = (fileToDelete) => {
    const fileIdentifier = typeof fileToDelete === "string" 
      ? fileToDelete 
      : fileToDelete.name || fileToDelete.url || fileToDelete;
    setExistingFiles((prev) => prev.filter((f) => {
      const fIdentifier = typeof f === "string" 
        ? f 
        : f.name || f.url || f;
      return fIdentifier !== fileIdentifier;
    }));
    // Store the file name (not URL) for deletion, as PocketBase uses file names
    const fileName = typeof fileToDelete === "string" 
      ? fileToDelete.split("/").pop() || fileToDelete
      : fileToDelete.name || fileToDelete.url?.split("/").pop() || fileIdentifier;
    setFilesToDelete((prev) => [...prev, fileName]);
  };

  // Handle removing new file before upload
  const handleRemoveNewFile = (index) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  // Handle opening create container dialog
  const handleOpenCreateContainerDialog = () => {
    if (!containerNoInput.trim()) {
      toast.error("Please enter a container number");
      return;
    }
    setNewContainerData({
      containerNo: containerNoInput.trim(),
      size: "",
      status: "",
      cargoType: "",
    });
    setShowCreateContainerDialog(true);
  };

  // Handle creating and adding new container
  const handleCreateAndAddContainer = async () => {
    if (!newContainerData.containerNo.trim()) {
      toast.error("Container number is required");
      return;
    }

    try {
      const createResponse = await fetch("/api/containers", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          containerNo: newContainerData.containerNo.trim(),
          size: newContainerData.size.trim() || undefined,
          status: newContainerData.status || undefined,
          cargoType: newContainerData.cargoType.trim() || undefined,
        }),
      });

      if (createResponse.ok) {
        const result = await createResponse.json();
        if (result.success && result.data) {
          const containerId = result.data.id;
          setContainers([...containers, containerId]);
          setContainerNoInput("");
          setShowCreateContainerDialog(false);
          setNewContainerData({ containerNo: "", size: "", status: "", cargoType: "" });
          // Refresh available containers list
          await fetchAvailableContainers();
          toast.success("Container created and added");
        }
      } else {
        const error = await createResponse.json();
        toast.error(error.error || "Failed to create container");
      }
    } catch (error) {
      console.error("Error creating container:", error);
      toast.error("Failed to create container");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      // Create FormData for file upload
      const formDataToSend = new FormData();

      // Append all form fields (except files)
      Object.entries(formData).forEach(([key, value]) => {
        // Skip reason field and files
        if (key === "reason") return;
        
        if (value && value !== "") {
          // Convert dates to ISO format if needed
          if (["fromDate", "toDate", "eta"].includes(key) && value) {
            formDataToSend.append(key, new Date(value).toISOString());
          } else {
            formDataToSend.append(key, value);
          }
        }
      });

      // Append containers (array of container IDs)
      containers.forEach((containerId) => {
        formDataToSend.append("containers", containerId);
      });

      // Append new files (multiple files can be uploaded)
      files.forEach((file) => {
        formDataToSend.append("files", file);
      });

      // Append confirmShippingLine file if exists
      if (confirmShippingLineFile) {
        formDataToSend.append("confirmShippingLine", confirmShippingLineFile);
      }

      // Append files to delete
      filesToDelete.forEach((fileName) => {
        formDataToSend.append("filesToDelete", fileName);
      });

      const response = await fetch(`/api/cfs/orders/${order.id}`, {
        method: "PATCH",
        body: formDataToSend, // Use FormData instead of JSON for file uploads
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to update order");
      }

      toast.success("Order updated successfully");
      router.push(`/customer/cfs/orders/${order.id}`);
      router.refresh();
    } catch (error) {
      console.error("Error updating order:", error);
      toast.error(error.message || "Failed to update order");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto py-6">
        <div className="flex items-center justify-center h-64">
          <p>Loading order...</p>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="container mx-auto py-6">
        <div className="flex items-center justify-center h-64">
          <p>Order not found</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center gap-4">
        <Link href={`/customer/cfs/orders/${order.id}`}>
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold">Edit Order</h1>
          <p className="text-muted-foreground">Order ID: {order.id}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid gap-6 md:grid-cols-2">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle>Basic Information</CardTitle>
              <CardDescription>Order identification details</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="igmNo">IGM No</Label>
                <Input
                  id="igmNo"
                  value={formData.igmNo}
                  onChange={(e) => setFormData({ ...formData, igmNo: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="blNo">BL No</Label>
                <Input
                  id="blNo"
                  value={formData.blNo}
                  onChange={(e) => setFormData({ ...formData, blNo: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="itemNo">Item No</Label>
                <Input
                  id="itemNo"
                  value={formData.itemNo}
                  onChange={(e) => setFormData({ ...formData, itemNo: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <Select
                  value={formData.status}
                  onValueChange={(value) => setFormData({ ...formData, status: value })}
                >
                  <SelectTrigger id="status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Pending">Pending</SelectItem>
                    <SelectItem value="Accepted">Accepted</SelectItem>
                    <SelectItem value="Rejected">Rejected</SelectItem>
                    <SelectItem value="In Progress">In Progress</SelectItem>
                    <SelectItem value="Completed">Completed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="deliveryType">Delivery Type</Label>
                <Select
                  value={formData.deliveryType}
                  onValueChange={(value) => setFormData({ ...formData, deliveryType: value })}
                >
                  <SelectTrigger id="deliveryType">
                    <SelectValue placeholder="Select delivery type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Loaded">Loaded</SelectItem>
                    <SelectItem value="Destuffed">Destuffed</SelectItem>
                  </SelectContent>
                </Select>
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
              <div className="space-y-2">
                <Label htmlFor="consigneeName">Consignee Name</Label>
                <Input
                  id="consigneeName"
                  value={formData.consigneeName}
                  onChange={(e) => setFormData({ ...formData, consigneeName: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="chaName">CHA Name</Label>
                <Input
                  id="chaName"
                  value={formData.chaName}
                  onChange={(e) => setFormData({ ...formData, chaName: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="shipping_line">Shipping Line</Label>
                <Input
                  id="shipping_line"
                  value={formData.shipping_line}
                  onChange={(e) => setFormData({ ...formData, shipping_line: e.target.value })}
                />
              </div>
            </CardContent>
          </Card>

          {/* Dates */}
          <Card>
            <CardHeader>
              <CardTitle>Dates</CardTitle>
              <CardDescription>Important dates for this order</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="fromDate">From Date</Label>
                <DatePicker
                  value={formData.fromDate || null}
                  onChange={(date) => setFormData({ ...formData, fromDate: date })}
                  placeholder="Select from date"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="toDate">To Date</Label>
                <DatePicker
                  value={formData.toDate || null}
                  onChange={(date) => setFormData({ ...formData, toDate: date })}
                  placeholder="Select to date"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="eta">ETA</Label>
                <DatePicker
                  value={formData.eta || null}
                  onChange={(date) => setFormData({ ...formData, eta: date })}
                  placeholder="Select ETA"
                />
              </div>
            </CardContent>
          </Card>

          {/* Containers */}
          <Card>
            <CardHeader>
              <CardTitle>Containers</CardTitle>
              <CardDescription>Type container number to search and add</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="containerNo">Container Number</Label>
                <div className="relative">
                  <Input
                    id="containerNo"
                    placeholder="Type container number..."
                    value={containerNoInput}
                    onChange={(e) => setContainerNoInput(e.target.value)}
                    className="w-full"
                  />
                  
                  {/* Show suggestions dropdown */}
                  {containerNoInput.trim() && filteredContainers.length > 0 && (
                    <div className="absolute z-50 w-full mt-1 bg-white border rounded-md shadow-lg max-h-60 overflow-auto">
                      {filteredContainers
                        .filter((c) => !containers.includes(c.id))
                        .map((container) => {
                          const isDisabled = container.inOrder;
                          return (
                            <div
                              key={container.id}
                              className={`px-4 py-2 ${
                                isDisabled
                                  ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                                  : "hover:bg-gray-100 cursor-pointer"
                              }`}
                              onClick={() => !isDisabled && handleSelectContainer(container.id)}
                            >
                              <div className="flex items-center justify-between">
                                <span>{container.containerNo || container.id}</span>
                                {isDisabled && (
                                  <span className="text-xs text-gray-500">(Already in use)</span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  )}
                  
                  {/* Show "Add Container" button if no exact match exists */}
                  {containerNoInput.trim() && !exactMatch && filteredContainers.length === 0 && (
                    <div className="mt-2">
                      <Button
                        type="button"
                        onClick={handleOpenCreateContainerDialog}
                        variant="secondary"
                        size="sm"
                      >
                        Add Container
                      </Button>
                    </div>
                  )}
                  
                  {/* Show "Add" button if exact match exists but not added */}
                  {containerNoInput.trim() && exactMatch && !containers.includes(exactMatch.id) && (
                    <div className="mt-2">
                      <Button
                        type="button"
                        onClick={() => handleSelectContainer(exactMatch.id)}
                        variant="default"
                        size="sm"
                      >
                        Add Container
                      </Button>
                    </div>
                  )}
                </div>
              </div>
              
              {/* Show added containers */}
              {containers.length > 0 && (
                <div className="space-y-2">
                  <Label>Added Containers ({containers.length})</Label>
                  <div className="flex flex-wrap gap-2">
                    {containers.map((containerId, index) => {
                      const container = availableContainers.find((c) => c.id === containerId);
                      return (
                        <div
                          key={index}
                          className="flex items-center gap-2 bg-secondary text-secondary-foreground px-3 py-1.5 rounded-md text-sm"
                        >
                          <span>{container?.containerNo || containerId}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveContainer(index)}
                            className="ml-1 text-destructive hover:text-destructive/80 font-bold text-base leading-none"
                            aria-label="Remove container"
                          >
                            ×
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Additional Details */}
          <Card>
            <CardHeader>
              <CardTitle>Additional Details</CardTitle>
              <CardDescription>Order description and notes</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="orderDescription">Order Description</Label>
                <Textarea
                  id="orderDescription"
                  value={formData.orderDescription}
                  onChange={(e) => setFormData({ ...formData, orderDescription: e.target.value })}
                  rows={4}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="files">Files (Multiple like MBL Copy, HBL Copy)</Label>
                <div className="space-y-2">
                  <Input
                    id="files"
                    type="file"
                    onChange={handleFileChange}
                    className="cursor-pointer"
                  />
                  <p className="text-xs text-muted-foreground">
                    Click multiple times to select multiple files
                  </p>
                </div>
                
                {/* Show existing files */}
                {existingFiles.length > 0 && (
                  <div className="mt-2 space-y-1">
                    <p className="text-sm font-medium">Existing Files:</p>
                    <div className="space-y-1">
                      {existingFiles.map((file, index) => {
                        const fileUrl = typeof file === "string" ? file : file.url || file.name || file;
                        const fileName = typeof file === "string" 
                          ? file.split("/").pop() || file 
                          : file.name || file.url?.split("/").pop() || `File ${index + 1}`;
                        return (
                          <div key={index} className="flex items-center justify-between bg-muted px-2 py-1.5 rounded">
                            <a 
                              href={fileUrl} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="text-sm text-primary hover:underline truncate flex-1"
                            >
                              {fileName}
                            </a>
                            <button
                              type="button"
                              onClick={() => handleDeleteExistingFile(file)}
                              className="ml-2 text-destructive hover:text-destructive/80 text-xs"
                            >
                              Remove
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
                
                {/* Show new files to be uploaded */}
                {files.length > 0 && (
                  <div className="mt-2 space-y-1">
                    <p className="text-sm font-medium">New Files to Upload ({files.length}):</p>
                    <ul className="text-sm text-muted-foreground list-disc list-inside space-y-1">
                      {files.map((file, index) => (
                        <li key={index} className="flex items-center justify-between">
                          <span>{file.name}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveNewFile(index)}
                            className="ml-2 text-destructive hover:text-destructive/80 text-xs"
                          >
                            Remove
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmShippingLine">Confirm Shipping Line Document</Label>
                <Input
                  id="confirmShippingLine"
                  type="file"
                  onChange={handleConfirmShippingLineChange}
                  className="cursor-pointer"
                />
                {confirmShippingLineFile && (
                  <div className="mt-2">
                    {confirmShippingLineFile instanceof File ? (
                      <p className="text-sm text-muted-foreground">
                        New file selected: {confirmShippingLineFile.name}
                      </p>
                    ) : (
                      <div className="flex items-center justify-between bg-muted px-2 py-1.5 rounded">
                        <a 
                          href={typeof confirmShippingLineFile === "string" 
                            ? confirmShippingLineFile 
                            : confirmShippingLineFile.url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-sm text-primary hover:underline truncate flex-1"
                        >
                          Current file: {typeof confirmShippingLineFile === "string" 
                            ? confirmShippingLineFile.split("/").pop() || confirmShippingLineFile 
                            : confirmShippingLineFile.name || confirmShippingLineFile.url?.split("/").pop() || "Document"}
                        </a>
                        <span className="text-xs text-muted-foreground ml-2">(Select new file to replace)</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="flex justify-end gap-4">
          <Link href={`/customer/cfs/orders/${order.id}`}>
            <Button type="button" variant="outline">
              Cancel
            </Button>
          </Link>
          <Button type="submit" disabled={saving}>
            <Save className="mr-2 h-4 w-4" />
            {saving ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </form>

      {/* Create Container Dialog */}
      <Dialog open={showCreateContainerDialog} onOpenChange={setShowCreateContainerDialog}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Create New Container</DialogTitle>
            <DialogDescription>
              Add details for the new container: {newContainerData.containerNo}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="dialog-containerNo">Container Number</Label>
              <Input
                id="dialog-containerNo"
                value={newContainerData.containerNo}
                disabled
                className="bg-muted"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="dialog-size">Size</Label>
              <Input
                id="dialog-size"
                placeholder="e.g., 20ft, 40ft"
                value={newContainerData.size}
                onChange={(e) =>
                  setNewContainerData({ ...newContainerData, size: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="dialog-status">Status</Label>
              <Select
                value={newContainerData.status}
                onValueChange={(value) =>
                  setNewContainerData({ ...newContainerData, status: value })
                }
              >
                <SelectTrigger id="dialog-status">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Good">Good</SelectItem>
                  <SelectItem value="Empty">Empty</SelectItem>
                  <SelectItem value="Loading">Loading</SelectItem>
                  <SelectItem value="Loaded">Loaded</SelectItem>
                  <SelectItem value="Damaged">Damaged</SelectItem>
                  <SelectItem value="Missing">Missing</SelectItem>
                  <SelectItem value="Broken">Broken</SelectItem>
                  <SelectItem value="COR">COR</SelectItem>
                  <SelectItem value="Free">Free</SelectItem>
                  <SelectItem value="Busy">Busy</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="dialog-cargoType">Cargo Type</Label>
              <Input
                id="dialog-cargoType"
                placeholder="e.g., General, ODC, Refrigerated"
                value={newContainerData.cargoType}
                onChange={(e) =>
                  setNewContainerData({ ...newContainerData, cargoType: e.target.value })
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setShowCreateContainerDialog(false);
                setNewContainerData({ containerNo: "", size: "", status: "", cargoType: "" });
              }}
            >
              Cancel
            </Button>
            <Button type="button" onClick={handleCreateAndAddContainer}>
              Create & Add Container
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

