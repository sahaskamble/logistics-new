"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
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
import { Input } from "@/components/ui/input";

export default function CreateServiceRequestPage() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    order: "", // Order ID
    customerRemarks: "",
  });
  const [file, setFile] = useState(null); // Single file for upload
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(true);

  // Fetch available orders on mount
  useEffect(() => {
    async function fetchOrders() {
      try {
        const response = await fetch("/api/cfs/orders?perPage=500&sort=-created");
        if (response.ok) {
          const result = await response.json();
          setOrders(result.data?.items || []);
        }
      } catch (error) {
        console.error("Error fetching orders:", error);
        toast.error("Failed to load orders");
      } finally {
        setLoadingOrders(false);
      }
    }

    fetchOrders();
  }, []);

  // Handle file change (single file only)
  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      // Create FormData for file upload
      const formDataToSend = new FormData();

      // Append form fields
      if (formData.order) {
        formDataToSend.append("order", formData.order);
      }
      if (formData.customerRemarks) {
        formDataToSend.append("customerRemarks", formData.customerRemarks);
      }
      
      // Append service type name for this service
      formDataToSend.append("serviceType", "Container Grounding");

      // Append file if selected
      if (file) {
        formDataToSend.append("files", file);
      }

      const response = await fetch("/api/cfs/service-requests", {
        method: "POST",
        body: formDataToSend,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to create service request");
      }

      toast.success("Service request created successfully!");
      router.push(`/customer/cfs/container-grounding`);
      router.refresh();
    } catch (error) {
      console.error("Error creating service request:", error);
      toast.error(error.message || "Failed to create service request");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/customer/cfs/container-grounding">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold">Create Container Grounding Service Request</h1>
          <p className="text-muted-foreground">
            Submit a new service request for Container Grounding
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid gap-6 md:grid-cols-2">
          {/* Order Selection */}
          <Card>
            <CardHeader>
              <CardTitle>Order Information</CardTitle>
              <CardDescription>Select the order for this service request</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="order">Order ID</Label>
                <Select
                  value={formData.order}
                  onValueChange={(value) => setFormData({ ...formData, order: value })}
                  disabled={loadingOrders}
                  required
                >
                  <SelectTrigger id="order" className="w-full">
                    <SelectValue placeholder={loadingOrders ? "Loading orders..." : "Select an order"} />
                  </SelectTrigger>
                  <SelectContent>
                    {orders.length > 0 ? (
                      orders.map((order) => (
                        <SelectItem key={order.id} value={order.id}>
                          {order.id} {order.igmNo ? `- IGM: ${order.igmNo}` : ""} {order.blNo ? `- BL: ${order.blNo}` : ""}
                        </SelectItem>
                      ))
                    ) : (
                      <SelectItem value="no-orders" disabled>
                        {loadingOrders ? "Loading..." : "No orders available"}
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Customer Remarks */}
          <Card>
            <CardHeader>
              <CardTitle>Customer Remarks</CardTitle>
              <CardDescription>Add any remarks or notes for this request</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="customerRemarks">Remarks</Label>
                <Textarea
                  id="customerRemarks"
                  value={formData.customerRemarks}
                  onChange={(e) =>
                    setFormData({ ...formData, customerRemarks: e.target.value })
                  }
                  rows={6}
                  placeholder="Enter your remarks..."
                />
              </div>
            </CardContent>
          </Card>

          {/* File Upload */}
          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle>File</CardTitle>
              <CardDescription>
                Upload a file for this service request (optional)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="file">Upload File</Label>
                <Input
                  id="file"
                  type="file"
                  onChange={handleFileChange}
                  className="cursor-pointer"
                  accept="*/*" // Accept all file types
                />
                <p className="text-xs text-muted-foreground">
                  Only one file can be uploaded.
                </p>
              </div>

              {/* Show selected file */}
              {file && (
                <div className="mt-2 space-y-1">
                  <p className="text-sm text-muted-foreground">Selected file:</p>
                  <div className="flex items-center justify-between bg-muted px-2 py-1.5 rounded">
                    <span className="text-sm">{file.name}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setFile(null);
                        // Reset file input
                        const fileInput = document.getElementById("file");
                        if (fileInput) fileInput.value = "";
                      }}
                      className="ml-2 text-destructive hover:text-destructive/80"
                    >
                      Remove
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="flex justify-end gap-4">
          <Link href="/customer/cfs/container-grounding">
            <Button type="button" variant="outline">
              Cancel
            </Button>
          </Link>
          <Button type="submit" disabled={saving}>
            <Save className="mr-2 h-4 w-4" />
            {saving ? "Creating..." : "Create Request"}
          </Button>
        </div>
      </form>
    </div>
  );
}

