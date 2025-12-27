"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { User, Building2, FileText, Mail, Phone, MapPin, Hash, CreditCard, Upload, Save } from "lucide-react";
import { toast } from "sonner";
import { PB_URL } from "@/lib/constants";
import ProfileProgress from "./ProfileProgress";
import ProfileProgressBadge from "./ProfileProgressBadge";
import { useIsMobile } from "@/hooks/use-mobile";

export default function ProfileContent({ user, profile }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const isMobile = useIsMobile();

  // User (auth) form data
  const [userData, setUserData] = useState({
    email: user?.email || "",
    firstname: user?.firstname || "",
    lastname: user?.lastname || "",
    username: user?.username || "",
  });

  // Profile form data
  const [profileData, setProfileData] = useState({
    address: profile?.address || "",
    contact: profile?.contact || "",
    businessName: profile?.businessName || "",
    gstIn: profile?.gstIn || "",
    panNo: profile?.panNo || "",
  });

  // Avatar state
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(() => {
    if (user?.avatar) {
      return `${PB_URL}/api/files/users/${user.id}/${user.avatar}`;
    }
    return null;
  });

  // Documents state
  const [documentFiles, setDocumentFiles] = useState([]);
  const [existingDocuments, setExistingDocuments] = useState([]);

  useEffect(() => {
    // Set existing documents from profile
    if (profile?.documents && profile?.id) {
      const docs = Array.isArray(profile.documents) ? profile.documents : [profile.documents];
      setExistingDocuments(docs.map((doc, index) => {
        const docName = typeof doc === "string" ? doc : doc.name || doc;
        const docUrl = typeof doc === "string"
          ? `${PB_URL}/api/files/user_profile/${profile.id}/${doc}`
          : doc.url || `${PB_URL}/api/files/user_profile/${profile.id}/${docName}`;
        return {
          name: docName.split("/").pop() || `Document ${index + 1}`,
          url: docUrl,
          index,
        };
      }));
    } else {
      setExistingDocuments([]);
    }
  }, [profile]);

  // Handle avatar change
  const handleAvatarChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setAvatarFile(file);
      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  // Handle document change
  const handleDocumentChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      const newFiles = Array.from(e.target.files);
      setDocumentFiles((prev) => [...prev, ...newFiles]);
      e.target.value = ""; // Reset input
    }
  };

  // Remove document
  const handleRemoveDocument = (index) => {
    setDocumentFiles((prev) => prev.filter((_, i) => i !== index));
  };


  // Get user initials for avatar fallback
  const getUserInitials = () => {
    const first = userData.firstname?.charAt(0) || "";
    const last = userData.lastname?.charAt(0) || "";
    if (first || last) return `${first}${last}`.toUpperCase();
    return userData.email?.charAt(0)?.toUpperCase() || "U";
  };

  // Handle user update
  const handleUpdateUser = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      const formData = new FormData();
      formData.append("email", userData.email);
      if (userData.firstname) formData.append("firstname", userData.firstname);
      if (userData.lastname) formData.append("lastname", userData.lastname);
      if (userData.username) formData.append("username", userData.username);
      if (avatarFile) formData.append("avatar", avatarFile);

      const response = await fetch("/api/user", {
        method: "PATCH",
        body: formData,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to update user information");
      }

      toast.success("User information updated successfully!");
      router.refresh();
    } catch (error) {
      console.error("Error updating user:", error);
      toast.error(error.message || "Failed to update user information");
    } finally {
      setSaving(false);
    }
  };

  // Handle profile update
  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      const formData = new FormData();
      if (profileData.address) formData.append("address", profileData.address);
      if (profileData.contact) formData.append("contact", profileData.contact);
      if (profileData.businessName) formData.append("businessName", profileData.businessName);
      if (profileData.gstIn) formData.append("gstIn", profileData.gstIn);
      if (profileData.panNo) formData.append("panNo", profileData.panNo);

      // Add new document files
      documentFiles.forEach((file) => {
        formData.append("documents", file);
      });

      const response = await fetch("/api/user/profile", {
        method: "PATCH",
        body: formData,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to update profile");
      }

      toast.success("Profile updated successfully!");
      router.refresh();
    } catch (error) {
      console.error("Error updating profile:", error);
      toast.error(error.message || "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <Tabs defaultValue="personal" className="space-y-4">
        <TabsList className="w-full flex justify-around flex-wrap md:flex-nowrap overflow-x-auto">
          <TabsTrigger value="personal" className="w-full">
            <User className="mr-2 h-4 w-4" />
            <span className="hidden sm:inline">Personal Information</span>
            <span className="sm:hidden">Personal</span>
          </TabsTrigger>
          <TabsTrigger value="business" className="w-full">
            <Building2 className="mr-2 h-4 w-4" />
            <span className="hidden sm:inline">Business Information</span>
            <span className="sm:hidden">Business</span>
          </TabsTrigger>
          <TabsTrigger value="documents" className="w-full">
            <FileText className="mr-2 h-4 w-4" />
            Documents
          </TabsTrigger>
        </TabsList>

        {/* Personal Information Tab */}
        <TabsContent value="personal" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Personal Information</CardTitle>
              <CardDescription>
                Update your personal details and account information
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Avatar Section with Progress Ring */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-6">
                <div className="relative w-28 h-28 flex-shrink-0 mx-auto sm:mx-0">
                  {/* Circular Progress Ring */}
                  <ProfileProgress
                    user={user}
                    profile={profile}
                    userData={userData}
                    profileData={profileData}
                    avatarPreview={avatarPreview}
                    existingDocuments={existingDocuments}
                  />
                  {/* Avatar */}
                  <div className="absolute inset-2 flex items-center justify-center">
                    <Avatar className="h-24 w-24 ring-2 ring-background">
                      <AvatarImage src={avatarPreview} alt={`${userData.firstname} ${userData.lastname}`} />
                      <AvatarFallback className="text-xl">{getUserInitials()}</AvatarFallback>
                    </Avatar>
                  </div>
                  {/* Percentage Badge */}
                  <ProfileProgressBadge
                    user={user}
                    profile={profile}
                    userData={userData}
                    profileData={profileData}
                    avatarPreview={avatarPreview}
                    existingDocuments={existingDocuments}
                  />
                </div>
                <div className="space-y-2 flex-1 w-full sm:w-auto">
                  <Label htmlFor="avatar">Profile Picture</Label>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <Input
                      id="avatar"
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarChange}
                      className="w-full sm:w-auto cursor-pointer"
                    />
                    {avatarPreview && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setAvatarFile(null);
                          setAvatarPreview(null);
                        }}
                        className="w-full sm:w-auto"
                      >
                        Remove
                      </Button>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Upload a profile picture (JPG, PNG, GIF up to 10MB)
                  </p>
                </div>
              </div>

              <Separator />

              {/* User Form */}
              <form onSubmit={handleUpdateUser} className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="firstname">
                      <User className="mr-2 h-4 w-4 inline" />
                      First Name
                    </Label>
                    <Input
                      id="firstname"
                      value={userData.firstname}
                      onChange={(e) => setUserData({ ...userData, firstname: e.target.value })}
                      placeholder="Enter your first name"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="lastname">Last Name</Label>
                    <Input
                      id="lastname"
                      value={userData.lastname}
                      onChange={(e) => setUserData({ ...userData, lastname: e.target.value })}
                      placeholder="Enter your last name"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="username">
                      <User className="mr-2 h-4 w-4 inline" />
                      Username
                    </Label>
                    <Input
                      id="username"
                      value={userData.username}
                      onChange={(e) => setUserData({ ...userData, username: e.target.value })}
                      placeholder="Enter your username"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email">
                      <Mail className="mr-2 h-4 w-4 inline" />
                      Email
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      value={userData.email}
                      onChange={(e) => setUserData({ ...userData, email: e.target.value })}
                      placeholder="Enter your email"
                      required
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button type="submit" disabled={saving} className="w-full sm:w-auto">
                    <Save className="mr-2 h-4 w-4" />
                    {saving ? "Saving..." : "Save Changes"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Business Information Tab */}
        <TabsContent value="business" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Business Information</CardTitle>
              <CardDescription>
                Add or update your business details
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleUpdateProfile} className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="businessName">
                      <Building2 className="mr-2 h-4 w-4 inline" />
                      Business Name
                    </Label>
                    <Input
                      id="businessName"
                      value={profileData.businessName}
                      onChange={(e) => setProfileData({ ...profileData, businessName: e.target.value })}
                      placeholder="Enter your business name"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="gstIn">
                      <Hash className="mr-2 h-4 w-4 inline" />
                      GST IN
                    </Label>
                    <Input
                      id="gstIn"
                      value={profileData.gstIn}
                      onChange={(e) => setProfileData({ ...profileData, gstIn: e.target.value })}
                      placeholder="Enter GST IN"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="panNo">
                      <CreditCard className="mr-2 h-4 w-4 inline" />
                      PAN No
                    </Label>
                    <Input
                      id="panNo"
                      value={profileData.panNo}
                      onChange={(e) => setProfileData({ ...profileData, panNo: e.target.value })}
                      placeholder="Enter PAN No"
                    />
                  </div>

                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="contact">
                      <Phone className="mr-2 h-4 w-4 inline" />
                      Contact Number
                    </Label>
                    <Input
                      id="contact"
                      value={profileData.contact}
                      onChange={(e) => setProfileData({ ...profileData, contact: e.target.value })}
                      placeholder="Enter contact number"
                    />
                  </div>

                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="address">
                      <MapPin className="mr-2 h-4 w-4 inline" />
                      Address
                    </Label>
                    <Textarea
                      id="address"
                      value={profileData.address}
                      onChange={(e) => setProfileData({ ...profileData, address: e.target.value })}
                      placeholder="Enter your address"
                      rows={4}
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button type="submit" disabled={saving} className="w-full sm:w-auto">
                    <Save className="mr-2 h-4 w-4" />
                    {saving ? "Saving..." : "Save Changes"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Documents Tab */}
        <TabsContent value="documents" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Documents</CardTitle>
              <CardDescription>
                Upload and manage your business documents
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleUpdateProfile} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="documents">
                    <Upload className="mr-2 h-4 w-4 inline" />
                    Upload Documents
                  </Label>
                  <Input
                    id="documents"
                    type="file"
                    multiple
                    onChange={handleDocumentChange}
                    className="cursor-pointer"
                  />
                  <p className="text-xs text-muted-foreground">
                    You can upload multiple documents (PDF, DOC, DOCX, images)
                  </p>
                  <p className="text-xs text-amber-600 dark:text-amber-500">
                    Note: Uploading new documents will replace all existing documents. Please download your existing documents first if you want to keep them.
                  </p>
                </div>

                {/* Existing Documents */}
                {existingDocuments.length > 0 && (
                  <div className="space-y-2">
                    <Label>Existing Documents ({existingDocuments.length})</Label>
                    <div className="space-y-2">
                      {existingDocuments.map((doc, index) => (
                        <div key={index} className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 bg-muted p-3 rounded-md">
                          <a
                            href={doc.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:underline flex items-center gap-2 flex-1 min-w-0"
                          >
                            <FileText className="h-4 w-4 shrink-0" />
                            <span className="truncate text-wrap">{isMobile ? doc.name.slice(0, 28) : doc.name}</span>
                          </a>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            asChild
                            className="w-full sm:w-auto"
                          >
                            <a
                              href={doc.url}
                              download
                              className="text-blue-600 hover:text-blue-700"
                            >
                              Download
                            </a>
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* New Documents */}
                {documentFiles.length > 0 && (
                  <div className="space-y-2">
                    <Label>New Documents to Upload</Label>
                    <div className="space-y-2">
                      {documentFiles.map((file, index) => (
                        <div key={index} className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 bg-muted p-3 rounded-md">
                          <span className="flex items-center gap-2 flex-1 min-w-0">
                            <FileText className="h-4 w-4 shrink-0" />
                            <span className="truncate">{file.name}</span>
                          </span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveDocument(index)}
                            className="text-destructive hover:text-destructive w-full sm:w-auto"
                          >
                            Remove
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex justify-end">
                  <Button type="submit" disabled={saving}>
                    <Save className="mr-2 h-4 w-4" />
                    {saving ? "Saving..." : "Save Documents"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

