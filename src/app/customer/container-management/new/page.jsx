"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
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

export default function CreateContainerPage() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    containerNo: "",
    size: "",
    status: "Good",
    cargoType: "",
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      // Create FormData for submission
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

      const response = await fetch("/api/containers", {
        method: "POST",
        body: formDataToSend,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to create container");
      }

      toast.success("Container created successfully!");
      router.push(`/customer/container-management`);
      router.refresh();
    } catch (error) {
      console.error("Error creating container:", error);
      toast.error(error.message || "Failed to create container");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/customer/container-management">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold">Create Container</h1>
          <p className="text-muted-foreground">
            Add a new container to your inventory
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Container Information</CardTitle>
            <CardDescription>Enter the container details</CardDescription>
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
                  <SelectTrigger id="status" className={"w-full"}>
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
              <Link href="/customer/container-management">
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </Link>
              <Button type="submit" disabled={saving}>
                <Save className="mr-2 h-4 w-4" />
                {saving ? "Creating..." : "Create Container"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}

