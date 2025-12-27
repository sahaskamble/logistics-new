"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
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
import { ArrowLeft, Save, X } from "lucide-react";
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

export default function CreateOrderPage() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    igmNo: "",
    blNo: "",
    itemNo: "",
    consigneeName: "",
    chaName: "",
    shipping_line: "",
    orderDescription: "",
    deliveryType: "",
    cfs: "",
    fromDate: "",
    toDate: "",
    eta: "",
  });
  const [files, setFiles] = useState([]);
  const [confirmShippingLineFile, setConfirmShippingLineFile] = useState(null);
  const [serviceProviders, setServiceProviders] = useState([]);
  const [loadingProviders, setLoadingProviders] = useState(true);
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

  // Fetch service providers on mount
  useEffect(() => {
    async function fetchServiceProviders() {
      try {
        // Only fetch verified service providers
        const response = await fetch("/api/service-providers?verifiedOnly=true");
        if (response.ok) {
          const result = await response.json();
          setServiceProviders(result.data || []);
        }
      } catch (error) {
        console.error("Error fetching service providers:", error);
        toast.error("Failed to load service providers");
      } finally {
        setLoadingProviders(false);
      }
    }

    fetchServiceProviders();
    fetchAvailableContainers();
  }, []);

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
          
          // Collect all container IDs that are in orders
          orders.forEach((order) => {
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      // Create FormData for file upload
      const formDataToSend = new FormData();

      // Append all form fields
      // Note: Status is always set to "Pending" on the server for new orders
      Object.entries(formData).forEach(([key, value]) => {
        if (value && value !== "") {
          // Convert dates to ISO format if needed
          if (["fromDate", "toDate", "eta"].includes(key) && value) {
            const date = new Date(value);
            formDataToSend.append(key, date.toISOString());
          } else {
            formDataToSend.append(key, value);
          }
        }
      });

      // Append containers (array of container IDs)
      containers.forEach((containerId) => {
        formDataToSend.append("containers", containerId);
      });

      // Append files (multiple files can be uploaded)
      files.forEach((file) => {
        formDataToSend.append("files", file);
      });

      // Append confirmShippingLine file if exists
      if (confirmShippingLineFile) {
        formDataToSend.append("confirmShippingLine", confirmShippingLineFile);
      }

      const response = await fetch("/api/cfs/orders", {
        method: "POST",
        body: formDataToSend,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to create order");
      }

      toast.success("Order created successfully");
      router.push("/customer/cfs/orders");
      router.refresh();
    } catch (error) {
      console.error("Error creating order:", error);
      toast.error(error.message || "Failed to create order");
    } finally {
      setSaving(false);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      // Append new files to existing ones instead of replacing
      const newFiles = Array.from(e.target.files);
      setFiles((prevFiles) => [...prevFiles, ...newFiles]);
      // Reset input to allow selecting same files again
      e.target.value = "";
    }
  };

  const handleConfirmShippingLineChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setConfirmShippingLineFile(e.target.files[0]);
    }
  };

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
    
    // Check if container is already in another order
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

  // Handle removing container
  const handleRemoveContainer = (index) => {
    const newContainers = containers.filter((_, i) => i !== index);
    setContainers(newContainers);
  };

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/customer/cfs/orders">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold">Create New Order</h1>
          <p className="text-muted-foreground">Fill in the details to create a new CFS order</p>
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
                <Label htmlFor="deliveryType">Delivery Type</Label>
                <Select
                  value={formData.deliveryType}
                  onValueChange={(value) => setFormData({ ...formData, deliveryType: value })}
                >
                  <SelectTrigger id="deliveryType" className={"w-full"}>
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
              <div className="space-y-2">
                <Label htmlFor="cfs">CFS Service Provider</Label>
                <Select
                  value={formData.cfs}
                  onValueChange={(value) => setFormData({ ...formData, cfs: value })}
                  disabled={loadingProviders}
                >
                  <SelectTrigger id="cfs" className="w-full">
                    <SelectValue placeholder={loadingProviders ? "Loading providers..." : "Select CFS service provider"} />
                  </SelectTrigger>
                  <SelectContent>
                    {serviceProviders.length > 0 ? (
                      serviceProviders.map((provider) => (
                        <SelectItem key={provider.id} value={provider.id}>
                          {provider.title || provider.id}
                        </SelectItem>
                      ))
                    ) : (
                      <SelectItem value="no-providers" disabled>
                        No providers available
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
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
              <CardDescription>Order description, files, and notes</CardDescription>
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
                {files.length > 0 && (
                  <div className="mt-2 space-y-1">
                    <p className="text-sm text-muted-foreground">
                      {files.length} file(s) selected:
                    </p>
                    <ul className="text-sm text-muted-foreground list-disc list-inside space-y-1">
                      {files.map((file, index) => (
                        <li key={index} className="flex items-center justify-between">
                          <span>{file.name}</span>
                          <button
                            type="button"
                            onClick={() => {
                              setFiles((prev) => prev.filter((_, i) => i !== index));
                            }}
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
                  <p className="text-sm text-muted-foreground">
                    Selected: {confirmShippingLineFile.name}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="flex justify-end gap-4">
          <Link href="/customer/cfs/orders">
            <Button type="button" variant="outline">
              Cancel
            </Button>
          </Link>
          <Button type="submit" disabled={saving}>
            <Save className="mr-2 h-4 w-4" />
            {saving ? "Creating..." : "Create Order"}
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

