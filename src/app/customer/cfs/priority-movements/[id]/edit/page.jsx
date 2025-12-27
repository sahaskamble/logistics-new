"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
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
import { ArrowLeft, Save, FileText } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";

export default function ServiceRequestEditPage() {
  const router = useRouter();
  const params = useParams();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [request, setRequest] = useState(null);
  const [formData, setFormData] = useState({
    customerRemarks: "",
    status: "Pending",
  });
  const [existingFile, setExistingFile] = useState(null); // Existing file from request (read-only, uploaded by merchant)

  useEffect(() => {
    async function fetchRequest() {
      try {
        const id = params.id;
        const response = await fetch(`/api/cfs/service-requests/${id}`);
        if (!response.ok) {
          throw new Error("Failed to fetch service request");
        }
        const requestData = await response.json();
        setRequest(requestData);
        setFormData({
          customerRemarks: requestData.customerRemarks || "",
          status: requestData.status || "Pending",
        });

        // Set existing file from request data
        // Files are returned with {name, url} structure from the API
        if (requestData.files) {
          if (Array.isArray(requestData.files) && requestData.files.length > 0) {
            // Take the first file if multiple exist
            setExistingFile(requestData.files[0]);
          } else if (typeof requestData.files === "object" && requestData.files.url) {
            setExistingFile(requestData.files);
          } else if (typeof requestData.files === "string") {
            // If it's just a string URL, create an object
            setExistingFile({
              name: requestData.files.split("/").pop() || requestData.files,
              url: requestData.files,
            });
          }
        }
      } catch (error) {
        console.error("Error fetching service request:", error);
        toast.error("Failed to load service request");
        router.push("/customer/cfs/priority-movements");
      } finally {
        setLoading(false);
      }
    }

    if (params?.id) {
      fetchRequest();
    }
  }, [params?.id, router]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      // Create FormData for file upload
      const formDataToSend = new FormData();

      // Append form fields
      if (formData.customerRemarks) {
        formDataToSend.append("customerRemarks", formData.customerRemarks);
      }

      // Note: Files are not editable by customers - only merchants can upload files

      const response = await fetch(`/api/cfs/service-requests/${request.id}`, {
        method: "PATCH",
        body: formDataToSend, // Use FormData for file uploads
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to update service request");
      }

      toast.success("Service request updated successfully");
      router.push(`/customer/cfs/priority-movements`);
      router.refresh();
    } catch (error) {
      console.error("Error updating service request:", error);
      toast.error(error.message || "Failed to update service request");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto py-6">
        <div className="flex items-center justify-center h-64">
          <p>Loading service request...</p>
        </div>
      </div>
    );
  }

  if (!request) {
    return (
      <div className="container mx-auto py-6">
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">Service request not found.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/customer/cfs/priority-movements">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold">Edit Service Request</h1>
          <p className="text-muted-foreground">
            Modify the details of your Priority Movements service request
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid gap-6 md:grid-cols-2">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle>Request Information</CardTitle>
              <CardDescription>Service request identification details</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="requestId">Request ID</Label>
                <Input id="requestId" value={request.id} disabled className="bg-muted" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <Select
                  value={formData.status}
                  onValueChange={(value) => setFormData({ ...formData, status: value })}
                  disabled // Status is not editable by customer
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
            </CardContent>
          </Card>

          {/* Customer Remarks */}
          <Card>
            <CardHeader>
              <CardTitle>Customer Remarks</CardTitle>
              <CardDescription>Add or update your remarks for this request</CardDescription>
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

          {/* File Display (Read-only - uploaded by merchant) */}
          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle>File</CardTitle>
              <CardDescription>
                File uploaded by merchant (read-only)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Show existing file */}
              {existingFile ? (
                <div className="mt-2 space-y-1">
                  <p className="text-sm font-medium">Uploaded File:</p>
                  <div className="flex items-center justify-between bg-muted px-2 py-1.5 rounded">
                    <a
                      href={existingFile.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline flex items-center gap-1"
                    >
                      <FileText className="h-4 w-4" />
                      <span>{existingFile.name}</span>
                    </a>
                  </div>
                </div>
              ) : (
                <div className="mt-2">
                  <p className="text-sm text-muted-foreground">No file uploaded yet.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="flex justify-end gap-4">
          <Link href="/customer/cfs/priority-movements">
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
    </div>
  );
}

