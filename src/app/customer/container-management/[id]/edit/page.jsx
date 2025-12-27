"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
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

const STATUS_OPTIONS = [
  "Good",
  "Empty",
  "Loading",
  "Loaded",
  "Damaged",
  "Missing",
  "Broken",
  "COR",
  "Free",
  "Busy"
];

export default function EditContainerPage() {
  const router = useRouter();
  const params = useParams();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [container, setContainer] = useState(null);
  const [formData, setFormData] = useState({
    containerNo: "",
    size: "",
    status: "Good",
    cargoType: "",
  });

  useEffect(() => {
    async function fetchContainer() {
      try {
        const id = params.id;
        const response = await fetch(`/api/containers/${id}`);
        if (!response.ok) {
          throw new Error("Failed to fetch container");
        }
        const containerData = await response.json();
        setContainer(containerData);
        setFormData({
          containerNo: containerData.containerNo || "",
          size: containerData.size || "",
          status: containerData.status || "Good",
          cargoType: containerData.cargoType || "",
        });
      } catch (error) {
        console.error("Error fetching container:", error);
        toast.error("Failed to load container");
        router.push("/customer/container-management");
      } finally {
        setLoading(false);
      }
    }

    if (params?.id) {
      fetchContainer();
    }
  }, [params?.id, router]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      const formDataToSend = new FormData();

      // Append form fields
      if (formData.containerNo) {
        formDataToSend.append("containerNo", formData.containerNo);
      }
      if (formData.size) {
        formDataToSend.append("size", formData.size);
      }
      if (formData.status) {
        formDataToSend.append("status", formData.status);
      }
      if (formData.cargoType) {
        formDataToSend.append("cargoType", formData.cargoType);
      }

      const response = await fetch(`/api/containers/${container.id}`, {
        method: "PATCH",
        body: formDataToSend,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to update container");
      }

      toast.success("Container updated successfully!");
      router.push(`/customer/container-management/${container.id}`);
      router.refresh();
    } catch (error) {
      console.error("Error updating container:", error);
      toast.error(error.message || "Failed to update container");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto py-6">
        <div className="flex items-center justify-center h-64">
          <p>Loading container...</p>
        </div>
      </div>
    );
  }

  if (!container) {
    return (
      <div className="container mx-auto py-6">
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">Container not found.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center gap-4">
        <Link href={`/customer/container-management/${container.id}`}>
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold">Edit Container</h1>
          <p className="text-muted-foreground">
            Update container information
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Container Information</CardTitle>
            <CardDescription>Update the container details</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              {/* Container No */}
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="containerNo">Container No *</Label>
                <Input
                  id="containerNo"
                  value={formData.containerNo}
                  onChange={(e) => setFormData({ ...formData, containerNo: e.target.value })}
                  placeholder="Enter container number"
                  required
                />
              </div>

              {/* Size */}
              <div className="space-y-2">
                <Label htmlFor="size">Size</Label>
                <Input
                  id="size"
                  value={formData.size}
                  onChange={(e) => setFormData({ ...formData, size: e.target.value })}
                  placeholder="e.g., 20ft, 40ft"
                />
              </div>

              {/* Status */}
              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <Select
                  value={formData.status}
                  onValueChange={(value) => setFormData({ ...formData, status: value })}
                >
                  <SelectTrigger id="status">
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUS_OPTIONS.map((status) => (
                      <SelectItem key={status} value={status}>
                        {status}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Cargo Type */}
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="cargoType">Cargo Type</Label>
                <Input
                  id="cargoType"
                  value={formData.cargoType}
                  onChange={(e) => setFormData({ ...formData, cargoType: e.target.value })}
                  placeholder="Enter cargo type"
                />
              </div>
            </div>

            <div className="flex justify-end gap-4 pt-4">
              <Link href={`/customer/container-management/${container.id}`}>
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </Link>
              <Button type="submit" disabled={saving}>
                <Save className="mr-2 h-4 w-4" />
                {saving ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}

