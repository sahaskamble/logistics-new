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
  const [file, setFile] = useState(null); // New file to upload
  const [existingFile, setExistingFile] = useState(null); // Existing file from request
  const [fileToDelete, setFileToDelete] = useState(false); // Track if file should be deleted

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

        // Set existing file if it exists
        if (requestData.files) {
          if (Array.isArray(requestData.files) && requestData.files.length > 0) {
            setExistingFile(requestData.files[0]);
          } else if (typeof requestData.files === "object") {
            setExistingFile(requestData.files);
          } else if (typeof requestData.files === "string") {
            setExistingFile({ url: requestData.files, name: requestData.files.split("/").pop() || "File" });
          }
        }
      } catch (error) {
        console.error("Error fetching service request:", error);
        toast.error("Failed to load service request");
        router.push("/customer/cfs/container-grounding");
      } finally {
        setLoading(false);
      }
    }

    if (params?.id) {
      fetchRequest();
    }
  }, [params?.id, router]);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setExistingFile(null); // Clear existing if new one is uploaded
      setFileToDelete(false);
    }
  };

  const handleDeleteExistingFile = () => {
    setExistingFile(null);
    setFileToDelete(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      const formDataToSend = new FormData();

      // Append form fields
      if (formData.customerRemarks) {
        formDataToSend.append("customerRemarks", formData.customerRemarks);
      }
      formDataToSend.append("status", formData.status);

      // Append file if new one is uploaded
      if (file) {
        formDataToSend.append("files", file);
      }

      // Append flag to delete existing file if needed
      if (fileToDelete && !file) {
        formDataToSend.append("deleteFile", "true");
      }

      const response = await fetch(`/api/cfs/service-requests/${request.id}`, {
        method: "PATCH",
        body: formDataToSend,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to update service request");
      }

      toast.success("Service request updated successfully!");
      router.push(`/customer/cfs/container-grounding/${request.id}`);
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
        <Link href={`/customer/cfs/container-grounding`}>
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold">Edit Service Request {request.id}</h1>
          <p className="text-muted-foreground">Modify the details of your service request</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Service Request Details</CardTitle>
            <CardDescription>Update the information for this service request</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="customerRemarks">Customer Remarks</Label>
              <Textarea
                id="customerRemarks"
                value={formData.customerRemarks}
                onChange={(e) => setFormData({ ...formData, customerRemarks: e.target.value })}
                rows={4}
                placeholder="Enter any remarks or notes..."
              />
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

            <div className="space-y-2">
              <Label htmlFor="file">File (Upload a single file)</Label>
              <Input
                id="file"
                type="file"
                onChange={handleFileChange}
                className="cursor-pointer"
              />
              <p className="text-xs text-muted-foreground">
                {file ? `New file selected: ${file.name}` : "Select a file to upload"}
              </p>

              {/* Show existing file if it exists */}
              {existingFile && !file && (
                <div className="mt-2 space-y-1">
                  <p className="text-sm font-medium">Existing File:</p>
                  <div className="flex items-center justify-between bg-muted px-2 py-1.5 rounded">
                    <a
                      href={existingFile.url || existingFile}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline flex items-center gap-1"
                    >
                      <FileText className="h-4 w-4" />
                      <span>{existingFile.name || existingFile.url?.split("/").pop() || "File"}</span>
                    </a>
                    <button
                      type="button"
                      onClick={handleDeleteExistingFile}
                      className="ml-2 text-destructive hover:text-destructive/80 text-xs"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end gap-4">
          <Link href={`/customer/cfs/container-grounding`}>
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

